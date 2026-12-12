import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, NativeEventEmitter } from 'react-native';
import { Coordinates, CalculationMethod, PrayerTimes, Madhab, Qibla, HighLatitudeRule } from 'adhan';
import * as Location from 'expo-location';
import { Accelerometer } from 'expo-sensors';
import { DZ_IDS, DZ, zikrText, speechText, tr } from './i18n';

export const Z = NativeModules.ZikrSpeaker || null;
export const KEY = 'eslatma_v3';
export const PRAYERS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

// id, lat, lon, uz, ru, en
const CITY_ROWS = [
  ['tashkent', 41.2995, 69.2401, 'Toshkent', 'Ташкент', 'Tashkent'],
  ['samarkand', 39.6542, 66.9597, 'Samarqand', 'Самарканд', 'Samarkand'],
  ['bukhara', 39.7747, 64.4286, 'Buxoro', 'Бухара', 'Bukhara'],
  ['andijan', 40.7821, 72.3442, 'Andijon', 'Андижан', 'Andijan'],
  ['namangan', 41.0011, 71.6683, 'Namangan', 'Наманган', 'Namangan'],
  ['fergana', 40.3864, 71.7864, 'Farğona', 'Фергана', 'Fergana'],
  ['nukus', 42.4531, 59.6103, 'Nukus', 'Нукус', 'Nukus'],
  ['qarshi', 38.8606, 65.7891, 'Qarşi', 'Карши', 'Karshi'],
  ['termez', 37.2242, 67.2783, 'Termiz', 'Термез', 'Termez'],
  ['urgench', 41.5506, 60.6313, 'Urgenç', 'Ургенч', 'Urgench'],
  ['navoi', 40.0844, 65.3792, 'Navoiy', 'Навои', 'Navoi'],
  ['jizzakh', 40.1158, 67.8422, 'Jizzax', 'Джизак', 'Jizzakh'],
  ['gulistan', 40.4897, 68.7842, 'Guliston', 'Гулистан', 'Gulistan'],
];
export const CITIES = CITY_ROWS.map((r) => ({ id: r[0], lat: r[1], lon: r[2], uz: r[3], ru: r[4], en: r[5] }));
export const cityName = (c, lang) => c[lang] || c.en;

export const p2 = (n) => String(n).padStart(2, '0');
export const todayStr = () => {
  const d = new Date();
  return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
};
export const fmtTime = (d) => p2(d.getHours()) + ':' + p2(d.getMinutes());
export const toMin = (s) => {
  const [h, m] = String(s).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};
export const atTime = (base, hm) => {
  const d = new Date(base);
  d.setHours(Math.floor(toMin(hm) / 60), toMin(hm) % 60, 0, 0);
  return d;
};
const dayStart = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

export const defaultState = () => ({
  enabled: true, mode: 'times', times: ['06:00', '13:00', '21:00'], intervalMin: 60, rStart: '08:00', rEnd: '21:00', rCount: 5,
  quietOn: true, qStart: '23:00', qEnd: '05:00',
  zikrs: DZ_IDS.map((id) => ({ id, on: true })), zikrVer: 3,
  lang: 'uz', voiceOn: false, repeat: 1,
  goal: 100, count: 0, daily: { date: todayStr(), n: 0 },
  prayerOn: false, prayerSel: { fajr: true, sunrise: false, dhuhr: true, asr: true, maghrib: true, isha: true },
  method: 'mwl', hanafi: true, loc: { id: 'default', lat: 41.2995, lon: 69.2401, country: 'Özbekiston', city: 'Toshkent' }, stepGoal: 8000,
  alarms: [], notes: [], azanOn: true, azanSound: 1, hijriAdj: 0, adhkarFs: 26, fastOn: true, statsOn: true, bgDone: false, cueOn: true, alarmTone: { uri: '', title: '' }, ramAdj: 0, cycle: 33, rounds: 0, total: 0, haptics: true,
});

export function migrate(raw) {
  const d = defaultState();
  const s = { ...d, ...(raw || {}) };
  s.prayerSel = { ...d.prayerSel, ...(s.prayerSel || {}) };
  if (!Array.isArray(s.zikrs)) s.zikrs = d.zikrs;
  if (!raw || !raw.zikrVer || raw.zikrVer < 3) {
    const defs = DZ_IDS.map((id) => s.zikrs.find((z) => z.id === id) || { id, on: true });
    const customs = s.zikrs.filter((z) => z.text);
    s.zikrs = [...defs, ...customs];
    s.zikrVer = 3;
  }
  if (!s.alarmTone || typeof s.alarmTone.uri !== 'string') s.alarmTone = d.alarmTone;
  if (!s.loc || typeof s.loc.lat !== 'number') s.loc = d.loc;
  if (!s.daily || typeof s.daily.n !== 'number') s.daily = d.daily;
  return s;
}

export async function loadState() {
  try {
    for (const k of [KEY, 'eslatma_v2', 'eslatma_v1']) {
      const r = await AsyncStorage.getItem(k);
      if (r) return migrate(JSON.parse(r));
    }
  } catch (e) {}
  return migrate(null);
}

export function getPrayerTimes(loc, date, method, hanafi) {
  const M = { mwl: 'MuslimWorldLeague', karachi: 'Karachi', egypt: 'Egyptian', umm: 'UmmAlQura', turkey: 'Turkey' };
  const fn = CalculationMethod[M[method] || 'MuslimWorldLeague'] || CalculationMethod.MuslimWorldLeague;
  const params = fn();
  params.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi;
  const coords = new Coordinates(loc.lat, loc.lon);
  try { if (HighLatitudeRule && HighLatitudeRule.recommended) params.highLatitudeRule = HighLatitudeRule.recommended(coords); } catch (e) {}
  const pt = new PrayerTimes(coords, date, params);
  return { fajr: pt.fajr, sunrise: pt.sunrise, dhuhr: pt.dhuhr, asr: pt.asr, maghrib: pt.maghrib, isha: pt.isha };
}

export function locLabel(loc, lang) {
  const parts = [loc.country, loc.city].filter(Boolean);
  if (parts.length) return parts.join(', ');
  const c = CITIES.find((x) => x.id === loc.id);
  if (c) return cityName(c, lang);
  return loc.lat.toFixed(2) + ', ' + loc.lon.toFixed(2);
}

export async function detectLocation(ask) {
  try {
    let p = await Location.getForegroundPermissionsAsync();
    if (p.status !== 'granted') {
      if (!ask) return null;
      p = await Location.requestForegroundPermissionsAsync();
      if (p.status !== 'granted') return { error: 'perm' };
    }
    let pos = await Location.getLastKnownPositionAsync({ maxAge: 1800000 });
    if (!pos) {
      const on = await Location.hasServicesEnabledAsync();
      if (!on) return { error: 'off' };
      pos = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low, mayShowUserSettingsDialog: false }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10000)),
      ]);
    }
    const lat = pos.coords.latitude;
    const lon = pos.coords.longitude;
    let country = '';
    let city = '';
    try {
      const r = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
      if (r && r[0]) {
        country = r[0].country || '';
        city = r[0].city || r[0].subregion || r[0].region || r[0].district || '';
      }
    } catch (e) {}
    return { id: 'gps', lat, lon, country, city };
  } catch (e) {
    return { error: 'fail' };
  }
}

export const qiblaBearing = (loc) => Qibla(new Coordinates(loc.lat, loc.lon));

export function nextPrayerInfo(st, now = new Date()) {
  for (let d = 0; d < 2; d++) {
    const day = new Date(now);
    day.setDate(day.getDate() + d);
    const pt = getPrayerTimes(st.loc, day, st.method, st.hanafi);
    for (const k of PRAYERS) {
      if (pt[k].getTime() > now.getTime()) return { key: k, time: pt[k] };
    }
  }
  return null;
}

// 1 Ramazon sanalari (taxminiy, ±1 kun: ramAdj bilan to‘g‘rilanadi)
const RAMADAN_STARTS = ['2026-02-19', '2027-02-08', '2028-01-28', '2029-01-16', '2030-01-06', '2030-12-26', '2031-12-15', '2032-12-04', '2033-11-23', '2034-11-12', '2035-11-01'];
export function ramadanInfo(adj = 0, now = new Date()) {
  const today = dayStart(now).getTime();
  for (const s of RAMADAN_STARTS) {
    const [y, m, d] = s.split('-').map(Number);
    const start = new Date(y, m - 1, d + adj, 0, 0, 0, 0);
    const diff = Math.round((today - start.getTime()) / 86400000);
    if (diff <= 29) {
      if (diff >= 0) return { during: true, dayNo: diff + 1, days: 0, start };
      return { during: false, days: -diff, dayNo: 0, start };
    }
  }
  return { during: false, days: 0, dayNo: 0, start: new Date() };
}

export function nextAlarmTime(a, from = Date.now()) {
  const base = new Date(from);
  for (let d = 0; d < 8; d++) {
    const day = new Date(base);
    day.setDate(base.getDate() + d);
    const wd = (day.getDay() + 6) % 7;
    if (a.days.length && !a.days.includes(wd)) continue;
    const tm = atTime(day, a.time).getTime();
    if (tm > from + 1000) return tm;
  }
  return null;
}

export function expireAlarms(st) {
  const now = Date.now();
  let ch = false;
  const alarms = st.alarms.map((a) => {
    if (a.on && !a.days.length && a.at && a.at <= now) {
      ch = true;
      return { ...a, on: false };
    }
    return a;
  });
  return ch ? { ...st, alarms } : st;
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function inQuiet(st, ms) {
  if (!st.quietOn) return false;
  const d = new Date(ms);
  const m = d.getHours() * 60 + d.getMinutes();
  const a = toMin(st.qStart);
  const b = toMin(st.qEnd);
  if (a === b) return false;
  return a < b ? m >= a && m < b : m >= a || m < b;
}

export function buildAllItems(st) {
  const now = Date.now();
  const lang = st.lang;
  const t = (k, v) => tr(lang, k, v);
  const items = [];
  const speakOn = !!st.voiceOn;
  const mk = (tm, kind, title, body, speech) => ({
    t: tm, kind, title, body, speech: speechText(speech || body, lang), lang,
    repeat: st.repeat || 1, speak: speakOn && kind !== 'alarm',
    stopLabel: t('stop'), snoozeLabel: t('snooze5'),
  });

  // Zikr
  const on = st.zikrs.filter((z) => z.on);
  if (st.enabled && on.length) {
    const times = [];
    for (let d = 0; d < 7; d++) {
      const base = dayStart(new Date(now + d * 86400000));
      const b0 = base.getTime();
      if (st.mode === 'times') {
        st.times.forEach((x) => times.push(atTime(base, x).getTime()));
      } else {
        const a = toMin(st.rStart);
        let e = toMin(st.rEnd);
        if (e <= a) e += 1440;
        if (st.mode === 'interval') {
          const step = Math.max(5, st.intervalMin || 60);
          for (let m = a; m <= e; m += step) times.push(b0 + m * 60000);
        } else {
          const cnt = Math.max(1, st.rCount || 1);
          const rnd = rng(Math.floor(b0 / 86400000) * 7919 + cnt);
          const slot = (e - a) / cnt;
          for (let i = 0; i < cnt; i++) times.push(b0 + Math.round(a + slot * i + rnd() * slot) * 60000);
        }
      }
    }
    times.sort((x, y) => x - y);
    let n = 0;
    for (const tm of times) {
      if (tm <= now + 5000 || inQuiet(st, tm)) continue;
      const z = on[Math.floor(tm / 60000) % on.length];
      const txt = zikrText(z, lang);
      const zi = mk(tm, 'zikr', t('zikrTitle'), txt);
      if (st.cueOn !== false) zi.cue = 'zikr_' + lang;
      items.push(zi);
      if (++n >= 600) break;
    }
  }

  // Namoz
  if (st.prayerOn) {
    for (let d = 0; d < 40; d++) {
      const day = new Date(now + d * 86400000);
      const pt = getPrayerTimes(st.loc, day, st.method, st.hanafi);
      PRAYERS.forEach((k) => {
        if (!st.prayerSel[k]) return;
        const tm = pt[k].getTime();
        if (tm > now + 5000) {
          const pi = mk(tm, 'prayer', t('p_' + k), t('prayerBody', { name: t('p_' + k) }));
          if (st.azanOn !== false && k !== 'sunrise') { pi.azan = true; pi.azanSound = 'azan' + (st.azanSound || 1); pi.speak = false; }
          items.push(pi);
        }
      });
    }
  }

  // Sunnat rozasi (dushanba va payshanba) — bir kun oldin, shomdan 30 daqiqa keyin
  if (st.fastOn !== false) {
    for (let d = 0; d < 40; d++) {
      const nx = new Date(now + (d + 1) * 86400000).getDay();
      if (nx !== 1 && nx !== 4) continue;
      let pt = null;
      try { pt = getPrayerTimes(st.loc, new Date(now + d * 86400000), st.method, st.hanafi); } catch (e) {}
      if (!pt) continue;
      const tm = pt.maghrib.getTime() + 30 * 60000;
      if (tm > now + 5000) items.push(mk(tm, 'note', t('fastTitle'), t('fastBody', { day: t(nx === 1 ? 'fastMon' : 'fastThu') })));
    }
  }

  // Yozuvlar
  st.notes.forEach((nt) => {
    if (nt.remindAt && nt.remindAt > now + 2000) {
      const ni = mk(nt.remindAt, 'note', nt.title || t('note'), nt.text || nt.title || t('note'));
      ni.cue = 'eslatma_' + lang;
      items.push(ni);
    }
  });

  // Uyg'otgich
  st.alarms.forEach((a) => {
    if (!a.on) return;
    const title = a.label || t('alarm');
    if (!a.days.length) {
      if (a.at && a.at > now + 1000) { const ai = mk(a.at, 'alarm', title, a.time); ai.tone = (st.alarmTone && st.alarmTone.uri) || ''; items.push(ai); }
    } else {
      for (let d = 0; d < 40; d++) {
        const day = new Date(now + d * 86400000);
        const wd = (day.getDay() + 6) % 7;
        if (!a.days.includes(wd)) continue;
        const tm = atTime(day, a.time).getTime();
        if (tm > now + 1000) { const ai = mk(tm, 'alarm', title, a.time); ai.tone = (st.alarmTone && st.alarmTone.uri) || ''; items.push(ai); }
      }
    }
  });

  items.sort((x, y) => x.t - y.t);
  return items.slice(0, 1600);
}

export async function applyAll(st) {
  if (!Z) return;
  try {
    await Z.scheduleAll(JSON.stringify(buildAllItems(st)));
  } catch (e) {}
  pushWidgets(st);
}

// ---- Bosh ekran vidjetlari uchun ma'lumot ----
export function buildWidgetData(st) {
  const lang = st.lang;
  const t = (k, v) => tr(lang, k, v);
  const now = Date.now();
  const prayers = [];
  for (let d = 0; d < 14; d++) {
    let pt = null;
    try { pt = getPrayerTimes(st.loc, new Date(now + d * 86400000), st.method, st.hanafi); } catch (e) {}
    if (!pt) continue;
    PRAYERS.forEach((k) => prayers.push({ k, n: t('p_' + k), t: pt[k].getTime() }));
  }
  const ri = ramadanInfo(st.ramAdj);
  const items = [];
  st.alarms.filter((a) => a.on).forEach((a) => {
    if (!a.days.length) {
      if (a.at && a.at > now) items.push({ k: 'a', t: a.at, title: a.label || t('alarm') });
      return;
    }
    let from = now;
    for (let i = 0; i < 3; i++) {
      const at = nextAlarmTime(a, from);
      if (!at) break;
      items.push({ k: 'a', t: at, title: a.label || t('alarm') });
      from = at + 1000;
    }
  });
  st.notes.forEach((n) => {
    if (n.remindAt && n.remindAt > now) items.push({ k: 'n', t: n.remindAt, title: n.title || n.text || t('note') });
  });
  items.sort((x, y) => x.t - y.t);
  return {
    v: 1,
    prayers,
    ram: { start: ri.start.getTime(), has: ri.during || ri.days > 0, leftT: t('ramLeft'), unit: t('ramDays'), dayT: t('ramDay', { n: '{n}' }) },
    steps: { goal: st.stepGoal || 8000, title: t('tSteps'), today: t('stepsToday'), yest: t('stepsYest') },
    notes: { title: t('upcoming'), empty: t('noUpcoming'), items: items.slice(0, 5) },
    nextLabel: t('nextPrayer'),
    open: t('app'),
  };
}

export async function pushWidgets(st) {
  if (!Z || !Z.updateWidgets) return;
  try { await Z.updateWidgets(JSON.stringify(buildWidgetData(st))); } catch (e) {}
}

export function refreshWidgetsNow() {
  try { if (Z && Z.refreshWidgets) Z.refreshWidgets(); } catch (e) {}
}

// ---- Yurishni aniqlash (qadam faqat yurganda sanalishi uchun) ----
const W = { sub: null, buf: [], base: 1, lastEval: 0, lastWalk: 0 };

function evalWalk(t) {
  const b = W.buf;
  if (b.length < 20) return;
  const peaks = [];
  for (let i = 1; i < b.length - 1; i++) {
    const v = b[i][1];
    if (v > 0.12 && v >= b[i - 1][1] && v > b[i + 1][1]) {
      if (!peaks.length || b[i][0] - peaks[peaks.length - 1] > 330) peaks.push(b[i][0]);
    }
  }
  if (peaks.length < 3) return;
  const iv = [];
  for (let i = 1; i < peaks.length; i++) iv.push(peaks[i] - peaks[i - 1]);
  const mn = Math.min(...iv);
  const mx = Math.max(...iv);
  if (mn >= 330 && mx <= 1100 && mx - mn < 400) {
    const was = t - W.lastWalk < 4000;
    W.lastWalk = t;
    if (!was && W.onWalkStart) W.onWalkStart();
  }
}

export function startWalkDetector() {
  if (W.sub) return;
  try {
    Accelerometer.setUpdateInterval(40);
    W.sub = Accelerometer.addListener((d) => {
      const t = Date.now();
      const m = Math.sqrt(d.x * d.x + d.y * d.y + d.z * d.z);
      W.base = W.base * 0.92 + m * 0.08;
      W.buf.push([t, m - W.base]);
      while (W.buf.length && t - W.buf[0][0] > 2600) W.buf.shift();
      if (t - W.lastEval > 250) { W.lastEval = t; evalWalk(t); }
    });
  } catch (e) {}
}

export function stopWalkDetector() {
  if (W.sub) { W.sub.remove(); W.sub = null; }
  W.buf = [];
}

export const isWalking = () => Date.now() - W.lastWalk < 4000;

// ---- Har qadamda darrov hisoblash (qadam sensori + yurish tekshiruvi) ----
const S2 = { sub: null, pend: [], on: false, listeners: new Set() };

export const stepLiveOn = () => S2.on;
export function subscribeSteps(fn) {
  S2.listeners.add(fn);
  return () => S2.listeners.delete(fn);
}

function acceptSteps(n) {
  if (n <= 0) return;
  try { Z.addSteps(n); } catch (e) {}
  S2.listeners.forEach((f) => { try { f(n); } catch (e) {} });
}

function flushPend() {
  const now = Date.now();
  const k = S2.pend.filter((x) => now - x < 4500).length;
  S2.pend = [];
  acceptSteps(k);
}

export async function startStepLive() {
  if (S2.sub) return true;
  if (!Z || !Z.startStepDetector || !Z.addSteps) return false;
  try {
    const ok = await Z.startStepDetector();
    if (!ok) return false;
    const em = new NativeEventEmitter(Z);
    W.onWalkStart = () => { if (S2.pend.length) flushPend(); };
    S2.sub = em.addListener('zikrStep', () => {
      const now = Date.now();
      if (isWalking()) {
        if (S2.pend.length) flushPend();
        acceptSteps(1);
      } else {
        S2.pend.push(now);
        S2.pend = S2.pend.filter((x) => now - x < 4500);
      }
    });
    S2.on = true;
    return true;
  } catch (e) {
    return false;
  }
}

export function stopStepLive() {
  if (S2.sub) { S2.sub.remove(); S2.sub = null; }
  S2.on = false;
  S2.pend = [];
  W.onWalkStart = null;
  try { if (Z && Z.stopStepDetector) Z.stopStepDetector(); } catch (e) {}
}

// first=true: telefon cho‘ntakda/orqa fonda yurgan qadamlar to‘liq qabul qilinadi
export async function readSteps(first) {
  if (!Z || !Z.getSteps) return null;
  try {
    const guard = S2.on ? true : (first ? false : !isWalking());
    return await Z.getSteps(guard);
  } catch (e) {
    return null;
  }
}

export { zikrText, speechText, DZ };
