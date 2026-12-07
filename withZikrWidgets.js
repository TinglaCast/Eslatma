const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

// Bosh ekran vidjetlari: 1) Namoz + Ramazon, 2) Qadam, 3) Eslatmalar
// Kotlin kodida JS shablon belgilari ishlatilmaydi (dollar+qavs va teskari tirnoq yo'q).

const KT = {};

KT.ZikrWidgets = String.raw`package __PKG__

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.os.SystemClock
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

object ZikrWidgets {
    const val ACTION_TICK = "__PKG__.ZIKR_WIDGET_TICK"
    private const val PREFS = "zikr_widget"
    private const val GOLD = "#D4AF37"
    private const val GOLD2 = "#F3D77A"
    private const val SUB = "#9A968A"
    private const val TXT = "#F5F0E1"

    fun save(ctx: Context, json: String) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("data", json).apply()
    }

    private fun load(ctx: Context): JSONObject? {
        val s = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("data", null) ?: return null
        return try { JSONObject(s) } catch (e: Exception) { null }
    }

    private fun idOf(ctx: Context, name: String): Int = ctx.resources.getIdentifier(name, "id", ctx.packageName)
    private fun layOf(ctx: Context, name: String): Int = ctx.resources.getIdentifier(name, "layout", ctx.packageName)

    private fun openApp(ctx: Context, rv: RemoteViews) {
        try {
            val i = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: return
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            val pi = PendingIntent.getActivity(ctx, 7100, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            rv.setOnClickPendingIntent(idOf(ctx, "w_root"), pi)
        } catch (e: Exception) {
        }
    }

    private fun txt(ctx: Context, rv: RemoteViews, name: String, s: String) {
        rv.setTextViewText(idOf(ctx, name), s)
    }

    private fun col(ctx: Context, rv: RemoteViews, name: String, c: String) {
        rv.setTextColor(idOf(ctx, name), Color.parseColor(c))
    }

    private fun dayStart(): Long {
        val c = Calendar.getInstance()
        c.set(Calendar.HOUR_OF_DAY, 0)
        c.set(Calendar.MINUTE, 0)
        c.set(Calendar.SECOND, 0)
        c.set(Calendar.MILLISECOND, 0)
        return c.timeInMillis
    }

    private fun group(n: Int): String {
        val s = n.toString()
        val sb = StringBuilder()
        for (i in s.indices) {
            if (i > 0 && (s.length - i) % 3 == 0) sb.append(' ')
            sb.append(s[i])
        }
        return sb.toString()
    }

    fun refreshAll(ctx: Context) {
        val mgr = AppWidgetManager.getInstance(ctx)
        val d = load(ctx)
        var any = false
        val p = mgr.getAppWidgetIds(ComponentName(ctx, ZikrWidgetPrayer::class.java))
        for (id in p) {
            any = true
            try { mgr.updateAppWidget(id, prayerViews(ctx, d)) } catch (e: Exception) {}
        }
        val s = mgr.getAppWidgetIds(ComponentName(ctx, ZikrWidgetSteps::class.java))
        for (id in s) {
            any = true
            try { mgr.updateAppWidget(id, stepsViews(ctx, d)) } catch (e: Exception) {}
        }
        val n = mgr.getAppWidgetIds(ComponentName(ctx, ZikrWidgetNotes::class.java))
        for (id in n) {
            any = true
            try { mgr.updateAppWidget(id, notesViews(ctx, d)) } catch (e: Exception) {}
        }
        if (any) scheduleTick(ctx, d)
    }

    private fun prayerViews(ctx: Context, d: JSONObject?): RemoteViews {
        val rv = RemoteViews(ctx.packageName, layOf(ctx, "widget_prayer"))
        openApp(ctx, rv)
        val arr = d?.optJSONArray("prayers")
        if (d == null || arr == null || arr.length() == 0) {
            txt(ctx, rv, "w_next_label", "Eslatma")
            txt(ctx, rv, "w_next_name", "--")
            txt(ctx, rv, "w_next_time", "--:--")
            return rv
        }
        val now = System.currentTimeMillis()
        val ds = dayStart()
        val de = ds + 86400000L
        val fmt = SimpleDateFormat("HH:mm", Locale.US)
        var nextT = -1L
        var nextName = ""
        for (i in 0 until arr.length()) {
            val o = arr.getJSONObject(i)
            val t = o.optLong("t")
            if (t > now) {
                nextT = t
                nextName = o.optString("n")
                break
            }
        }
        val keys = arrayOf("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")
        for (c in 0 until 6) {
            var name = ""
            var tm = -1L
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                val t = o.optLong("t")
                if (o.optString("k") == keys[c] && t >= ds && t < de) {
                    name = o.optString("n")
                    tm = t
                    break
                }
            }
            val hi = tm >= 0L && tm == nextT
            txt(ctx, rv, "w_p" + c + "_n", name)
            txt(ctx, rv, "w_p" + c + "_t", if (tm >= 0L) fmt.format(Date(tm)) else "--:--")
            col(ctx, rv, "w_p" + c + "_n", if (hi) GOLD2 else SUB)
            col(ctx, rv, "w_p" + c + "_t", if (hi) GOLD2 else TXT)
        }
        txt(ctx, rv, "w_next_label", d.optString("nextLabel", ""))
        if (nextT > 0L) {
            txt(ctx, rv, "w_next_name", nextName)
            txt(ctx, rv, "w_next_time", fmt.format(Date(nextT)))
            val cid = idOf(ctx, "w_countdown")
            rv.setChronometerCountDown(cid, true)
            rv.setChronometer(cid, SystemClock.elapsedRealtime() + (nextT - now), null, true)
            rv.setViewVisibility(cid, View.VISIBLE)
        } else {
            txt(ctx, rv, "w_next_name", "--")
            txt(ctx, rv, "w_next_time", "--:--")
            rv.setViewVisibility(idOf(ctx, "w_countdown"), View.INVISIBLE)
        }
        // Ramazon
        var ramText = ""
        val ram = d.optJSONObject("ram")
        if (ram != null && ram.optBoolean("has")) {
            val diff = Math.round((ds - ram.optLong("start")).toDouble() / 86400000.0).toInt()
            if (diff in 0..29) {
                ramText = ram.optString("dayT").replace("{n}", (diff + 1).toString())
            } else if (diff < 0) {
                ramText = ram.optString("leftT") + ": " + (-diff) + " " + ram.optString("unit")
            }
        }
        txt(ctx, rv, "w_ram", ramText)
        return rv
    }

    private fun stepsViews(ctx: Context, d: JSONObject?): RemoteViews {
        val rv = RemoteViews(ctx.packageName, layOf(ctx, "widget_steps"))
        openApp(ctx, rv)
        val st = d?.optJSONObject("steps")
        val goal = if (st != null) st.optInt("goal", 8000) else 8000
        val p = ctx.getSharedPreferences("zikr_steps", Context.MODE_PRIVATE)
        val today = p.getInt("acc_" + ZikrSteps.dayKey(0), 0)
        val yest = p.getInt("acc_" + ZikrSteps.dayKey(-1), -1)
        txt(ctx, rv, "w_s_title", if (st != null) st.optString("title", "") else "")
        txt(ctx, rv, "w_s_today_l", if (st != null) st.optString("today", "") else "")
        txt(ctx, rv, "w_s_yest_l", if (st != null) st.optString("yest", "") else "")
        txt(ctx, rv, "w_s_today", group(today))
        txt(ctx, rv, "w_s_goal", "/ " + group(goal))
        txt(ctx, rv, "w_s_yest", if (yest >= 0) group(yest) else "--")
        val pct = Math.min(100, (today.toLong() * 100L / Math.max(1, goal).toLong()).toInt())
        rv.setProgressBar(idOf(ctx, "w_s_bar"), 100, pct, false)
        return rv
    }

    private fun notesViews(ctx: Context, d: JSONObject?): RemoteViews {
        val rv = RemoteViews(ctx.packageName, layOf(ctx, "widget_notes"))
        openApp(ctx, rv)
        val nt = d?.optJSONObject("notes")
        txt(ctx, rv, "w_n_title", if (nt != null) nt.optString("title", "") else "")
        val arr = nt?.optJSONArray("items")
        val now = System.currentTimeMillis()
        val ds = dayStart()
        val de = ds + 86400000L
        val fmtT = SimpleDateFormat("HH:mm", Locale.US)
        val fmtD = SimpleDateFormat("dd.MM HH:mm", Locale.US)
        var shown = 0
        if (arr != null) {
            for (i in 0 until arr.length()) {
                if (shown >= 3) break
                val o = arr.getJSONObject(i)
                val t = o.optLong("t")
                if (t <= now) continue
                val icon = if (o.optString("k") == "a") "⏰ " else "📝 "
                val whenText = if (t >= ds && t < de) fmtT.format(Date(t)) else fmtD.format(Date(t))
                txt(ctx, rv, "w_i" + shown + "_time", whenText)
                txt(ctx, rv, "w_i" + shown + "_title", icon + o.optString("title"))
                rv.setViewVisibility(idOf(ctx, "w_i" + shown), View.VISIBLE)
                shown++
            }
        }
        for (k in shown until 3) rv.setViewVisibility(idOf(ctx, "w_i" + k), View.GONE)
        txt(ctx, rv, "w_n_empty", if (nt != null) nt.optString("empty", "") else "")
        rv.setViewVisibility(idOf(ctx, "w_n_empty"), if (shown == 0) View.VISIBLE else View.GONE)
        return rv
    }

    fun scheduleTick(ctx: Context, d: JSONObject?) {
        val now = System.currentTimeMillis()
        var at = now + 15 * 60000L
        if (d != null) {
            val arr = d.optJSONArray("prayers")
            if (arr != null) {
                for (i in 0 until arr.length()) {
                    val t = arr.getJSONObject(i).optLong("t")
                    if (t > now + 2000L && t + 1000L < at) at = t + 1000L
                }
            }
            val items = d.optJSONObject("notes")?.optJSONArray("items")
            if (items != null) {
                for (i in 0 until items.length()) {
                    val t = items.getJSONObject(i).optLong("t")
                    if (t > now + 2000L && t + 1000L < at) at = t + 1000L
                }
            }
        }
        val c = Calendar.getInstance()
        c.add(Calendar.DAY_OF_YEAR, 1)
        c.set(Calendar.HOUR_OF_DAY, 0)
        c.set(Calendar.MINUTE, 0)
        c.set(Calendar.SECOND, 5)
        c.set(Calendar.MILLISECOND, 0)
        if (c.timeInMillis < at) at = c.timeInMillis
        if (at < now + 5000L) at = now + 5000L
        try {
            val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            val i = Intent(ctx, ZikrWidgetPrayer::class.java)
            i.setAction(ACTION_TICK)
            val pi = PendingIntent.getBroadcast(ctx, 7101, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            am.setAndAllowWhileIdle(AlarmManager.RTC, at, pi)
        } catch (e: Exception) {
        }
    }
}
`;

KT.ZikrWidgetBase = String.raw`package __PKG__

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent

open class ZikrWidgetBase : AppWidgetProvider() {
    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        ZikrWidgets.refreshAll(context)
    }

    override fun onEnabled(context: Context) {
        ZikrWidgets.refreshAll(context)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ZikrWidgets.ACTION_TICK) ZikrWidgets.refreshAll(context)
    }
}

class ZikrWidgetPrayer : ZikrWidgetBase()

class ZikrWidgetSteps : ZikrWidgetBase()

class ZikrWidgetNotes : ZikrWidgetBase()
`;

// ---------- XML resurslar ----------
const NS = 'xmlns:android="http://schemas.android.com/apk/res/android"';
const XML = '<?xml version="1.0" encoding="utf-8"?>\n';

const bg = XML + '<shape ' + NS + ' android:shape="rectangle">\n' +
  '    <gradient android:angle="315" android:startColor="#241C0A" android:endColor="#0E0E12" android:type="linear"/>\n' +
  '    <corners android:radius="22dp"/>\n' +
  '    <stroke android:width="1dp" android:color="#5A4A1E"/>\n' +
  '</shape>\n';

const progress = XML + '<layer-list ' + NS + '>\n' +
  '    <item android:id="@android:id/background">\n' +
  '        <shape android:shape="rectangle"><corners android:radius="4dp"/><solid android:color="#2A2A33"/></shape>\n' +
  '    </item>\n' +
  '    <item android:id="@android:id/progress">\n' +
  '        <clip><shape android:shape="rectangle"><corners android:radius="4dp"/><solid android:color="#D4AF37"/></shape></clip>\n' +
  '    </item>\n' +
  '</layer-list>\n';

const divider = XML + '<shape ' + NS + ' android:shape="rectangle"><solid android:color="#3A3118"/></shape>\n';

const tv = (id, text, size, color, extra) =>
  '<TextView android:id="@+id/' + id + '" android:layout_width="wrap_content" android:layout_height="wrap_content"' +
  ' android:text="' + text + '" android:textSize="' + size + 'sp" android:textColor="' + color + '"' +
  ' android:maxLines="1" android:ellipsize="end" ' + (extra || '') + '/>';

const SAMPLE_P = [['Bomdod', '05:48'], ['Quyosh', '07:12'], ['Peshin', '12:26'], ['Asr', '15:04'], ['Shom', '17:31'], ['Xufton', '18:52']];

function layoutPrayer() {
  let cols = '';
  for (let i = 0; i < 6; i++) {
    cols += '        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical" android:gravity="center_horizontal">\n' +
      '            ' + tv('w_p' + i + '_n', SAMPLE_P[i][0], 10, i === 3 ? '#F3D77A' : '#9A968A') + '\n' +
      '            ' + tv('w_p' + i + '_t', SAMPLE_P[i][1], 13, i === 3 ? '#F3D77A' : '#F5F0E1', 'android:textStyle="bold" android:layout_marginTop="1dp"') + '\n' +
      '        </LinearLayout>\n';
  }
  return XML + '<LinearLayout ' + NS + ' android:id="@+id/w_root" android:layout_width="match_parent" android:layout_height="match_parent"' +
    ' android:orientation="vertical" android:padding="12dp" android:background="@drawable/widget_bg">\n' +
    '    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal">\n' +
    '        ' + tv('w_next_label', 'Keyingi namoz', 11, '#9A968A', 'android:layout_width="0dp" android:layout_weight="1"').replace('android:layout_width="wrap_content" android:layout_height="wrap_content" ', 'android:layout_height="wrap_content" ') + '\n' +
    '        ' + tv('w_ram', 'Ramazonga qoldi: 98 kun', 11, '#F3D77A') + '\n' +
    '    </LinearLayout>\n' +
    '    <LinearLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:orientation="horizontal" android:gravity="center_vertical">\n' +
    '        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical">\n' +
    '            ' + tv('w_next_name', 'Asr', 24, '#F5F0E1', 'android:fontFamily="serif" android:textStyle="bold"') + '\n' +
    '            <Chronometer android:id="@+id/w_countdown" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="#9A968A" android:textSize="12sp"/>\n' +
    '        </LinearLayout>\n' +
    '        ' + tv('w_next_time', '15:04', 32, '#D4AF37', 'android:fontFamily="serif" android:textStyle="bold"') + '\n' +
    '    </LinearLayout>\n' +
    '    <FrameLayout android:layout_width="match_parent" android:layout_height="1dp" android:background="@drawable/widget_divider" android:layout_marginBottom="6dp"/>\n' +
    '    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal">\n' +
    cols +
    '    </LinearLayout>\n' +
    '</LinearLayout>\n';
}

function layoutSteps() {
  return XML + '<LinearLayout ' + NS + ' android:id="@+id/w_root" android:layout_width="match_parent" android:layout_height="match_parent"' +
    ' android:orientation="vertical" android:padding="14dp" android:background="@drawable/widget_bg">\n' +
    '    ' + tv('w_s_title', 'Qadam', 12, '#D4AF37', 'android:fontFamily="serif" android:textStyle="bold"') + '\n' +
    '    <LinearLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:orientation="horizontal" android:gravity="center_vertical">\n' +
    '        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="3" android:orientation="vertical">\n' +
    '            ' + tv('w_s_today_l', 'Bugun', 11, '#9A968A') + '\n' +
    '            <LinearLayout android:layout_width="wrap_content" android:layout_height="wrap_content" android:orientation="horizontal" android:gravity="bottom">\n' +
    '                ' + tv('w_s_today', '6 214', 30, '#F3D77A', 'android:fontFamily="serif" android:textStyle="bold"') + '\n' +
    '                ' + tv('w_s_goal', '/ 8 000', 12, '#9A968A', 'android:layout_marginLeft="5dp" android:layout_marginBottom="5dp"') + '\n' +
    '            </LinearLayout>\n' +
    '        </LinearLayout>\n' +
    '        <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="2" android:orientation="vertical">\n' +
    '            ' + tv('w_s_yest_l', 'Kecha', 11, '#9A968A') + '\n' +
    '            ' + tv('w_s_yest', '7 530', 20, '#F5F0E1', 'android:fontFamily="serif" android:textStyle="bold"') + '\n' +
    '        </LinearLayout>\n' +
    '    </LinearLayout>\n' +
    '    <ProgressBar android:id="@+id/w_s_bar" style="?android:attr/progressBarStyleHorizontal" android:layout_width="match_parent" android:layout_height="8dp"' +
    ' android:max="100" android:progress="78" android:progressDrawable="@drawable/widget_progress"/>\n' +
    '</LinearLayout>\n';
}

function layoutNotes() {
  const SAMPLE = [['09:30', '📝 Dori ichish'], ['14:00', '⏰ Uchrashuv'], ['20:15', '📝 Zikr']];
  let rows = '';
  for (let i = 0; i < 3; i++) {
    rows += '    <LinearLayout android:id="@+id/w_i' + i + '" android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:orientation="horizontal" android:gravity="center_vertical">\n' +
      '        ' + tv('w_i' + i + '_time', SAMPLE[i][0], 13, '#F3D77A', 'android:fontFamily="serif" android:textStyle="bold" android:minWidth="74dp"') + '\n' +
      '        ' + tv('w_i' + i + '_title', SAMPLE[i][1], 14, '#F5F0E1', 'android:layout_width="0dp" android:layout_weight="1"').replace('android:layout_width="wrap_content" android:layout_height="wrap_content" ', 'android:layout_height="wrap_content" ') + '\n' +
      '    </LinearLayout>\n';
  }
  return XML + '<LinearLayout ' + NS + ' android:id="@+id/w_root" android:layout_width="match_parent" android:layout_height="match_parent"' +
    ' android:orientation="vertical" android:padding="14dp" android:background="@drawable/widget_bg">\n' +
    '    ' + tv('w_n_title', 'Yaqin eslatmalar', 12, '#D4AF37', 'android:fontFamily="serif" android:textStyle="bold" android:layout_marginBottom="4dp"') + '\n' +
    rows +
    '    ' + tv('w_n_empty', 'Hozircha yöq', 14, '#9A968A', 'android:visibility="gone" android:layout_marginTop="6dp"') + '\n' +
    '</LinearLayout>\n';
}

function info(layout, descName, w, h, cw, ch) {
  return XML + '<appwidget-provider ' + NS + '\n' +
    '    android:minWidth="' + w + 'dp" android:minHeight="' + h + 'dp"\n' +
    '    android:targetCellWidth="' + cw + '" android:targetCellHeight="' + ch + '"\n' +
    '    android:minResizeWidth="' + Math.round(w * 0.7) + 'dp" android:minResizeHeight="' + h + 'dp"\n' +
    '    android:updatePeriodMillis="1800000"\n' +
    '    android:initialLayout="@layout/' + layout + '"\n' +
    '    android:previewLayout="@layout/' + layout + '"\n' +
    '    android:description="@string/' + descName + '"\n' +
    '    android:resizeMode="horizontal|vertical"\n' +
    '    android:widgetCategory="home_screen" />\n';
}

const strings = XML + '<resources>\n' +
  '    <string name="zikr_w_prayer_label">Eslatma: Namoz va Ramazon</string>\n' +
  '    <string name="zikr_w_prayer_desc">Namoz vaqtlari va Ramazonga qolgan kunlar</string>\n' +
  '    <string name="zikr_w_steps_label">Eslatma: Qadam</string>\n' +
  '    <string name="zikr_w_steps_desc">Bugungi va kechagi qadamlar</string>\n' +
  '    <string name="zikr_w_notes_label">Eslatma: Eslatmalar</string>\n' +
  '    <string name="zikr_w_notes_desc">Yaqin eslatmalar va uyg\u2018otgichlar</string>\n' +
  '</resources>\n';

const withFiles = (config) =>
  withDangerousMod(config, [
    'android',
    async (cfg) => {
      const pkg = cfg.android.package;
      const root = cfg.modRequest.platformProjectRoot;
      const main = path.join(root, 'app', 'src', 'main');
      const dir = path.join(main, 'java', ...pkg.split('.'));
      fs.mkdirSync(dir, { recursive: true });
      for (const name of Object.keys(KT)) {
        fs.writeFileSync(path.join(dir, name + '.kt'), KT[name].split('__PKG__').join(pkg));
      }
      const w = (rel, content) => {
        const p = path.join(main, 'res', rel);
        fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.writeFileSync(p, content);
      };
      w('drawable/widget_bg.xml', bg);
      w('drawable/widget_progress.xml', progress);
      w('drawable/widget_divider.xml', divider);
      w('layout/widget_prayer.xml', layoutPrayer());
      w('layout/widget_steps.xml', layoutSteps());
      w('layout/widget_notes.xml', layoutNotes());
      w('xml/widget_prayer_info.xml', info('widget_prayer', 'zikr_w_prayer_desc', 250, 110, 4, 2));
      w('xml/widget_steps_info.xml', info('widget_steps', 'zikr_w_steps_desc', 180, 110, 3, 2));
      w('xml/widget_notes_info.xml', info('widget_notes', 'zikr_w_notes_desc', 250, 110, 4, 2));
      w('values/zikr_widget_strings.xml', strings);
      return cfg;
    },
  ]);

const withManifest = (config) =>
  withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application[0];
    app.receiver = app.receiver || [];
    const add = (cls, label, xml) => {
      if (app.receiver.some((x) => x.$['android:name'] === cls)) return;
      app.receiver.push({
        $: { 'android:name': cls, 'android:exported': 'true', 'android:label': label },
        'intent-filter': [{ action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] }],
        'meta-data': [{ $: { 'android:name': 'android.appwidget.provider', 'android:resource': xml } }],
      });
    };
    add('.ZikrWidgetPrayer', '@string/zikr_w_prayer_label', '@xml/widget_prayer_info');
    add('.ZikrWidgetSteps', '@string/zikr_w_steps_label', '@xml/widget_steps_info');
    add('.ZikrWidgetNotes', '@string/zikr_w_notes_label', '@xml/widget_notes_info');
    return cfg;
  });

module.exports = (config) => withManifest(withFiles(config));
