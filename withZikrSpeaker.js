// Eslatma: ovoz bilan o'qish uchun Android kodi (Expo config plugin).
// Bu fayl build paytida avtomatik ishlaydi. Uni o'zgartirish shart emas.
const { withDangerousMod, withMainApplication, withAndroidManifest } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const PKG = 'uz.zikreslatma.app';

const FILES = {
  ZikrAlarmReceiver: `package uz.zikreslatma.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

class ZikrAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val svc = Intent(context, ZikrSpeakService::class.java)
        val extras = intent.extras
        if (extras != null) {
            svc.putExtras(extras)
        }
        try {
            ContextCompat.startForegroundService(context, svc)
        } catch (e: Exception) {
            ZikrSpeakService.postPlain(
                context,
                intent.getIntExtra("id", 1000),
                intent.getStringExtra("title") ?: "Eslatma",
                intent.getStringExtra("body") ?: ""
            )
        }
    }
}
`,
  ZikrBootReceiver: `package uz.zikreslatma.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class ZikrBootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        try {
            ZikrScheduler.rescheduleFromPrefs(context)
        } catch (e: Exception) {
        }
    }
}
`,
  ZikrScheduler: `package uz.zikreslatma.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject

object ZikrScheduler {
    private const val PREFS = "zikr_prefs"
    private const val KEY_ITEMS = "items"
    private const val KEY_COUNT = "count"
    private const val ACTION = "uz.zikreslatma.app.ZIKR_ALARM"
    private const val BASE = 1000

    private fun alarmManager(context: Context): AlarmManager {
        return context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    }

    private fun pending(context: Context, index: Int, item: JSONObject): PendingIntent {
        val intent = Intent(context, ZikrAlarmReceiver::class.java)
        intent.action = ACTION
        intent.putExtra("id", BASE + index)
        intent.putExtra("title", item.optString("title", "Eslatma"))
        intent.putExtra("body", item.optString("body", ""))
        intent.putExtra("lang", item.optString("lang", "uz"))
        intent.putExtra("repeat", item.optInt("repeat", 1))
        intent.putExtra("speak", item.optBoolean("speak", true))
        return PendingIntent.getBroadcast(
            context,
            BASE + index,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    private fun cancelStored(context: Context) {
        val sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val count = sp.getInt(KEY_COUNT, 0)
        val am = alarmManager(context)
        for (i in 0 until count) {
            val intent = Intent(context, ZikrAlarmReceiver::class.java)
            intent.action = ACTION
            val pi = PendingIntent.getBroadcast(
                context,
                BASE + i,
                intent,
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            )
            if (pi != null) {
                am.cancel(pi)
                pi.cancel()
            }
        }
    }

    fun cancelAll(context: Context) {
        cancelStored(context)
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .remove(KEY_ITEMS)
            .putInt(KEY_COUNT, 0)
            .apply()
    }

    fun scheduleAll(context: Context, items: JSONArray) {
        cancelStored(context)
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_ITEMS, items.toString())
            .putInt(KEY_COUNT, items.length())
            .apply()
        arm(context, items)
    }

    fun rescheduleFromPrefs(context: Context) {
        val sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val raw = sp.getString(KEY_ITEMS, null) ?: return
        arm(context, JSONArray(raw))
    }

    private fun arm(context: Context, items: JSONArray) {
        val am = alarmManager(context)
        val now = System.currentTimeMillis()
        val canExact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()
        for (i in 0 until items.length()) {
            val item = items.optJSONObject(i) ?: continue
            val t = item.optLong("t", 0L)
            if (t <= now) continue
            val pi = pending(context, i, item)
            try {
                if (canExact) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi)
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi)
                }
            } catch (e: SecurityException) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, pi)
            }
        }
    }
}
`,
  ZikrSpeakService: `package uz.zikreslatma.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import java.util.Locale

class ZikrSpeakService : Service(), TextToSpeech.OnInitListener {

    private class Job(val text: String, val lang: String, val repeat: Int, val uid: String)

    companion object {
        const val CHANNEL_ID = "zikr_voice"
        const val SERVICE_CHANNEL_ID = "zikr_voice_service"
        private const val FG_ID = 7001

        fun ensureChannels(context: Context) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                val main = NotificationChannel(CHANNEL_ID, "Eslatma", NotificationManager.IMPORTANCE_HIGH)
                main.setSound(null, null)
                main.enableVibration(true)
                nm.createNotificationChannel(main)
                val svc = NotificationChannel(SERVICE_CHANNEL_ID, "Ovoz", NotificationManager.IMPORTANCE_LOW)
                svc.setSound(null, null)
                nm.createNotificationChannel(svc)
            }
        }

        fun smallIcon(context: Context): Int {
            val id = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
            return if (id != 0) id else context.applicationInfo.icon
        }

        fun zikrNotification(context: Context, title: String, body: String): Notification {
            val b = NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(smallIcon(context))
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setAutoCancel(true)
            val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
            if (launch != null) {
                val pi = PendingIntent.getActivity(
                    context,
                    0,
                    launch,
                    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
                )
                b.setContentIntent(pi)
            }
            val colorId = context.resources.getIdentifier("notification_icon_color", "color", context.packageName)
            if (colorId != 0) {
                b.setColor(ContextCompat.getColor(context, colorId))
            }
            return b.build()
        }

        fun playDefaultSound(context: Context) {
            try {
                val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                val r = RingtoneManager.getRingtone(context, uri)
                if (r != null) r.play()
            } catch (e: Exception) {
            }
        }

        fun postPlain(context: Context, id: Int, title: String, body: String) {
            try {
                ensureChannels(context)
                val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                nm.notify(id, zikrNotification(context, title, body))
                playDefaultSound(context)
            } catch (e: Exception) {
            }
        }

        fun localeFor(lang: String): Locale {
            return when (lang) {
                "uz" -> Locale("uz", "UZ")
                "ar" -> Locale("ar")
                "ru" -> Locale("ru", "RU")
                else -> Locale.US
            }
        }
    }

    private var tts: TextToSpeech? = null
    private var initDone = false
    private var ttsReady = false
    private val queue = mutableListOf<Job>()
    private var current: Job? = null
    private var lastUid: String? = null
    private val handler = Handler(Looper.getMainLooper())
    private var watchdog: Runnable? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var counter = 0

    override fun onBind(intent: Intent?): IBinder? {
        return null
    }

    override fun onCreate() {
        super.onCreate()
        ensureChannels(this)
        try {
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            val wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "eslatma:speak")
            wl.acquire(10 * 60 * 1000L)
            wakeLock = wl
        } catch (e: Exception) {
        }
    }

    private fun goForeground() {
        val n = NotificationCompat.Builder(this, SERVICE_CHANNEL_ID)
            .setSmallIcon(smallIcon(this))
            .setContentTitle("Eslatma")
            .setContentText("...")
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setOngoing(true)
            .build()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(FG_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
        } else {
            startForeground(FG_ID, n)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        try {
            goForeground()
        } catch (e: Exception) {
        }
        if (intent == null) {
            finishService()
            return START_NOT_STICKY
        }
        val id = intent.getIntExtra("id", 1000)
        val title = intent.getStringExtra("title") ?: "Eslatma"
        val body = intent.getStringExtra("body") ?: ""
        val lang = intent.getStringExtra("lang") ?: "uz"
        val repeat = intent.getIntExtra("repeat", 1).coerceIn(1, 100)
        val speak = intent.getBooleanExtra("speak", true)
        val notify = intent.getBooleanExtra("notify", true)

        if (notify) {
            try {
                val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                nm.notify(id, zikrNotification(this, title, body))
            } catch (e: Exception) {
            }
        }

        if (!speak || body.isEmpty()) {
            if (notify) playDefaultSound(this)
            maybeFinishSoon(1500L)
            return START_NOT_STICKY
        }

        counter++
        queue.add(Job(body, lang, repeat, "z" + id + "_" + counter))
        if (tts == null) {
            tts = TextToSpeech(applicationContext, this)
        } else if (initDone) {
            startNext()
        }
        return START_NOT_STICKY
    }

    override fun onInit(status: Int) {
        handler.post { handleInit(status) }
    }

    private fun handleInit(status: Int) {
        initDone = true
        val t = tts
        if (status == TextToSpeech.SUCCESS && t != null) {
            ttsReady = true
            try {
                t.setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build()
                )
            } catch (e: Exception) {
            }
            t.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {
                }

                override fun onDone(utteranceId: String?) {
                    handler.post { onUtteranceEnd(utteranceId) }
                }

                override fun onError(utteranceId: String?) {
                    handler.post { onUtteranceEnd(utteranceId) }
                }
            })
        }
        startNext()
    }

    private fun onUtteranceEnd(id: String?) {
        if (id != null && id == lastUid) {
            jobFinished()
        }
    }

    private fun startNext() {
        if (current != null) return
        if (queue.isEmpty()) {
            maybeFinishSoon(800L)
            return
        }
        val job = queue.removeAt(0)
        current = job
        val t = tts
        if (!ttsReady || t == null) {
            playDefaultSound(this)
            jobFinished()
            return
        }
        var res = TextToSpeech.LANG_NOT_SUPPORTED
        try {
            res = t.setLanguage(localeFor(job.lang))
        } catch (e: Exception) {
        }
        if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
            playDefaultSound(this)
            jobFinished()
            return
        }
        lastUid = job.uid + "_" + job.repeat
        for (i in 1..job.repeat) {
            t.speak(job.text, TextToSpeech.QUEUE_ADD, null, job.uid + "_" + i)
            if (i < job.repeat) {
                t.playSilentUtterance(600L, TextToSpeech.QUEUE_ADD, job.uid + "_s" + i)
            }
        }
        val w = Runnable {
            try {
                tts?.stop()
            } catch (e: Exception) {
            }
            jobFinished()
        }
        watchdog = w
        handler.postDelayed(w, job.repeat * 12000L + 20000L)
    }

    private fun jobFinished() {
        val w = watchdog
        if (w != null) handler.removeCallbacks(w)
        watchdog = null
        lastUid = null
        current = null
        startNext()
    }

    private fun maybeFinishSoon(delayMs: Long) {
        handler.postDelayed({
            if (current == null && queue.isEmpty()) {
                finishService()
            }
        }, delayMs)
    }

    private fun finishService() {
        try {
            stopForeground(true)
        } catch (e: Exception) {
        }
        stopSelf()
    }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        try {
            tts?.stop()
            tts?.shutdown()
        } catch (e: Exception) {
        }
        tts = null
        try {
            val wl = wakeLock
            if (wl != null && wl.isHeld) wl.release()
        } catch (e: Exception) {
        }
        super.onDestroy()
    }
}
`,
  ZikrSpeakerModule: `package uz.zikreslatma.app

import android.content.Intent
import android.speech.tts.TextToSpeech
import androidx.core.content.ContextCompat
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager
import org.json.JSONArray
import java.util.Locale

class ZikrPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> {
        return listOf(ZikrSpeakerModule(reactContext))
    }

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
        return emptyList()
    }
}

class ZikrSpeakerModule(private val appContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(appContext) {

    override fun getName(): String {
        return "ZikrSpeaker"
    }

    @ReactMethod
    fun scheduleAll(json: String, promise: Promise) {
        try {
            ZikrScheduler.scheduleAll(appContext, JSONArray(json))
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("E_SCHEDULE", e.message, e)
        }
    }

    @ReactMethod
    fun cancelAll(promise: Promise) {
        try {
            ZikrScheduler.cancelAll(appContext)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("E_CANCEL", e.message, e)
        }
    }

    @ReactMethod
    fun speakNow(text: String, lang: String, repeat: Int, promise: Promise) {
        try {
            val i = Intent(appContext, ZikrSpeakService::class.java)
            i.putExtra("id", 99999)
            i.putExtra("title", "")
            i.putExtra("body", text)
            i.putExtra("lang", lang)
            i.putExtra("repeat", repeat)
            i.putExtra("speak", true)
            i.putExtra("notify", false)
            ContextCompat.startForegroundService(appContext, i)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("E_SPEAK", e.message, e)
        }
    }

    @ReactMethod
    fun checkLanguages(promise: Promise) {
        var engine: TextToSpeech? = null
        engine = TextToSpeech(appContext.applicationContext, TextToSpeech.OnInitListener { status ->
            val map = Arguments.createMap()
            val e = engine
            val list = listOf(
                Pair("uz", Locale("uz", "UZ")),
                Pair("ar", Locale("ar")),
                Pair("ru", Locale("ru", "RU")),
                Pair("en", Locale.US)
            )
            for (p in list) {
                var ok = false
                if (status == TextToSpeech.SUCCESS && e != null) {
                    try {
                        ok = e.isLanguageAvailable(p.second) >= TextToSpeech.LANG_AVAILABLE
                    } catch (ex: Exception) {
                    }
                }
                map.putBoolean(p.first, ok)
            }
            try {
                if (e != null) e.shutdown()
            } catch (ex: Exception) {
            }
            promise.resolve(map)
        })
    }
}
`,
};

module.exports = function withZikrSpeaker(config) {
  // 1) Kotlin fayllarni yozish
  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'java', ...PKG.split('.'));
      fs.mkdirSync(dir, { recursive: true });
      Object.keys(FILES).forEach((name) => {
        fs.writeFileSync(path.join(dir, name + '.kt'), FILES[name]);
      });
      return cfg;
    },
  ]);

  // 2) Modulni MainApplication'ga ulash
  config = withMainApplication(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (cfg.modResults.language !== 'kt') {
      throw new Error('MainApplication Kotlin emas, plugin ishlamaydi');
    }
    if (!src.includes('ZikrPackage()')) {
      const marker = 'PackageList(this).packages';
      if (!src.includes(marker)) {
        throw new Error('MainApplication ichida PackageList topilmadi');
      }
      src = src.replace(marker, marker + '.toMutableList().apply { add(ZikrPackage()) }');
    }
    cfg.modResults.contents = src;
    return cfg;
  });

  // 3) Manifest: service, receiver, queries
  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    const app = manifest.application[0];

    app.service = app.service || [];
    if (!app.service.some((s) => s.$['android:name'] === PKG + '.ZikrSpeakService')) {
      app.service.push({
        $: {
          'android:name': PKG + '.ZikrSpeakService',
          'android:exported': 'false',
          'android:foregroundServiceType': 'mediaPlayback',
        },
      });
    }

    app.receiver = app.receiver || [];
    if (!app.receiver.some((r) => r.$['android:name'] === PKG + '.ZikrAlarmReceiver')) {
      app.receiver.push({
        $: { 'android:name': PKG + '.ZikrAlarmReceiver', 'android:exported': 'false' },
      });
    }
    if (!app.receiver.some((r) => r.$['android:name'] === PKG + '.ZikrBootReceiver')) {
      app.receiver.push({
        $: { 'android:name': PKG + '.ZikrBootReceiver', 'android:exported': 'true' },
        'intent-filter': [
          {
            action: [
              { $: { 'android:name': 'android.intent.action.BOOT_COMPLETED' } },
              { $: { 'android:name': 'android.intent.action.MY_PACKAGE_REPLACED' } },
            ],
          },
        ],
      });
    }

    // Android 11+: TextToSpeech ishlashi uchun
    manifest.queries = manifest.queries || [];
    const hasTts = manifest.queries.some(
      (q) => q.intent && q.intent.some((i) => i.action && i.action.some((a) => a.$['android:name'] === 'android.intent.action.TTS_SERVICE'))
    );
    if (!hasTts) {
      manifest.queries.push({
        intent: [{ action: [{ $: { 'android:name': 'android.intent.action.TTS_SERVICE' } }] }],
      });
    }
    return cfg;
  });

  return config;
};
