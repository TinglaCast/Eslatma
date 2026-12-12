import React, { useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { C, SERIF, Card, Btn, Row } from './ui';
import { DAYS, MONTHS, fmtDate } from './i18n';

export const HIJRI_MONTHS = {
  uz: ['Muharram', 'Safar', 'Rabiul avval', 'Rabiul oxir', 'Jumadul avval', 'Jumadul oxir', 'Rajab', 'Şa’bon', 'Ramazon', 'Şavvol', 'Zulqa’da', 'Zulhijja'],
  ar: ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'],
  ru: ['Мухаррам', 'Сафар', 'Раби аль-авваль', 'Раби ас-сани', 'Джумада аль-уля', 'Джумада ас-сания', 'Раджаб', 'Шаабан', 'Рамадан', 'Шавваль', 'Зуль-када', 'Зуль-хиджа'],
  en: ['Muharram', 'Safar', 'Rabi’ I', 'Rabi’ II', 'Jumada I', 'Jumada II', 'Rajab', 'Sha’ban', 'Ramadan', 'Shawwal', 'Dhu al-Qa’dah', 'Dhu al-Hijjah'],
};

// ---- CORE START ----
const EPOCH = 1948439.5; // 1 Muharram 1 AH (fuqaroviy)
const p2 = (n) => String(n).padStart(2, '0');
const keyOf = (d) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());

function gregJDN(y, m, d) {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}
const hToJD = (y, m, d) => d + Math.ceil(29.5 * (m - 1)) + (y - 1) * 354 + Math.floor((3 + 11 * y) / 30) + EPOCH - 1;

function tabular(date) {
  const jd = gregJDN(date.getFullYear(), date.getMonth() + 1, date.getDate()) - 0.5;
  const year = Math.floor((30 * (jd - EPOCH) + 10646) / 10631);
  const month = Math.min(12, Math.ceil((jd - (29 + hToJD(year, 1, 1))) / 29.5) + 1);
  const day = Math.round(jd - hToJD(year, month, 1) + 1);
  return [year, month, day];
}

function hijriToGreg(y, m, d) {
  const jdn = Math.round(hToJD(y, m, d) + 0.5);
  const u = new Date(Date.UTC(2000, 0, 1) + (jdn - 2451545) * 86400000);
  return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate());
}

const ST = { map: {}, t: 0, tried: 0, loaded: false, running: false, ver: 0, subs: new Set() };

function hijriOf(date, adj) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + (adj || 0));
  const c = ST.map[keyOf(d)];
  if (c) return { y: c[0], m: c[1], d: c[2] };
  const r = tabular(d);
  return { y: r[0], m: r[1], d: r[2] };
}

function monthDays(y, m, adj) {
  const est = hijriToGreg(y, m, 1);
  const out = [];
  for (let k = -5; k <= 35; k++) {
    const dt = new Date(est.getFullYear(), est.getMonth(), est.getDate() + k);
    const h = hijriOf(dt, adj);
    if (h.y === y && h.m === m) out.push({ date: dt, hd: h.d });
  }
  return out;
}
// ---- CORE END ----

const CK = 'hijri_cache_v1';
const bump = () => {
  ST.ver += 1;
  ST.subs.forEach((f) => { try { f(ST.ver); } catch (e) {} });
};

export function useHijriVer() {
  const [v, setV] = useState(ST.ver);
  useEffect(() => {
    ST.subs.add(setV);
    return () => { ST.subs.delete(setV); };
  }, []);
  return v;
}

export async function loadHijriCache() {
  if (ST.loaded) return;
  ST.loaded = true;
  try {
    const r = await AsyncStorage.getItem(CK);
    if (r) {
      const j = JSON.parse(r);
      if (j && j.map) { ST.map = j.map; ST.t = j.t || 0; }
    }
  } catch (e) {}
  bump();
}

async function fetchMonth(month, year) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const to = setTimeout(() => { if (ctrl) ctrl.abort(); }, 12000);
  try {
    const r = await fetch('https://api.aladhan.com/v1/gToHCalendar/' + month + '/' + year + '?calendarMethod=UAQ', ctrl ? { signal: ctrl.signal } : undefined);
    const j = await r.json();
    if (!j || !Array.isArray(j.data) || !j.data.length) throw new Error('bad');
    const out = {};
    j.data.forEach((x) => {
      const g = String((x.gregorian && x.gregorian.date) || '').split('-');
      const h = x.hijri || {};
      const hm = h.month && Number(h.month.number);
      const hd = Number(h.day);
      const hy = Number(h.year);
      if (g.length === 3 && hm >= 1 && hm <= 12 && hd >= 1 && hd <= 30 && hy > 1300) {
        out[g[2] + '-' + g[1] + '-' + g[0]] = [hy, hm, hd];
      }
    });
    if (!Object.keys(out).length) throw new Error('empty');
    return out;
  } finally {
    clearTimeout(to);
  }
}

// Internet bo‘lsa Hijriy sanalarni yangilaydi. force=false bo‘lsa, kamida 6 soat o‘tgan bo‘lishi kerak.
export async function syncHijri(force) {
  if (ST.running) return false;
  const now = Date.now();
  if (!force && (now - ST.t < 6 * 3600000 || now - ST.tried < 120000)) return false;
  ST.running = true;
  ST.tried = now;
  try {
    const base = new Date();
    const add = {};
    for (const off of [-1, 0, 1]) {
      const d = new Date(base.getFullYear(), base.getMonth() + off, 1);
      Object.assign(add, await fetchMonth(d.getMonth() + 1, d.getFullYear()));
    }
    const lo = keyOf(new Date(base.getFullYear(), base.getMonth(), base.getDate() - 50));
    const hi = keyOf(new Date(base.getFullYear(), base.getMonth(), base.getDate() + 80));
    const merged = {};
    Object.keys(ST.map).forEach((k) => { if (k >= lo && k <= hi) merged[k] = ST.map[k]; });
    Object.assign(merged, add);
    ST.map = merged;
    ST.t = Date.now();
    try { await AsyncStorage.setItem(CK, JSON.stringify({ t: ST.t, map: merged })); } catch (e) {}
    bump();
    return true;
  } catch (e) {
    return false;
  } finally {
    ST.running = false;
  }
}

const monthName = (lang, m) => (HIJRI_MONTHS[lang] || HIJRI_MONTHS.en)[m - 1];

// ---- Bosh menyudagi ixcham karta ----
export function HijriCard({ st, t, align, dir, onOpen }) {
  useHijriVer();
  useEffect(() => { loadHijriCache().then(() => syncHijri(false)); }, []);
  const now = new Date();
  const h = hijriOf(now, st.hijriAdj);
  return (
    <Pressable onPress={onOpen}>
      <Card gold>
        <Row dir={dir}>
          <View style={{ flexDirection: dir, alignItems: 'center', flexShrink: 1 }}>
            <View style={{ alignItems: 'center', minWidth: 64 }}>
              <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 40, fontWeight: '700', lineHeight: 46 }}>{h.d}</Text>
              <Text style={{ color: C.sub, fontSize: 11 }}>{fmtDate(st.lang, now).slice(0, -5)}</Text>
            </View>
            <View style={{ marginHorizontal: 12, flexShrink: 1 }}>
              <Text style={{ color: C.text, fontFamily: SERIF, fontSize: 19, fontWeight: '700', textAlign: align }}>{monthName(st.lang, h.m)}</Text>
              <Text style={{ color: C.sub, fontSize: 13, marginTop: 2, textAlign: align }}>{t('hijriY', { y: h.y })}</Text>
            </View>
          </View>
          <Ionicons name="calendar-outline" size={26} color={C.gold} />
        </Row>
      </Card>
    </Pressable>
  );
}

// ---- To‘liq oy kalendari ----
export function HijriCalendar({ st, set, t, align, dir, onClose }) {
  useHijriVer();
  const adj = st.hijriAdj || 0;
  const today = new Date();
  const th = hijriOf(today, adj);
  const [view, setView] = useState({ y: th.y, m: th.m });
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { loadHijriCache().then(() => syncHijri(false)); }, []);

  const days = monthDays(view.y, view.m, adj);
  const first = days.length ? days[0].date : today;
  const last = days.length ? days[days.length - 1].date : today;
  const lead = (first.getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  days.forEach((x) => cells.push(x));
  while (cells.length % 7) cells.push(null);
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  const todayKey = keyOf(today);

  const go = (n) => {
    let m = view.m + n;
    let y = view.y;
    if (m > 12) { m = 1; y += 1; }
    if (m < 1) { m = 12; y -= 1; }
    setView({ y, m });
  };
  const rng = fmtDate(st.lang, first).slice(0, -5) + ' – ' + fmtDate(st.lang, last);
  const dn = DAYS[st.lang] || DAYS.en;

  async function doSync() {
    setBusy(true);
    const ok = await syncHijri(true);
    setBusy(false);
    setMsg(ok ? t('hijriUpd') : t('hijriOff'));
  }

  const stat = ST.t ? t('hijriUpd') + ': ' + p2(new Date(ST.t).getHours()) + ':' + p2(new Date(ST.t).getMinutes()) : t('hijriOff');

  return (
    <View>
      <Row dir="row" style={{ marginBottom: 12 }}>
        <Pressable onPress={onClose} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="arrow-back" size={22} color={C.gold} />
          <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 20, fontWeight: '700', marginLeft: 8 }}>{t('hijriTitle')}</Text>
        </Pressable>
        <Pressable onPress={() => setView({ y: th.y, m: th.m })} hitSlop={10}>
          <Ionicons name="today-outline" size={22} color={C.gold} />
        </Pressable>
      </Row>

      <Card gold>
        <Row dir="row" style={{ marginBottom: 12 }}>
          <Pressable onPress={() => go(-1)} hitSlop={12}><Ionicons name="chevron-back" size={26} color={C.gold} /></Pressable>
          <View style={{ alignItems: 'center', flexShrink: 1 }}>
            <Text style={{ color: C.text, fontFamily: SERIF, fontSize: 22, fontWeight: '700' }}>{monthName(st.lang, view.m)} {view.y}</Text>
            <Text style={{ color: C.sub, fontSize: 12, marginTop: 2, textAlign: 'center' }}>{rng}</Text>
          </View>
          <Pressable onPress={() => go(1)} hitSlop={12}><Ionicons name="chevron-forward" size={26} color={C.gold} /></Pressable>
        </Row>

        <View style={{ flexDirection: 'row', marginBottom: 6 }}>
          {dn.map((x, i) => (
            <Text key={i} style={{ width: '14.2857%', textAlign: 'center', color: i === 4 ? C.gold2 : C.sub, fontSize: 12, fontWeight: '600' }}>{x}</Text>
          ))}
        </View>

        {rows.map((r, ri) => (
          <View key={ri} style={{ flexDirection: 'row' }}>
            {r.map((c, ci) => {
              if (!c) return <View key={ci} style={{ width: '14.2857%', height: 54 }} />;
              const isToday = keyOf(c.date) === todayKey;
              const gd = c.date.getDate();
              const gtxt = gd === 1 ? '1.' + p2(c.date.getMonth() + 1) : String(gd);
              return (
                <View key={ci} style={{ width: '14.2857%', height: 54, padding: 2 }}>
                  <View style={{ flex: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: isToday ? C.gold : 'transparent', borderWidth: isToday ? 0 : 1, borderColor: ci === 4 ? '#3A3118' : 'transparent' }}>
                    <Text style={{ color: isToday ? '#1A1405' : ci === 4 ? C.gold2 : C.text, fontFamily: SERIF, fontSize: 19, fontWeight: '700', lineHeight: 23 }}>{c.hd}</Text>
                    <Text style={{ color: isToday ? '#3A2F0B' : C.sub, fontSize: 9, lineHeight: 11 }}>{gtxt}</Text>
                    {ci === 0 || ci === 3 ? <View style={{ position: 'absolute', top: 5, right: 6, width: 6, height: 6, borderRadius: 3, backgroundColor: isToday ? '#1A1405' : '#5FD08A' }} /> : null}
                  </View>
                </View>
              );
            })}
          </View>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#5FD08A', marginRight: 8 }} />
          <Text style={{ color: C.sub, fontSize: 12 }}>{t('fastLegend')}</Text>
        </View>
      </Card>

      <Card>
        <Row dir={dir}>
          <Text style={{ color: C.text, fontSize: 15, flexShrink: 1 }}>{t('hijriAdj')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Pressable onPress={() => set({ hijriAdj: Math.max(-2, adj - 1) })} hitSlop={8} style={{ padding: 6 }}><Ionicons name="remove-circle-outline" size={28} color={C.gold} /></Pressable>
            <Text style={{ color: C.gold2, fontFamily: SERIF, fontSize: 20, fontWeight: '700', minWidth: 30, textAlign: 'center' }}>{adj > 0 ? '+' + adj : adj}</Text>
            <Pressable onPress={() => set({ hijriAdj: Math.min(2, adj + 1) })} hitSlop={8} style={{ padding: 6 }}><Ionicons name="add-circle-outline" size={28} color={C.gold} /></Pressable>
          </View>
        </Row>
        <Text style={{ color: C.sub, fontSize: 12, marginTop: 10, textAlign: align }}>{msg && !busy ? msg : stat}</Text>
        <Btn label={t('refresh')} kind="ghost" icon="refresh" onPress={doSync} style={{ marginTop: 10 }} />
      </Card>
    </View>
  );
}
