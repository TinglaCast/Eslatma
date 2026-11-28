import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, Switch, TouchableOpacity, ScrollView, StyleSheet,
  Alert, Platform, Linking, StatusBar as RNStatusBar, NativeModules, Vibration, Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const Z = NativeModules.ZikrSpeaker;

const KEY2 = 'eslatma_v2';
const KEY1 = 'zikr_eslatma_v1';
const MAX_ITEMS = 150;
const DAYS_AHEAD = 7;
const LANGS = ['uz', 'ar', 'ru', 'en'];

// ---------- Ranglar (qora klassik) ----------
const BG = '#0d1114';
const CARD = '#161d22';
const LINE = '#232d34';
const TEXT = '#e7edf0';
const MUTE = '#8397a1';
const TEAL = '#5fb7b4';
const BLUE = '#4b86b4';
const GOLD = '#d9b26a';
const RED = '#d46a67';

// ---------- Tayyor zikrlar (har tilda yozilishi) ----------
const DZ = {
  d0: { uz: 'Subhanalloh', ar: 'سبحان الله', ru: 'Субханаллах', en: 'Subhanallah' },
  d1: { uz: 'Alhamdulillah', ar: 'الحمد لله', ru: 'Альхамдулиллах', en: 'Alhamdulillah' },
  d2: { uz: 'Allohu Akbar', ar: 'الله أكبر', ru: 'Аллаху Акбар', en: 'Allahu Akbar' },
  d3: { uz: 'Astag‘firulloh', ar: 'أستغفر الله', ru: 'Астагфируллах', en: 'Astaghfirullah' },
  d4: { uz: 'La ilaha illalloh', ar: 'لا إله إلا الله', ru: 'Ля иляха илляллах', en: 'La ilaha illallah' },
  d5: { uz: 'Subhanallohi va bihamdihi', ar: 'سبحان الله وبحمده', ru: 'Субханаллахи ва бихамдихи', en: 'Subhanallahi wa bihamdihi' },
  d6: { uz: 'Subhanallohil azim', ar: 'سبحان الله العظيم', ru: 'Субханаллахиль азым', en: 'Subhanallahil azim' },
  d7: { uz: 'La havla va la quvvata illa billah', ar: 'لا حول ولا قوة إلا بالله', ru: 'Ля хауля ва ля куввата илля биллях', en: 'La hawla wa la quwwata illa billah' },
  d8: { uz: 'Allohumma solli ala Muhammad', ar: 'اللهم صل على محمد', ru: 'Аллахумма салли аля Мухаммад', en: 'Allahumma salli ala Muhammad' },
};

const zText = (z, lang) => (z.text ? z.text : DZ[z.id] ? DZ[z.id][lang] : '');

// ---------- Tarjimalar ----------
const T = {
  uz: {
    sub: 'Zikr eslatmalari', remind: 'Eslatmalar', nextAt: 'Keyingi eslatma: ', none: 'Eslatma rejalashtirilmagan',
    how: 'Qanday kelsin?', fixed: 'Aniq vaqtlarda', interval: 'Har necha vaqtda', random: 'Tasodifiy',
    m30: 'Har 30 daqiqa', h1: 'Har 1 soat', h2: 'Har 2 soat', addTime: '+ Vaqt qo‘shish',
    timeFmt: 'Vaqt formati: SS:DD (masalan 07:00)', from: 'Dan', to: 'Gacha', perDay: 'Kuniga necha marta',
    quiet: 'Tungi sukunat', voice: 'Ovoz bilan o‘qish', voiceHint: 'Eslatma kelganda matn ovoz chiqarib o‘qiladi',
    repeat: 'Takror o‘qish', test: 'Sinab ko‘rish', noVoice: 'Telefonda bu til uchun ovoz topilmadi',
    ttsSet: 'Ovoz sozlamalari', zikrs: 'Zikrlar ro‘yxati', zikrHint: 'Bosib yoqing yoki o‘chiring. Faqat yoqilganlari keladi.',
    newZikr: 'Yangi zikr matni', add: 'Qo‘shish', del: 'O‘chirish', exact: 'Aniq vaqt ruxsatini yoqish',
    weekHint: 'Eslatmalar keyingi 7 kunga rejalashtiriladi. Ilovani haftada bir marta ochsangiz, rejalar yangilanadi.',
    notif: 'Zikr vaqti', permT: 'Ruxsat kerak', permM: 'Telefon sozlamalarida ilovaga bildirishnoma ruxsatini bering.',
    tabRem: 'Eslatma', tabTasbeh: 'Tasbeh', tapHint: 'Bosing', reset: 'Qayta boshlash',
    goal: 'Kunlik maqsad', today: 'Bugun', goalDone: 'Maqsad bajarildi! Alloh qabul qilsin.',
    noModule: 'Ovoz moduli yuklanmadi (ilovani qayta o‘rnating)', times: 'marta',
  },
  ar: {
    sub: 'تذكيرات الذكر', remind: 'التذكيرات', nextAt: 'التالي: ', none: 'لا يوجد تذكير مجدول',
    how: 'كيف يصل التذكير؟', fixed: 'في أوقات محددة', interval: 'كل فترة', random: 'عشوائي',
    m30: 'كل 30 دقيقة', h1: 'كل ساعة', h2: 'كل ساعتين', addTime: '+ إضافة وقت',
    timeFmt: 'صيغة الوقت: ساعة:دقيقة (مثال 07:00)', from: 'من', to: 'إلى', perDay: 'عدد المرات يوميًا',
    quiet: 'وضع الصمت الليلي', voice: 'القراءة بصوت عالٍ', voiceHint: 'يُقرأ نص التذكير بصوت عالٍ عند وصوله',
    repeat: 'التكرار', test: 'تجربة', noVoice: 'لا يوجد صوت لهذه اللغة في هاتفك',
    ttsSet: 'إعدادات الصوت', zikrs: 'قائمة الأذكار', zikrHint: 'اضغط للتفعيل أو الإيقاف. تصل الأذكار المفعّلة فقط.',
    newZikr: 'نص ذكر جديد', add: 'إضافة', del: 'حذف', exact: 'تفعيل المنبهات الدقيقة',
    weekHint: 'تُجدول التذكيرات للأيام السبعة القادمة. افتح التطبيق مرة في الأسبوع لتحديثها.',
    notif: 'وقت الذكر', permT: 'مطلوب إذن', permM: 'اسمح للتطبيق بالإشعارات من إعدادات الهاتف.',
    tabRem: 'التذكيرات', tabTasbeh: 'المسبحة', tapHint: 'اضغط', reset: 'إعادة',
    goal: 'الهدف اليومي', today: 'اليوم', goalDone: 'تم تحقيق الهدف! تقبّل الله.',
    noModule: 'لم يتم تحميل وحدة الصوت (أعد تثبيت التطبيق)', times: 'مرة',
  },
  ru: {
    sub: 'Напоминания о зикре', remind: 'Напоминания', nextAt: 'Следующее: ', none: 'Напоминания не запланированы',
    how: 'Как присылать?', fixed: 'В точное время', interval: 'Через интервал', random: 'Случайно',
    m30: 'Каждые 30 минут', h1: 'Каждый час', h2: 'Каждые 2 часа', addTime: '+ Добавить время',
    timeFmt: 'Формат времени: ЧЧ:ММ (например 07:00)', from: 'С', to: 'До', perDay: 'Раз в день',
    quiet: 'Ночной режим тишины', voice: 'Озвучивание', voiceHint: 'При напоминании текст будет прочитан вслух',
    repeat: 'Повторов', test: 'Проверить', noVoice: 'На телефоне нет голоса для этого языка',
    ttsSet: 'Настройки голоса', zikrs: 'Список зикров', zikrHint: 'Нажмите, чтобы включить или выключить. Приходят только включённые.',
    newZikr: 'Текст нового зикра', add: 'Добавить', del: 'Удалить', exact: 'Включить точные будильники',
    weekHint: 'Напоминания планируются на 7 дней вперёд. Открывайте приложение раз в неделю, чтобы обновить план.',
    notif: 'Время зикра', permT: 'Нужно разрешение', permM: 'Разрешите приложению уведомления в настройках телефона.',
    tabRem: 'Напоминания', tabTasbeh: 'Тасбих', tapHint: 'Нажимайте', reset: 'Сбросить',
    goal: 'Цель на день', today: 'Сегодня', goalDone: 'Цель выполнена! Да примет Аллах.',
    noModule: 'Голосовой модуль не загружен (переустановите приложение)', times: 'раз',
  },
  en: {
    sub: 'Dhikr reminders', remind: 'Reminders', nextAt: 'Next: ', none: 'No reminder scheduled',
    how: 'How often?', fixed: 'At exact times', interval: 'Every interval', random: 'Random',
    m30: 'Every 30 min', h1: 'Every hour', h2: 'Every 2 hours', addTime: '+ Add time',
    timeFmt: 'Time format: HH:MM (e.g. 07:00)', from: 'From', to: 'To', perDay: 'Times per day',
    quiet: 'Night quiet mode', voice: 'Read aloud', voiceHint: 'The reminder text is read aloud when it arrives',
    repeat: 'Repeat', test: 'Test', noVoice: 'No voice for this language on your phone',
    ttsSet: 'Voice settings', zikrs: 'Dhikr list', zikrHint: 'Tap to turn on or off. Only enabled ones are sent.',
    newZikr: 'New dhikr text', add: 'Add', del: 'Delete', exact: 'Enable exact alarms',
    weekHint: 'Reminders are scheduled for the next 7 days. Open the app once a week to refresh them.',
    notif: 'Dhikr time', permT: 'Permission needed', permM: 'Allow notifications for this app in phone settings.',
    tabRem: 'Reminders', tabTasbeh: 'Tasbih', tapHint: 'Tap', reset: 'Reset',
    goal: 'Daily goal', today: 'Today', goalDone: 'Goal reached! May Allah accept.',
    noModule: 'Voice module not loaded (reinstall the app)', times: 'times',
  },
};

// ---------- Holat ----------
const DEFAULTS = {
  enabled: false,
  mode: 'fixed',
  times: ['07:00', '13:00', '16:30', '21:00'],
  intervalMin: 60,
  rStart: '08:00', rEnd: '22:00', rCount: 8,
  quietOn: true, qStart: '23:00', qEnd: '06:00',
  zikrs: Object.keys(DZ).map((id) => ({ id, on: true })),
  lang: 'uz',
  voiceOn: true,
  repeat: 1,
  goal: 100,
  count: 0,
  daily: { date: '', n: 0 },
  cur: 'd0',
};

function normalize(o) {
  const st = { ...DEFAULTS, ...o };
  const src = Array.isArray(st.zikrs) ? st.zikrs : DEFAULTS.zikrs;
  st.zikrs = src
    .map((z) => (DZ[z.id] ? { id: z.id, on: z.on !== false } : { id: z.id, on: z.on !== false, text: z.text || '' }))
    .filter((z) => DZ[z.id] || z.text);
  if (!LANGS.includes(st.lang)) st.lang = 'uz';
  if (!st.daily || typeof st.daily !== 'object') st.daily = { date: '', n: 0 };
  return st;
}

async function loadState() {
  try {
    const r2 = await AsyncStorage.getItem(KEY2);
    if (r2) return normalize(JSON.parse(r2));
    const r1 = await AsyncStorage.getItem(KEY1);
    if (r1) return normalize(JSON.parse(r1));
  } catch (e) {}
  return normalize({});
}

const pad = (n) => String(n).padStart(2, '0');
const normTime = (s) => { const [h, m] = s.split(':'); return pad(+h) + ':' + pad(+m); };
const toMin = (s) => { const [h, m] = s.split(':'); return +h * 60 + +m; };
const TIME_RE = /^([01]?\d|2[0-3]):[0-5]\d$/;
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

function inQuiet(min, s, e) {
  const a = toMin(s), b = toMin(e);
  if (a === b) return false;
  return a < b ? min >= a && min < b : min >= a || min < b;
}

function buildSchedule(st) {
  const now = new Date();
  const out = [];
  const quiet = (d) => st.quietOn && inQuiet(d.getHours() * 60 + d.getMinutes(), st.qStart, st.qEnd);
  const push = (d) => { if (d > now && !quiet(d)) out.push(d); };

  if (st.mode === 'fixed') {
    for (let day = 0; day < DAYS_AHEAD; day++) {
      st.times.forEach((t) => {
        const [h, m] = t.split(':').map(Number);
        push(new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, h, m));
      });
    }
  } else if (st.mode === 'interval') {
    const step = st.intervalMin * 60000;
    const end = now.getTime() + DAYS_AHEAD * 86400000;
    for (let t = now.getTime() + step; t < end; t += step) push(new Date(t));
  } else {
    const a = toMin(st.rStart), b = toMin(st.rEnd);
    const lo = Math.min(a, b), hi = Math.max(a, b);
    for (let day = 0; day < DAYS_AHEAD; day++) {
      for (let i = 0; i < st.rCount; i++) {
        const m = lo + Math.floor(Math.random() * (hi - lo + 1));
        push(new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, Math.floor(m / 60), m % 60));
      }
    }
  }
  out.sort((x, y) => x - y);
  return out.slice(0, MAX_ITEMS);
}

async function ensurePermission() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('zikr', {
      name: 'Eslatma',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
  return status === 'granted';
}

async function applySchedule(st) {
  if (!Z) return null;
  const pool = st.zikrs.filter((z) => z.on);
  if (!st.enabled || !pool.length) {
    await Z.cancelAll();
    return null;
  }
  const dates = buildSchedule(st);
  const items = [];
  let last = -1;
  dates.forEach((d) => {
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && idx === last) idx = (idx + 1) % pool.length;
    last = idx;
    items.push({
      t: d.getTime(),
      title: T[st.lang].notif,
      body: zText(pool[idx], st.lang),
      lang: st.lang,
      repeat: st.repeat,
      speak: st.voiceOn,
    });
  });
  await Z.scheduleAll(JSON.stringify(items));
  return dates[0] || null;
}

// ---------- Kichik komponentlar ----------
function Sw({ value, onValueChange }) {
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: '#2a343b', true: '#2f6f6d' }}
      thumbColor={value ? TEAL : '#8a9aa3'}
    />
  );
}

function TimeInput({ value, onChange, style }) {
  const [t, setT] = useState(value);
  useEffect(() => setT(value), [value]);
  return (
    <TextInput
      style={[styles.input, style]}
      value={t}
      maxLength={5}
      keyboardType="numbers-and-punctuation"
      placeholderTextColor={MUTE}
      onChangeText={(x) => { setT(x); if (TIME_RE.test(x)) onChange(normTime(x)); }}
      onBlur={() => setT(value)}
    />
  );
}

function NumInput({ value, min, max, onChange, width }) {
  const [t, setT] = useState(String(value));
  useEffect(() => setT(String(value)), [value]);
  return (
    <TextInput
      style={[styles.input, { width: width || 80 }]}
      value={t}
      maxLength={6}
      keyboardType="number-pad"
      onChangeText={(x) => {
        const clean = x.replace(/\D/g, '');
        setT(clean);
        const n = parseInt(clean, 10);
        if (!isNaN(n) && n >= min && n <= max) onChange(n);
      }}
      onBlur={() => setT(String(value))}
    />
  );
}

function Chip({ label, active, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[styles.chip, active && styles.chipOn]}>
      <Text style={[styles.chipTxt, active && styles.chipTxtOn]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ---------- Asosiy ilova ----------
export default function App() {
  const [st, setSt] = useState(normalize({}));
  const [loaded, setLoaded] = useState(false);
  const [next, setNext] = useState(null);
  const [newZikr, setNewZikr] = useState('');
  const [tab, setTab] = useState('rem');
  const [voices, setVoices] = useState(null);
  const run = useRef(0);

  const t = T[st.lang];
  const rtl = st.lang === 'ar';
  const dir = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const align = { textAlign: rtl ? 'right' : 'left' };

  useEffect(() => {
    (async () => {
      const s0 = await loadState();
      setSt(s0);
      setLoaded(true);
      try { await Notifications.cancelAllScheduledNotificationsAsync(); } catch (e) {}
      if (Z && Z.checkLanguages) {
        try { setVoices(await Z.checkLanguages()); } catch (e) {}
      }
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const h = setTimeout(() => { AsyncStorage.setItem(KEY2, JSON.stringify(st)).catch(() => {}); }, 400);
    return () => clearTimeout(h);
  }, [st, loaded]);

  const schedKey = JSON.stringify([
    st.enabled, st.mode, st.times, st.intervalMin, st.rStart, st.rEnd, st.rCount,
    st.quietOn, st.qStart, st.qEnd, st.zikrs, st.lang, st.voiceOn, st.repeat,
  ]);

  useEffect(() => {
    if (!loaded) return;
    const id = ++run.current;
    const timer = setTimeout(async () => {
      try {
        if (st.enabled && !(await ensurePermission())) {
          Alert.alert(t.permT, t.permM);
          setSt((p) => ({ ...p, enabled: false }));
          return;
        }
        const first = await applySchedule(st);
        if (id === run.current) setNext(first);
      } catch (e) {}
    }, 600);
    return () => clearTimeout(timer);
  }, [schedKey, loaded]);

  const set = (patch) => setSt((p) => ({ ...p, ...patch }));

  const addZikr = () => {
    const v = newZikr.trim();
    if (!v) return;
    set({ zikrs: [...st.zikrs, { id: 'u' + Date.now(), on: true, text: v }] });
    setNewZikr('');
  };

  const openExact = () => {
    if (Platform.OS === 'android') {
      Linking.sendIntent('android.settings.REQUEST_SCHEDULE_EXACT_ALARM').catch(() => Linking.openSettings());
    }
  };

  const openTts = () => {
    Linking.sendIntent('com.android.settings.TTS_SETTINGS').catch(() => Linking.openSettings());
  };

  const testVoice = () => {
    if (!Z) { Alert.alert('Eslatma', t.noModule); return; }
    const z = st.zikrs.find((x) => x.on) || st.zikrs[0];
    if (!z) return;
    Z.speakNow(zText(z, st.lang), st.lang, 1).catch(() => {});
  };

  const curZ = st.zikrs.find((z) => z.id === st.cur) || st.zikrs[0];
  const today = todayStr();
  const dailyN = st.daily && st.daily.date === today ? st.daily.n : 0;
  const pct = Math.min(100, Math.round((dailyN * 100) / Math.max(1, st.goal)));

  const tap = () => {
    const nc = st.count + 1;
    Vibration.vibrate(nc % 33 === 0 ? 250 : 12);
    setSt((p) => {
      const d = p.daily && p.daily.date === today ? p.daily.n : 0;
      return { ...p, count: p.count + 1, daily: { date: today, n: d + 1 } };
    });
  };

  const nextTxt = next
    ? t.nextAt + pad(next.getDate()) + '.' + pad(next.getMonth() + 1) + ' ' + pad(next.getHours()) + ':' + pad(next.getMinutes())
    : st.enabled ? t.none : '';

  const voiceMissing = voices && voices[st.lang] === false;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      <View style={[styles.header, dir]}>
        <View style={[styles.brand, dir]}>
          <Image source={require('./icon.png')} style={styles.logo} />
          <View style={{ marginHorizontal: 10 }}>
            <Text style={[styles.title, align]}>Eslatma</Text>
            <Text style={[styles.sub, align]}>{t.sub}</Text>
          </View>
        </View>
        <View style={[styles.langs, dir]}>
          {LANGS.map((l) => (
            <TouchableOpacity key={l} onPress={() => set({ lang: l })} style={[styles.lang, st.lang === l && styles.langOn]}>
              <Text style={[styles.langTxt, st.lang === l && styles.langTxtOn]}>{l.toUpperCase()}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {tab === 'rem' ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={[styles.row, dir]}>
              <Text style={styles.big}>{t.remind}</Text>
              <Sw value={st.enabled} onValueChange={(v) => set({ enabled: v })} />
            </View>
            {!!nextTxt && <Text style={[styles.hint, align]}>{nextTxt}</Text>}
          </View>

          <View style={styles.card}>
            <Text style={[styles.label, align]}>{t.how}</Text>
            <View style={[styles.wrap, dir]}>
              <Chip label={t.fixed} active={st.mode === 'fixed'} onPress={() => set({ mode: 'fixed' })} />
              <Chip label={t.interval} active={st.mode === 'interval'} onPress={() => set({ mode: 'interval' })} />
              <Chip label={t.random} active={st.mode === 'random'} onPress={() => set({ mode: 'random' })} />
            </View>

            {st.mode === 'fixed' && (
              <View style={{ marginTop: 10 }}>
                {st.times.map((tm, i) => (
                  <View key={i} style={[styles.row, dir, { marginBottom: 6 }]}>
                    <TimeInput value={tm} onChange={(v) => set({ times: st.times.map((x, j) => (j === i ? v : x)) })} />
                    <TouchableOpacity onPress={() => set({ times: st.times.filter((_, j) => j !== i) })}>
                      <Text style={styles.del}>{t.del}</Text>
                    </TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity style={styles.btnLight} onPress={() => set({ times: [...st.times, '12:00'] })}>
                  <Text style={styles.btnLightTxt}>{t.addTime}</Text>
                </TouchableOpacity>
                <Text style={[styles.hint, align]}>{t.timeFmt}</Text>
              </View>
            )}

            {st.mode === 'interval' && (
              <View style={[styles.wrap, dir, { marginTop: 10 }]}>
                <Chip label={t.m30} active={st.intervalMin === 30} onPress={() => set({ intervalMin: 30 })} />
                <Chip label={t.h1} active={st.intervalMin === 60} onPress={() => set({ intervalMin: 60 })} />
                <Chip label={t.h2} active={st.intervalMin === 120} onPress={() => set({ intervalMin: 120 })} />
              </View>
            )}

            {st.mode === 'random' && (
              <View style={{ marginTop: 10 }}>
                <View style={[styles.row, dir]}>
                  <Text style={styles.txt}>{t.from}</Text>
                  <TimeInput value={st.rStart} onChange={(v) => set({ rStart: v })} />
                  <Text style={styles.txt}>{t.to}</Text>
                  <TimeInput value={st.rEnd} onChange={(v) => set({ rEnd: v })} />
                </View>
                <View style={[styles.row, dir, { marginTop: 8 }]}>
                  <Text style={styles.txt}>{t.perDay}</Text>
                  <NumInput value={st.rCount} min={1} max={30} width={70} onChange={(n) => set({ rCount: n })} />
                </View>
              </View>
            )}
          </View>

          <View style={styles.card}>
            <View style={[styles.row, dir]}>
              <Text style={styles.big}>{t.quiet}</Text>
              <Sw value={st.quietOn} onValueChange={(v) => set({ quietOn: v })} />
            </View>
            {st.quietOn && (
              <View style={[styles.row, dir, { marginTop: 8 }]}>
                <Text style={styles.txt}>{t.from}</Text>
                <TimeInput value={st.qStart} onChange={(v) => set({ qStart: v })} />
                <Text style={styles.txt}>{t.to}</Text>
                <TimeInput value={st.qEnd} onChange={(v) => set({ qEnd: v })} />
              </View>
            )}
          </View>

          <View style={styles.card}>
            <View style={[styles.row, dir]}>
              <Text style={styles.big}>{t.voice}</Text>
              <Sw value={st.voiceOn} onValueChange={(v) => set({ voiceOn: v })} />
            </View>
            <Text style={[styles.hint, align]}>{t.voiceHint}</Text>
            {st.voiceOn && (
              <View>
                <Text style={[styles.label, align, { marginTop: 10 }]}>{t.repeat}</Text>
                <View style={[styles.wrap, dir]}>
                  {[1, 3, 7, 33].map((n) => (
                    <Chip key={n} label={n + ' ' + t.times} active={st.repeat === n} onPress={() => set({ repeat: n })} />
                  ))}
                </View>
                <TouchableOpacity style={styles.btnLight} onPress={testVoice}>
                  <Text style={styles.btnLightTxt}>{t.test}</Text>
                </TouchableOpacity>
                {voiceMissing && (
                  <View>
                    <Text style={[styles.warn, align]}>{t.noVoice}</Text>
                    <TouchableOpacity style={styles.btnLight} onPress={openTts}>
                      <Text style={styles.btnLightTxt}>{t.ttsSet}</Text>
                    </TouchableOpacity>
                  </View>
                )}
                {!Z && <Text style={[styles.warn, align]}>{t.noModule}</Text>}
              </View>
            )}
          </View>

          <View style={styles.card}>
            <Text style={[styles.label, align]}>{t.zikrs}</Text>
            <Text style={[styles.hint, align]}>{t.zikrHint}</Text>
            {st.zikrs.map((z) => (
              <View key={z.id} style={[styles.row, dir, styles.zRow]}>
                <TouchableOpacity
                  style={{ flex: 1 }}
                  onPress={() => set({ zikrs: st.zikrs.map((x) => (x.id === z.id ? { ...x, on: !x.on } : x)) })}
                >
                  <Text style={[styles.txt, align, !z.on && styles.off]}>{z.on ? '✓  ' : '○  '}{zText(z, st.lang)}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => set({ zikrs: st.zikrs.filter((x) => x.id !== z.id) })}>
                  <Text style={styles.del}>{t.del}</Text>
                </TouchableOpacity>
              </View>
            ))}
            <View style={[styles.row, dir, { marginTop: 10 }]}>
              <TextInput
                style={[styles.input, { flex: 1, marginHorizontal: 6 }, align]}
                placeholder={t.newZikr}
                placeholderTextColor={MUTE}
                value={newZikr}
                onChangeText={setNewZikr}
                onSubmitEditing={addZikr}
              />
              <TouchableOpacity style={styles.btn} onPress={addZikr}>
                <Text style={styles.btnTxt}>{t.add}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {Platform.OS === 'android' && (
            <TouchableOpacity style={styles.btnLight} onPress={openExact}>
              <Text style={styles.btnLightTxt}>{t.exact}</Text>
            </TouchableOpacity>
          )}
          <Text style={[styles.hint, align]}>{t.weekHint}</Text>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.card}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {st.zikrs.map((z) => (
                <Chip key={z.id} label={zText(z, st.lang)} active={curZ && curZ.id === z.id} onPress={() => set({ cur: z.id })} />
              ))}
            </ScrollView>
            <Text style={[styles.curZikr, { textAlign: 'center' }]}>{curZ ? zText(curZ, st.lang) : ''}</Text>
          </View>

          <View style={{ alignItems: 'center', marginVertical: 14 }}>
            <TouchableOpacity activeOpacity={0.8} onPress={tap} style={styles.bigBtn}>
              <Text style={styles.bigCount}>{st.count}</Text>
              <Text style={styles.bigHint}>{t.tapHint}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btnLight, { marginTop: 14, paddingHorizontal: 24 }]} onPress={() => set({ count: 0 })}>
              <Text style={styles.btnLightTxt}>{t.reset}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <View style={[styles.row, dir]}>
              <Text style={styles.big}>{t.goal}</Text>
              <NumInput value={st.goal} min={1} max={100000} width={90} onChange={(n) => set({ goal: n })} />
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: pct + '%' }]} />
            </View>
            <Text style={[styles.hint, align]}>{t.today}: {dailyN} / {st.goal}  ({pct}%)</Text>
            {dailyN >= st.goal && <Text style={[styles.done, align]}>{t.goalDone}</Text>}
          </View>
        </ScrollView>
      )}

      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tabBtn, tab === 'rem' && styles.tabOn]} onPress={() => setTab('rem')}>
          <Text style={[styles.tabTxt, tab === 'rem' && styles.tabTxtOn]}>🔔  {t.tabRem}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabBtn, tab === 'tasbeh' && styles.tabOn]} onPress={() => setTab('tasbeh')}>
          <Text style={[styles.tabTxt, tab === 'tasbeh' && styles.tabTxtOn]}>📿  {t.tabTasbeh}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  header: {
    alignItems: 'center', justifyContent: 'space-between',
    paddingTop: (RNStatusBar.currentHeight || 36) + 10, paddingBottom: 12, paddingHorizontal: 16,
    backgroundColor: '#11181c', borderBottomWidth: 1, borderBottomColor: LINE,
  },
  brand: { alignItems: 'center', flexShrink: 1 },
  logo: { width: 44, height: 44, borderRadius: 11 },
  title: { fontSize: 24, fontWeight: '700', color: TEXT },
  sub: { fontSize: 12, color: MUTE },
  langs: { alignItems: 'center' },
  lang: { paddingHorizontal: 8, paddingVertical: 5, marginHorizontal: 2, borderRadius: 8, borderWidth: 1, borderColor: LINE },
  langOn: { backgroundColor: TEAL, borderColor: TEAL },
  langTxt: { fontSize: 12, fontWeight: '700', color: MUTE },
  langTxtOn: { color: BG },
  scroll: { padding: 14, paddingBottom: 30 },
  card: { backgroundColor: CARD, borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: LINE },
  row: { alignItems: 'center', justifyContent: 'space-between' },
  wrap: { flexWrap: 'wrap', marginTop: 8 },
  big: { fontSize: 17, fontWeight: '700', color: TEXT },
  label: { fontSize: 15, fontWeight: '700', color: TEAL },
  txt: { fontSize: 15, color: TEXT },
  off: { color: '#5d707a' },
  hint: { fontSize: 12, color: MUTE, marginTop: 6 },
  warn: { fontSize: 13, color: GOLD, marginTop: 8 },
  input: {
    borderWidth: 1, borderColor: LINE, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6,
    fontSize: 15, minWidth: 70, textAlign: 'center', backgroundColor: '#0f1519', color: TEXT,
  },
  chip: { borderWidth: 1.5, borderColor: BLUE, borderRadius: 20, paddingHorizontal: 13, paddingVertical: 7, marginHorizontal: 4, marginBottom: 8, backgroundColor: 'transparent' },
  chipOn: { backgroundColor: TEAL, borderColor: TEAL },
  chipTxt: { color: '#8dbbe0', fontSize: 14, fontWeight: '600' },
  chipTxtOn: { color: BG },
  del: { color: RED, fontSize: 13, paddingHorizontal: 10 },
  zRow: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: LINE },
  btn: { backgroundColor: TEAL, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 11 },
  btnTxt: { color: BG, fontWeight: '700' },
  btnLight: { borderWidth: 1.5, borderColor: BLUE, borderRadius: 10, paddingVertical: 11, alignItems: 'center', marginTop: 8, marginBottom: 4 },
  btnLightTxt: { color: '#8dbbe0', fontWeight: '700' },
  curZikr: { fontSize: 22, fontWeight: '700', color: GOLD, marginTop: 10 },
  bigBtn: {
    width: 230, height: 230, borderRadius: 115, borderWidth: 3, borderColor: GOLD,
    backgroundColor: '#12191d', alignItems: 'center', justifyContent: 'center',
  },
  bigCount: { fontSize: 66, fontWeight: '700', color: TEXT },
  bigHint: { fontSize: 13, color: MUTE, marginTop: 2 },
  track: { height: 10, borderRadius: 5, backgroundColor: '#0f1519', marginTop: 12, overflow: 'hidden', borderWidth: 1, borderColor: LINE },
  fill: { height: 10, backgroundColor: TEAL },
  done: { fontSize: 14, color: GOLD, marginTop: 8, fontWeight: '700' },
  tabs: { flexDirection: 'row', backgroundColor: '#11181c', borderTopWidth: 1, borderTopColor: LINE, paddingBottom: 22 },
  tabBtn: { flex: 1, paddingVertical: 14, alignItems: 'center', borderTopWidth: 3, borderTopColor: 'transparent' },
  tabOn: { borderTopColor: TEAL },
  tabTxt: { fontSize: 15, color: MUTE, fontWeight: '600' },
  tabTxtOn: { color: TEAL },
});
