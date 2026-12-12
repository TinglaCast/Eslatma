const fs = require('fs');
const path = require('path');
const { withAndroidManifest, withDangerousMod, withMainApplication } = require('expo/config-plugins');

const FILES = {};

FILES.ZikrNotify = String.raw`package __PKG__

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import org.json.JSONObject
import java.util.Locale

object ZikrNotify {
    fun localeOf(l: String): Locale {
        return when (l) {
            "uz" -> Locale("uz", "UZ")
            "ar" -> Locale("ar")
            "ru" -> Locale("ru", "RU")
            else -> Locale.ENGLISH
        }
    }

    fun ensureChannels(ctx: Context) {
        if (Build.VERSION.SDK_INT < 26) return
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val a = NotificationChannel("zikr_alarm", "Uyg'otgich", NotificationManager.IMPORTANCE_HIGH)
        a.setSound(null, null)
        a.enableVibration(false)
        nm.createNotificationChannel(a)
        val m = NotificationChannel("zikr_mute", "Eslatma (ovozli o'qish)", NotificationManager.IMPORTANCE_DEFAULT)
        m.setSound(null, null)
        m.enableVibration(true)
        nm.createNotificationChannel(m)
        val s = NotificationChannel("zikr_sound", "Eslatma", NotificationManager.IMPORTANCE_DEFAULT)
        nm.createNotificationChannel(s)
    }

    private fun actionPi(ctx: Context, action: String, item: String, nid: Int, code: Int): PendingIntent {
        val i = Intent(ctx, ZikrAlarmReceiver::class.java)
        i.setAction(action)
        i.putExtra("item", item)
        i.putExtra("nid", nid)
        return PendingIntent.getBroadcast(ctx, code, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    fun build(ctx: Context, o: JSONObject, nid: Int): Notification {
        ensureChannels(ctx)
        val kind = o.optString("kind")
        val speak = o.optBoolean("speak")
        val azan = o.optBoolean("azan")
        val cue = o.optString("cue")
        val hasCue = cue.isNotBlank() && ctx.resources.getIdentifier(cue, "raw", ctx.packageName) != 0
        val quiet = speak || azan || hasCue
        val ch = if (kind == "alarm") "zikr_alarm" else if (quiet) "zikr_mute" else "zikr_sound"
        var icon = ctx.resources.getIdentifier("notification_icon", "drawable", ctx.packageName)
        if (icon == 0) icon = ctx.applicationInfo.icon
        val launch = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: Intent()
        val content = PendingIntent.getActivity(ctx, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val title = o.optString("title")
        val body = o.optString("body")
        val b = NotificationCompat.Builder(ctx, ch)
            .setSmallIcon(icon)
            .setColor(0xFFD4AF37.toInt())
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(content)
            .setWhen(o.optLong("t"))
            .setShowWhen(true)
        if (kind == "alarm") {
            val json = o.toString()
            b.setPriority(NotificationCompat.PRIORITY_HIGH)
            b.setCategory(NotificationCompat.CATEGORY_ALARM)
            b.setAutoCancel(false)
            b.addAction(0, o.optString("stopLabel", "Stop"), actionPi(ctx, "ZIKR_STOP", json, nid, nid * 3 + 1))
            b.addAction(0, o.optString("snoozeLabel", "5 min"), actionPi(ctx, "ZIKR_SNOOZE", json, nid, nid * 3 + 2))
            b.setDeleteIntent(actionPi(ctx, "ZIKR_STOP", json, nid, nid * 3 + 1))
        } else {
            b.setPriority(NotificationCompat.PRIORITY_DEFAULT)
            b.setCategory(NotificationCompat.CATEGORY_REMINDER)
            b.setAutoCancel(true)
            if (azan) {
                b.addAction(0, o.optString("stopLabel", "Stop"), actionPi(ctx, "ZIKR_STOP", o.toString(), nid, nid * 3 + 1))
            }
        }
        return b.build()
    }

    fun nidOf(o: JSONObject): Int {
        return ((o.optLong("t") / 1000L) % 100000L).toInt() + 100
    }
}
`;

FILES.ZikrScheduler = String.raw`package __PKG__

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray

object ZikrScheduler {
    private const val PREFS = "zikr_sched"
    private const val KEY = "items"

    fun load(ctx: Context): JSONArray {
        val s = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "[]") ?: "[]"
        return try { JSONArray(s) } catch (e: Exception) { JSONArray() }
    }

    fun save(ctx: Context, json: String) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply()
    }

    fun canExact(ctx: Context): Boolean {
        if (Build.VERSION.SDK_INT < 31) return true
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        return am.canScheduleExactAlarms()
    }

    private fun firePi(ctx: Context): PendingIntent {
        val i = Intent(ctx, ZikrAlarmReceiver::class.java)
        i.setAction("ZIKR_FIRE")
        return PendingIntent.getBroadcast(ctx, 7001, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    private fun showPi(ctx: Context): PendingIntent {
        val launch = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: Intent()
        return PendingIntent.getActivity(ctx, 7002, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    fun scheduleAll(ctx: Context, json: String) {
        val now = System.currentTimeMillis()
        val out = JSONArray(json)
        val old = load(ctx)
        for (i in 0 until old.length()) {
            val o = old.optJSONObject(i) ?: continue
            if (o.optBoolean("snooze") && o.optLong("t") > now) out.put(o)
        }
        save(ctx, out.toString())
        scheduleNext(ctx)
    }

    fun cancelAll(ctx: Context) {
        save(ctx, "[]")
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        am.cancel(firePi(ctx))
    }

    fun scheduleNext(ctx: Context) {
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val pi = firePi(ctx)
        val arr = load(ctx)
        val now = System.currentTimeMillis()
        var best = Long.MAX_VALUE
        var isAlarm = false
        for (i in 0 until arr.length()) {
            val o = arr.optJSONObject(i) ?: continue
            val t = o.optLong("t")
            if (t < now - 120000L) continue
            val alarm = o.optString("kind") == "alarm"
            if (t < best) {
                best = t
                isAlarm = alarm
            } else if (t == best && alarm) {
                isAlarm = true
            }
        }
        am.cancel(pi)
        if (best == Long.MAX_VALUE) return
        val trigger = if (best < now + 1000L) now + 1000L else best
        try {
            if (isAlarm) {
                am.setAlarmClock(AlarmManager.AlarmClockInfo(trigger, showPi(ctx)), pi)
            } else if (canExact(ctx)) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pi)
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pi)
            }
        } catch (e: SecurityException) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pi)
        }
    }
}
`;

FILES.ZikrAlarmReceiver = String.raw`package __PKG__

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject

class ZikrAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent?) {
        val action = intent?.action ?: return
        if (action == "ZIKR_FIRE") {
            fire(ctx)
        } else if (action == "ZIKR_STOP") {
            stop(ctx, intent!!.getIntExtra("nid", 0))
        } else if (action == "ZIKR_STEPSAMPLE") {
            val pr2 = goAsync()
            ZikrSteps.sample(ctx) {
                try { pr2.finish() } catch (e: Exception) {}
            }
        } else if (action == "ZIKR_MIDNIGHT") {
            val pr = goAsync()
            ZikrSteps.midnight(ctx) {
                try { pr.finish() } catch (e: Exception) {}
            }
        } else if (action == "ZIKR_SNOOZE") {
            val nid = intent!!.getIntExtra("nid", 0)
            stop(ctx, nid)
            val s = intent.getStringExtra("item")
            if (s != null) {
                try {
                    val o = JSONObject(s)
                    o.put("t", System.currentTimeMillis() + 300000L)
                    o.put("snooze", true)
                    val arr = ZikrScheduler.load(ctx)
                    arr.put(o)
                    ZikrScheduler.save(ctx, arr.toString())
                    ZikrScheduler.scheduleNext(ctx)
                } catch (e: Exception) {
                }
            }
        }
    }

    private fun stop(ctx: Context, nid: Int) {
        try { ctx.stopService(Intent(ctx, ZikrSpeakService::class.java)) } catch (e: Exception) {}
        try { NotificationManagerCompat.from(ctx).cancel(nid) } catch (e: Exception) {}
    }

    private fun fire(ctx: Context) {
        val now = System.currentTimeMillis()
        val arr = ZikrScheduler.load(ctx)
        val keep = JSONArray()
        val due = ArrayList<JSONObject>()
        for (i in 0 until arr.length()) {
            val o = arr.optJSONObject(i) ?: continue
            val t = o.optLong("t")
            if (t <= now + 1500L) {
                if (t >= now - 120000L) due.add(o)
            } else {
                keep.put(o)
            }
        }
        ZikrScheduler.save(ctx, keep.toString())
        ZikrScheduler.scheduleNext(ctx)
        for (o in due) {
            val nid = ZikrNotify.nidOf(o)
            try {
                val si = Intent(ctx, ZikrSpeakService::class.java)
                si.putExtra("item", o.toString())
                si.putExtra("nid", nid)
                ContextCompat.startForegroundService(ctx, si)
            } catch (e: Exception) {
                try {
                    NotificationManagerCompat.from(ctx).notify(nid, ZikrNotify.build(ctx, o, nid))
                } catch (e2: Exception) {
                }
            }
        }
    }
}
`;

FILES.ZikrSteps = String.raw`package __PKG__

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Handler
import android.os.Looper
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

object ZikrSteps {
    private const val PREFS = "zikr_steps"

    fun dayKey(offset: Int): String {
        val c = Calendar.getInstance()
        c.add(Calendar.DAY_OF_YEAR, offset)
        return SimpleDateFormat("yyyyMMdd", Locale.US).format(c.time)
    }

    fun readCounter(ctx: Context, cb: (Float) -> Unit) {
        val sm = ctx.getSystemService(Context.SENSOR_SERVICE) as SensorManager
        val s = sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
        if (s == null) {
            cb(-1f)
            return
        }
        var done = false
        val handler = Handler(Looper.getMainLooper())
        val l = object : SensorEventListener {
            override fun onSensorChanged(e: SensorEvent) {
                if (done) return
                done = true
                sm.unregisterListener(this)
                cb(e.values[0])
            }

            override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
        }
        val ok = try { sm.registerListener(l, s, SensorManager.SENSOR_DELAY_NORMAL, handler) } catch (e: Exception) { false }
        if (!ok) {
            cb(-1f)
            return
        }
        handler.postDelayed({
            if (!done) {
                done = true
                sm.unregisterListener(l)
                cb(-1f)
            }
        }, 3000L)
    }

    @Synchronized
    private fun addSteps(ctx: Context, cur: Float, key: String, guard: Boolean): Int {
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val lastCur = p.getFloat("last_cur", -1f)
        var acc = p.getInt("acc_" + key, 0)
        if (lastCur >= 0f) {
            val d = if (cur >= lastCur) cur - lastCur else cur
            if (d > 0f && !guard) acc += d.toInt()
        }
        p.edit().putInt("acc_" + key, acc).putFloat("last_cur", cur).putLong("last_t", System.currentTimeMillis()).apply()
        return acc
    }

    @Synchronized
    fun addValid(ctx: Context, n: Int) {
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val key = "acc_" + dayKey(0)
        p.edit().putInt(key, p.getInt(key, 0) + n).apply()
    }

    fun read(ctx: Context, cur: Float, guard: Boolean): IntArray {
        val acc = addSteps(ctx, cur, dayKey(0), guard)
        val p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        return intArrayOf(acc, p.getInt("acc_" + dayKey(-1), -1))
    }

    fun sample(ctx: Context, done: () -> Unit) {
        readCounter(ctx) { cur ->
            if (cur >= 0f) addSteps(ctx, cur, dayKey(0), false)
            try { ZikrWidgets.refreshAll(ctx) } catch (e: Exception) {}
            scheduleSample(ctx)
            done()
        }
    }

    fun midnight(ctx: Context, done: () -> Unit) {
        readCounter(ctx) { cur ->
            if (cur >= 0f) addSteps(ctx, cur, dayKey(-1), false)
            try { ZikrWidgets.refreshAll(ctx) } catch (e: Exception) {}
            scheduleMidnight(ctx)
            done()
        }
    }

    fun scheduleSample(ctx: Context) {
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val i = Intent(ctx, ZikrAlarmReceiver::class.java)
        i.setAction("ZIKR_STEPSAMPLE")
        val pi = PendingIntent.getBroadcast(ctx, 7004, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        try {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + 600000L, pi)
        } catch (e: Exception) {
        }
    }

    fun scheduleMidnight(ctx: Context) {
        val c = Calendar.getInstance()
        c.add(Calendar.DAY_OF_YEAR, 1)
        c.set(Calendar.HOUR_OF_DAY, 0)
        c.set(Calendar.MINUTE, 0)
        c.set(Calendar.SECOND, 20)
        c.set(Calendar.MILLISECOND, 0)
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val i = Intent(ctx, ZikrAlarmReceiver::class.java)
        i.setAction("ZIKR_MIDNIGHT")
        val pi = PendingIntent.getBroadcast(ctx, 7003, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        try {
            if (ZikrScheduler.canExact(ctx)) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, c.timeInMillis, pi)
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, c.timeInMillis, pi)
            }
        } catch (e: SecurityException) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, c.timeInMillis, pi)
        }
    }
}
`;

FILES.ZikrBootReceiver = String.raw`package __PKG__

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class ZikrBootReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent?) {
        try {
            ZikrScheduler.scheduleNext(ctx)
        } catch (e: Exception) {
        }
        try {
            ZikrWidgets.refreshAll(ctx)
        } catch (e: Exception) {
        }
        try {
            ZikrSteps.scheduleMidnight(ctx)
            ZikrSteps.scheduleSample(ctx)
        } catch (e: Exception) {
        }
    }
}
`;

FILES.ZikrSpeakService = String.raw`package __PKG__

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import androidx.core.app.NotificationManagerCompat
import org.json.JSONObject

class ZikrSpeakService : Service(), TextToSpeech.OnInitListener {
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private val waiting = ArrayList<JSONObject>()
    private val lastIds = HashSet<String>()
    private var player: MediaPlayer? = null
    private val players = ArrayList<MediaPlayer>()
    private var fg = false
    private var active = 0
    private var counter = 0
    private val handler = Handler(Looper.getMainLooper())
    private val ringStop = Runnable { stopRing(); release() }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val json = intent?.getStringExtra("item")
        if (json == null) {
            stopSelf()
            return START_NOT_STICKY
        }
        val o = try { JSONObject(json) } catch (e: Exception) { stopSelf(); return START_NOT_STICKY }
        val nid = intent?.getIntExtra("nid", 1000) ?: 1000
        val n = ZikrNotify.build(this, o, nid)
        try {
            if (!fg) {
                if (Build.VERSION.SDK_INT >= 29) {
                    startForeground(nid, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
                } else {
                    startForeground(nid, n)
                }
                fg = true
            } else {
                NotificationManagerCompat.from(this).notify(nid, n)
            }
        } catch (e: Exception) {
            try { NotificationManagerCompat.from(this).notify(nid, n) } catch (e2: Exception) {}
        }
        if (o.optString("kind") == "alarm") {
            active++
            ring(o.optString("tone"))
            handler.postDelayed(ringStop, 60000L)
        }
        val isAzan = o.optBoolean("azan")
        if (isAzan) {
            active++
            var azRes = resources.getIdentifier(o.optString("azanSound", "azon"), "raw", packageName)
            if (azRes == 0) azRes = resources.getIdentifier("azon", "raw", packageName)
            playRaw(azRes) { release() }
        }
        val text = o.optString("speech", o.optString("body"))
        val wantSpeak = o.optBoolean("speak") && text.isNotBlank() && !isAzan
        val startSpeak: () -> Unit = {
            if (tts == null) tts = TextToSpeech(this, this)
            if (ttsReady) doSpeak(o) else waiting.add(o)
        }
        val cue = o.optString("cue")
        var cueRes = 0
        if (cue.isNotBlank() && o.optString("kind") != "alarm") cueRes = resources.getIdentifier(cue, "raw", packageName)
        if (wantSpeak) active++
        if (cueRes != 0) {
            active++
            playRaw(cueRes) {
                release()
                if (wantSpeak) startSpeak()
            }
        } else if (wantSpeak) {
            startSpeak()
        }
        checkDone()
        return START_NOT_STICKY
    }

    private fun playRaw(resId: Int, onDone: () -> Unit) {
        try {
            val afd = resources.openRawResourceFd(resId)
            val mp = MediaPlayer()
            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            )
            mp.setWakeMode(applicationContext, PowerManager.PARTIAL_WAKE_LOCK)
            mp.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
            afd.close()
            mp.setOnCompletionListener {
                try { it.release() } catch (e: Exception) {}
                players.remove(it)
                onDone()
            }
            mp.setOnErrorListener { m, _, _ ->
                try { m.release() } catch (e: Exception) {}
                players.remove(m)
                onDone()
                true
            }
            mp.prepare()
            players.add(mp)
            mp.start()
        } catch (e: Exception) {
            onDone()
        }
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            ttsReady = true
            tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(id: String?) {}
                override fun onDone(id: String?) { finishUtt(id) }
                override fun onError(id: String?) { finishUtt(id) }
            })
            val copy = ArrayList(waiting)
            waiting.clear()
            for (o in copy) doSpeak(o)
        } else {
            active -= waiting.size
            waiting.clear()
            checkDone()
        }
    }

    private fun finishUtt(id: String?) {
        handler.post {
            if (id != null && lastIds.remove(id)) release()
        }
    }

    private fun doSpeak(o: JSONObject) {
        val t = tts ?: run { release(); return }
        val r = t.setLanguage(ZikrNotify.localeOf(o.optString("lang")))
        if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
            release()
            return
        }
        t.setAudioAttributes(
            AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build()
        )
        var rep = o.optInt("repeat", 1)
        if (rep < 1) rep = 1
        if (rep > 10) rep = 10
        val text = o.optString("speech", o.optString("body"))
        counter++
        val base = "z" + counter + "_"
        lastIds.add(base + rep)
        for (i in 1..rep) {
            t.speak(text, TextToSpeech.QUEUE_ADD, null, base + i)
        }
    }

    private fun makePlayer(setSource: (MediaPlayer) -> Unit): MediaPlayer? {
        try {
            val mp = MediaPlayer()
            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
            )
            setSource(mp)
            mp.isLooping = true
            mp.prepare()
            return mp
        } catch (e: Exception) {
            return null
        }
    }

    private fun ring(tone: String) {
        try {
            var mp: MediaPlayer? = null
            if (tone.isNotBlank()) {
                mp = makePlayer { it.setDataSource(this, Uri.parse(tone)) }
            }
            if (mp == null) {
                val rid = resources.getIdentifier("azaan", "raw", packageName)
                if (rid != 0) {
                    mp = makePlayer {
                        val afd = resources.openRawResourceFd(rid)
                        it.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
                        afd.close()
                    }
                }
            }
            if (mp == null) {
                val dflt: Uri? = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                if (dflt != null) mp = makePlayer { it.setDataSource(this, dflt) }
            }
            if (mp != null) {
                mp.start()
                player = mp
            }
        } catch (e: Exception) {
        }
        try {
            val v = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            val pattern = longArrayOf(0, 600, 400)
            if (Build.VERSION.SDK_INT >= 26) {
                v.vibrate(VibrationEffect.createWaveform(pattern, 0))
            } else {
                v.vibrate(pattern, 0)
            }
        } catch (e: Exception) {
        }
    }

    private fun stopRing() {
        try { player?.stop() } catch (e: Exception) {}
        try { player?.release() } catch (e: Exception) {}
        player = null
        try { (getSystemService(Context.VIBRATOR_SERVICE) as Vibrator).cancel() } catch (e: Exception) {}
    }

    private fun release() {
        active--
        checkDone()
    }

    private fun checkDone() {
        if (active <= 0 && fg) {
            fg = false
            try { stopForeground(Service.STOP_FOREGROUND_DETACH) } catch (e: Exception) {}
            stopSelf()
        } else if (active <= 0) {
            stopSelf()
        }
    }

    override fun onDestroy() {
        handler.removeCallbacks(ringStop)
        stopRing()
        for (m in players) {
            try { m.stop() } catch (e: Exception) {}
            try { m.release() } catch (e: Exception) {}
        }
        players.clear()
        try { tts?.stop() } catch (e: Exception) {}
        try { tts?.shutdown() } catch (e: Exception) {}
        tts = null
        super.onDestroy()
    }
}
`;

FILES.ZikrSpeakerModule = String.raw`package __PKG__

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Handler
import android.os.Looper
import android.hardware.GeomagneticField
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.speech.tts.TextToSpeech
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class ZikrSpeakerModule(private val rc: ReactApplicationContext) : ReactContextBaseJavaModule(rc) {
    private var tts: TextToSpeech? = null

    override fun getName(): String = "ZikrSpeaker"

    @ReactMethod
    fun scheduleAll(json: String, p: Promise) {
        try {
            ZikrScheduler.scheduleAll(rc, json)
            p.resolve(true)
        } catch (e: Exception) {
            p.reject("ERR", e.message)
        }
    }

    @ReactMethod
    fun cancelAll(p: Promise) {
        try {
            ZikrScheduler.cancelAll(rc)
            p.resolve(true)
        } catch (e: Exception) {
            p.reject("ERR", e.message)
        }
    }

    private var csm: SensorManager? = null
    private var cl: SensorEventListener? = null
    private var lastEmit = 0L

    private fun stopCompassInternal() {
        try {
            val m = csm
            val l = cl
            if (m != null && l != null) m.unregisterListener(l)
        } catch (e: Exception) {
        }
        csm = null
        cl = null
    }

    @ReactMethod
    fun startCompass(lat: Double, lon: Double, p: Promise) {
        try {
            stopCompassInternal()
            val m = rc.getSystemService(Context.SENSOR_SERVICE) as SensorManager
            val s = m.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
            if (s == null) {
                p.resolve(false)
                return
            }
            val decl = try {
                GeomagneticField(lat.toFloat(), lon.toFloat(), 0f, System.currentTimeMillis()).declination
            } catch (e: Exception) {
                0f
            }
            var acc = 3
            val r1 = FloatArray(9)
            val r2 = FloatArray(9)
            val o = FloatArray(3)
            val l = object : SensorEventListener {
                override fun onSensorChanged(e: SensorEvent) {
                    val now = System.currentTimeMillis()
                    if (now - lastEmit < 50L) return
                    lastEmit = now
                    SensorManager.getRotationMatrixFromVector(r1, e.values)
                    if (Math.abs(r1[8]) < 0.7f) {
                        SensorManager.remapCoordinateSystem(r1, SensorManager.AXIS_X, SensorManager.AXIS_Z, r2)
                        SensorManager.getOrientation(r2, o)
                    } else {
                        SensorManager.getOrientation(r1, o)
                    }
                    var h = Math.toDegrees(o[0].toDouble()).toFloat() + decl
                    h = ((h % 360f) + 360f) % 360f
                    val mp = Arguments.createMap()
                    mp.putDouble("heading", h.toDouble())
                    mp.putInt("acc", acc)
                    try {
                        rc.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit("zikrHeading", mp)
                    } catch (ex: Exception) {
                    }
                }

                override fun onAccuracyChanged(sensor: Sensor?, a: Int) {
                    acc = a
                }
            }
            m.registerListener(l, s, SensorManager.SENSOR_DELAY_GAME)
            csm = m
            cl = l
            p.resolve(true)
        } catch (e: Exception) {
            p.resolve(false)
        }
    }

    @ReactMethod
    fun stopCompass(p: Promise) {
        stopCompassInternal()
        p.resolve(true)
    }

    @ReactMethod
    fun addListener(name: String) {
    }

    @ReactMethod
    fun removeListeners(count: Int) {
    }

    private var prev: MediaPlayer? = null

    private fun stopPrev() {
        try { prev?.stop() } catch (e: Exception) {}
        try { prev?.release() } catch (e: Exception) {}
        prev = null
    }

    @ReactMethod
    fun listRingtones(p: Promise) {
        try {
            val rm = RingtoneManager(rc)
            rm.setType(RingtoneManager.TYPE_ALARM or RingtoneManager.TYPE_RINGTONE)
            val c = rm.cursor
            val arr = Arguments.createArray()
            while (c.moveToNext()) {
                val m = Arguments.createMap()
                m.putString("title", c.getString(RingtoneManager.TITLE_COLUMN_INDEX))
                m.putString("uri", rm.getRingtoneUri(c.position).toString())
                arr.pushMap(m)
            }
            p.resolve(arr)
        } catch (e: Exception) {
            p.resolve(Arguments.createArray())
        }
    }

    @ReactMethod
    fun previewTone(uri: String, p: Promise) {
        try {
            stopPrev()
            val mp = MediaPlayer()
            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
            )
            if (uri.isBlank()) {
                val rid = rc.resources.getIdentifier("azaan", "raw", rc.packageName)
                val afd = rc.resources.openRawResourceFd(rid)
                mp.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
                afd.close()
            } else {
                mp.setDataSource(rc, Uri.parse(uri))
            }
            mp.prepare()
            mp.start()
            prev = mp
            Handler(Looper.getMainLooper()).postDelayed({ if (prev === mp) stopPrev() }, 5000L)
            p.resolve(true)
        } catch (e: Exception) {
            p.resolve(false)
        }
    }

    @ReactMethod
    fun stopPreview(p: Promise) {
        stopPrev()
        p.resolve(true)
    }

    private var dsm: SensorManager? = null
    private var dl: SensorEventListener? = null

    @ReactMethod
    fun startStepDetector(p: Promise) {
        try {
            if (dl != null) {
                p.resolve(true)
                return
            }
            val m = rc.getSystemService(Context.SENSOR_SERVICE) as SensorManager
            val s = m.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR)
            if (s == null) {
                p.resolve(false)
                return
            }
            val l = object : SensorEventListener {
                override fun onSensorChanged(e: SensorEvent) {
                    val mp = Arguments.createMap()
                    mp.putDouble("t", System.currentTimeMillis().toDouble())
                    try {
                        rc.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit("zikrStep", mp)
                    } catch (ex: Exception) {
                    }
                }

                override fun onAccuracyChanged(sensor: Sensor?, a: Int) {}
            }
            val ok = m.registerListener(l, s, SensorManager.SENSOR_DELAY_FASTEST)
            if (!ok) {
                p.resolve(false)
                return
            }
            dsm = m
            dl = l
            p.resolve(true)
        } catch (e: Exception) {
            p.resolve(false)
        }
    }

    @ReactMethod
    fun stopStepDetector(p: Promise) {
        try {
            val m = dsm
            val l = dl
            if (m != null && l != null) m.unregisterListener(l)
        } catch (e: Exception) {
        }
        dsm = null
        dl = null
        p.resolve(true)
    }

    @ReactMethod
    fun updateWidgets(json: String, p: Promise) {
        try {
            ZikrWidgets.save(rc, json)
            ZikrWidgets.refreshAll(rc)
            p.resolve(true)
        } catch (e: Exception) {
            p.resolve(false)
        }
    }

    @ReactMethod
    fun setAlarmVolumeKeys(on: Boolean, p: Promise) {
        try {
            val act = rc.currentActivity
            if (act == null) {
                p.resolve(false)
                return
            }
            act.runOnUiThread {
                try {
                    act.volumeControlStream = if (on) AudioManager.STREAM_ALARM else AudioManager.USE_DEFAULT_STREAM_TYPE
                } catch (e: Exception) {
                }
            }
            p.resolve(true)
        } catch (e: Exception) {
            p.resolve(false)
        }
    }

    @ReactMethod
    fun isBatteryUnrestricted(p: Promise) {
        try {
            val pm = rc.getSystemService(Context.POWER_SERVICE) as android.os.PowerManager
            p.resolve(pm.isIgnoringBatteryOptimizations(rc.packageName))
        } catch (e: Exception) {
            p.resolve(false)
        }
    }

    private fun openAppDetails() {
        val i = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + rc.packageName))
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        rc.startActivity(i)
    }

    @ReactMethod
    fun openBatterySettings(p: Promise) {
        try {
            val i = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            rc.startActivity(i)
            p.resolve(true)
        } catch (e: Exception) {
            try {
                openAppDetails()
                p.resolve(true)
            } catch (e2: Exception) {
                p.resolve(false)
            }
        }
    }

    @ReactMethod
    fun openAutostartSettings(p: Promise) {
        val cands = arrayOf(
            arrayOf("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"),
            arrayOf("com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"),
            arrayOf("com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity"),
            arrayOf("com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"),
            arrayOf("com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity"),
            arrayOf("com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"),
            arrayOf("com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity"),
            arrayOf("com.transsion.phonemaster", "com.cyin.himgr.autostart.AutoStartActivity"),
            arrayOf("com.letv.android.letvsafe", "com.letv.android.letvsafe.AutobootManageActivity"),
            arrayOf("com.asus.mobilemanager", "com.asus.mobilemanager.powersaver.PowerSaverSettings")
        )
        for (c in cands) {
            try {
                val i = Intent()
                i.component = ComponentName(c[0], c[1])
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                rc.startActivity(i)
                p.resolve(true)
                return
            } catch (e: Exception) {
            }
        }
        try {
            openAppDetails()
        } catch (e: Exception) {
        }
        p.resolve(false)
    }

    @ReactMethod
    fun refreshWidgets(p: Promise) {
        try {
            ZikrWidgets.refreshAll(rc)
            p.resolve(true)
        } catch (e: Exception) {
            p.resolve(false)
        }
    }

    @ReactMethod
    fun addSteps(n: Int, p: Promise) {
        try {
            ZikrSteps.addValid(rc, n)
            p.resolve(true)
        } catch (e: Exception) {
            p.resolve(false)
        }
    }

    @ReactMethod
    fun playCue(name: String, p: Promise) {
        try {
            val rid = rc.resources.getIdentifier(name, "raw", rc.packageName)
            if (rid == 0) {
                p.resolve(false)
                return
            }
            stopPrev()
            val mp = MediaPlayer()
            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            )
            val afd = rc.resources.openRawResourceFd(rid)
            mp.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
            afd.close()
            mp.prepare()
            mp.setOnCompletionListener { if (prev === it) stopPrev() }
            mp.start()
            prev = mp
            p.resolve(true)
        } catch (e: Exception) {
            p.resolve(false)
        }
    }

    private var midSet = false

    @ReactMethod
    fun getSteps(guard: Boolean, p: Promise) {
        try {
            if (!midSet) {
                midSet = true
                ZikrSteps.scheduleMidnight(rc)
                ZikrSteps.scheduleSample(rc)
            }
            ZikrSteps.readCounter(rc) { cur ->
                val m = Arguments.createMap()
                if (cur < 0f) {
                    m.putBoolean("ok", false)
                    m.putInt("today", 0)
                    m.putInt("yesterday", -1)
                } else {
                    val r = ZikrSteps.read(rc, cur, guard)
                    m.putBoolean("ok", true)
                    m.putInt("today", r[0])
                    m.putInt("yesterday", r[1])
                }
                p.resolve(m)
            }
        } catch (e: Exception) {
            p.reject("ERR", e.message)
        }
    }

    @ReactMethod
    fun canScheduleExact(p: Promise) {
        p.resolve(ZikrScheduler.canExact(rc))
    }

    @ReactMethod
    fun openExactSettings(p: Promise) {
        try {
            if (Build.VERSION.SDK_INT >= 31) {
                val i = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + rc.packageName))
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                rc.startActivity(i)
            }
            p.resolve(true)
        } catch (e: Exception) {
            p.reject("ERR", e.message)
        }
    }

    @ReactMethod
    fun speakNow(text: String, lang: String, repeat: Int, p: Promise) {
        try {
            try { tts?.stop(); tts?.shutdown() } catch (e: Exception) {}
            tts = TextToSpeech(rc) { status ->
                val x = tts
                if (status == TextToSpeech.SUCCESS && x != null) {
                    val r = x.setLanguage(ZikrNotify.localeOf(lang))
                    if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                        p.resolve(false)
                    } else {
                        var rep = repeat
                        if (rep < 1) rep = 1
                        if (rep > 10) rep = 10
                        for (i in 1..rep) {
                            x.speak(text, TextToSpeech.QUEUE_ADD, null, "t" + i)
                        }
                        p.resolve(true)
                    }
                } else {
                    p.resolve(false)
                }
            }
        } catch (e: Exception) {
            p.resolve(false)
        }
    }

    @ReactMethod
    fun checkLanguages(p: Promise) {
        try {
            var t2: TextToSpeech? = null
            t2 = TextToSpeech(rc) { status ->
                val m = Arguments.createMap()
                val x = t2
                for (l in arrayOf("uz", "ar", "ru", "en")) {
                    var ok = false
                    if (status == TextToSpeech.SUCCESS && x != null) {
                        val r = x.isLanguageAvailable(ZikrNotify.localeOf(l))
                        ok = r >= TextToSpeech.LANG_AVAILABLE
                    }
                    m.putBoolean(l, ok)
                }
                try { x?.shutdown() } catch (e: Exception) {}
                p.resolve(m)
            }
        } catch (e: Exception) {
            val m = Arguments.createMap()
            m.putBoolean("uz", false)
            m.putBoolean("ar", false)
            m.putBoolean("ru", false)
            m.putBoolean("en", false)
            p.resolve(m)
        }
    }
}
`;

FILES.ZikrSpeakerPackage = String.raw`package __PKG__

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class ZikrSpeakerPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> {
        return listOf(ZikrSpeakerModule(reactContext))
    }

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
        return emptyList()
    }
}
`;

const withKotlin = (config) =>
  withDangerousMod(config, [
    'android',
    async (cfg) => {
      const pkg = cfg.android.package;
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'java', ...pkg.split('.'));
      fs.mkdirSync(dir, { recursive: true });
      const rawDir = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'raw');
      fs.mkdirSync(rawDir, { recursive: true });
      const wanted = ['azon', 'azaan', 'azan1', 'azan2', 'azan3', 'azan4', 'eslatmalar_uchun_audio', 'eslatma_uz', 'eslatma_ar', 'eslatma_ru', 'eslatma_en', 'zikr_uz', 'zikr_ar', 'zikr_ru', 'zikr_en'];
      const norm = (f) => f.replace(/\.mp3$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/_1$/, '');
      const done = {};
      let files = [];
      try { files = fs.readdirSync(cfg.modRequest.projectRoot); } catch (e) {}
      // avval aniq nomli fayllar, keyin bo'sh joyli/boshqacha yozilganlar
      files.sort((x, y) => (/^[a-z0-9_]+\.mp3$/.test(x) ? 0 : 1) - (/^[a-z0-9_]+\.mp3$/.test(y) ? 0 : 1));
      for (const f of files) {
        if (!/\.mp3$/i.test(f)) continue;
        const n = norm(f);
        if (wanted.includes(n) && !done[n]) {
          fs.copyFileSync(path.join(cfg.modRequest.projectRoot, f), path.join(rawDir, n + '.mp3'));
          done[n] = true;
        }
      }
      for (const name of Object.keys(FILES)) {
        fs.writeFileSync(path.join(dir, name + '.kt'), FILES[name].split('__PKG__').join(pkg));
      }
      return cfg;
    },
  ]);

const withManifest = (config) =>
  withAndroidManifest(config, (cfg) => {
    const man = cfg.modResults.manifest;
    const app = man.application[0];
    const add = (key, node) => {
      app[key] = app[key] || [];
      if (!app[key].some((x) => x.$['android:name'] === node.$['android:name'])) app[key].push(node);
    };
    add('receiver', { $: { 'android:name': '.ZikrAlarmReceiver', 'android:exported': 'false' } });
    add('receiver', {
      $: { 'android:name': '.ZikrBootReceiver', 'android:exported': 'true' },
      'intent-filter': [
        {
          action: [
            { $: { 'android:name': 'android.intent.action.BOOT_COMPLETED' } },
            { $: { 'android:name': 'android.intent.action.MY_PACKAGE_REPLACED' } },
          ],
        },
      ],
    });
    add('service', {
      $: {
        'android:name': '.ZikrSpeakService',
        'android:exported': 'false',
        'android:foregroundServiceType': 'mediaPlayback',
      },
    });
    man.queries = man.queries || [];
    if (!JSON.stringify(man.queries).includes('TTS_SERVICE')) {
      man.queries.push({ intent: [{ action: [{ $: { 'android:name': 'android.intent.action.TTS_SERVICE' } }] }] });
    }
    return cfg;
  });

const withPackage = (config) =>
  withMainApplication(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (!src.includes('ZikrSpeakerPackage')) {
      const marker = 'PackageList(this).packages.apply {';
      if (!src.includes(marker)) {
        throw new Error('withZikrSpeaker: MainApplication shabloni topilmadi');
      }
      src = src.replace(marker, marker + '\n              add(ZikrSpeakerPackage())');
    }
    cfg.modResults.contents = src;
    return cfg;
  });

module.exports = (config) => withPackage(withManifest(withKotlin(config)));
