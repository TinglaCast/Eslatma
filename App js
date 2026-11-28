import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, Switch, TouchableOpacity, ScrollView,
  StyleSheet, Alert, Platform, Linking, StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const KEY = 'zikr_eslatma_v1';
const MAX_NOTIFS = 150;
const DAYS_AHEAD = 7;

const DEFAULT_ZIKRS = [
  'Subhanalloh', 'Alhamdulillah', 'Allohu Akbar', 'Astag‘firulloh',
  'La ilaha illalloh', 'Subhanallohi va bihamdihi', 'Subhanallohil azim',
  'La havla va la quvvata illa billah', 'Allohumma solli ala Muhammad',
].map((t, i) => ({ id: 'd' + i, text: t, on: true }));

const DEFAULTS = {
  enabled: false,
  mode: 'fixed', // fixed | interval | random
  times: ['07:00', '13:00', '16:30', '21:00'],
  intervalMin: 60,
  rStart: '08:00', rEnd: '22:00', rCount: 8,
  quietOn: true, qStart: '23:00', qEnd: '06:00',
  zikrs: DEFAULT_ZIKRS,
};

const pad = (n) => String(n).padStart(2, '0');
const normTime = (s) => { const [h, m] = s.split(':'); return pad(+h) + ':' + pad(+m); };
const toMin = (s) => { const [h, m] = s.split(':'); return +h * 60 + +m; };
const TIME_RE = /^([01]?\d|2[0-3]):[0-5]\d$/;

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
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, ...t.split(':').map(Number));
        push(d);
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
  return out.slice(0, MAX_NOTIFS);
}

async function ensurePermission() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('zikr', {
      name: 'Zikr eslatmalari',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
    });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
  return status === 'granted';
}

async function applySchedule(st) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!st.enabled) return null;
  const pool = st.zikrs.filter((z) => z.on);
  if (!pool.length) return null;
  const dates = buildSchedule(st);
  let last = -1;
  for (const date of dates) {
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && idx === last) idx = (idx + 1) % pool.length;
    last = idx;
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Zikr vaqti', body: pool[idx].text, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'zikr' },
    });
  }
  return dates[0] || null;
}

function TimeInput({ value, onChange, style }) {
  const [t, setT] = useState(value);
  useEffect(() => setT(value), [value]);
  return (
    <TextInput
      style={[s.input, style]}
      value={t}
      maxLength={5}
      keyboardType="numbers-and-punctuation"
      onChangeText={(x) => { setT(x); if (TIME_RE.test(x)) onChange(normTime(x)); }}
      onBlur={() => setT(value)}
    />
  );
}

function Chip({ label, active, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[s.chip, active && s.chipOn]}>
      <Text style={[s.chipTxt, active && s.chipTxtOn]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function App() {
  const [st, setSt] = useState(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [next, setNext] = useState(null);
  const [newZikr, setNewZikr] = useState('');
  const run = useRef(0);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) setSt({ ...DEFAULTS, ...JSON.parse(raw) });
      } catch (e) {}
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(KEY, JSON.stringify(st)).catch(() => {});
    const id = ++run.current;
    const timer = setTimeout(async () => {
      try {
        if (st.enabled && !(await ensurePermission())) {
          Alert.alert('Ruxsat kerak', 'Telefon sozlamalarida ilovaga bildirishnoma ruxsatini bering.');
          setSt((p) => ({ ...p, enabled: false }));
          return;
        }
        const first = await applySchedule(st);
        if (id === run.current) setNext(first);
      } catch (e) {}
    }, 600);
    return () => clearTimeout(timer);
  }, [st, loaded]);

  const set = (patch) => setSt((p) => ({ ...p, ...patch }));

  const addZikr = () => {
    const t = newZikr.trim();
    if (!t) return;
    set({ zikrs: [...st.zikrs, { id: 'u' + Date.now(), text: t, on: true }] });
    setNewZikr('');
  };

  const openExact = () => {
    if (Platform.OS === 'android') {
      Linking.sendIntent('android.settings.REQUEST_SCHEDULE_EXACT_ALARM').catch(() => Linking.openSettings());
    }
  };

  const nextTxt = next
    ? `Keyingi eslatma: ${pad(next.getDate())}.${pad(next.getMonth() + 1)} ${pad(next.getHours())}:${pad(next.getMinutes())}`
    : st.enabled ? 'Eslatma rejalashtirilmagan' : '';

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <Text style={s.title}>Zikr Eslatma</Text>

        <View style={s.card}>
          <View style={s.row}>
            <Text style={s.big}>Eslatmalar</Text>
            <Switch value={st.enabled} onValueChange={(v) => set({ enabled: v })} />
          </View>
          {!!nextTxt && <Text style={s.hint}>{nextTxt}</Text>}
        </View>

        <View style={s.card}>
          <Text style={s.label}>Qanday kelsin?</Text>
          <View style={s.wrap}>
            <Chip label="Aniq vaqtlarda" active={st.mode === 'fixed'} onPress={() => set({ mode: 'fixed' })} />
            <Chip label="Har necha vaqtda" active={st.mode === 'interval'} onPress={() => set({ mode: 'interval' })} />
            <Chip label="Tasodifiy" active={st.mode === 'random'} onPress={() => set({ mode: 'random' })} />
          </View>

          {st.mode === 'fixed' && (
            <View style={{ marginTop: 10 }}>
              {st.times.map((t, i) => (
                <View key={i} style={[s.row, { marginBottom: 6 }]}>
                  <TimeInput value={t} onChange={(v) => set({ times: st.times.map((x, j) => (j === i ? v : x)) })} />
                  <TouchableOpacity onPress={() => set({ times: st.times.filter((_, j) => j !== i) })}>
                    <Text style={s.del}>O‘chirish</Text>
                  </TouchableOpacity>
                </View>
              ))}
              <TouchableOpacity style={s.btnLight} onPress={() => set({ times: [...st.times, '12:00'] })}>
                <Text style={s.btnLightTxt}>+ Vaqt qo‘shish</Text>
              </TouchableOpacity>
              <Text style={s.hint}>Vaqt formati: SS:DD (masalan 07:00)</Text>
            </View>
          )}

          {st.mode === 'interval' && (
            <View style={[s.wrap, { marginTop: 10 }]}>
              {[[30, 'Har 30 daqiqa'], [60, 'Har 1 soat'], [120, 'Har 2 soat']].map(([m, l]) => (
                <Chip key={m} label={l} active={st.intervalMin === m} onPress={() => set({ intervalMin: m })} />
              ))}
            </View>
          )}

          {st.mode === 'random' && (
            <View style={{ marginTop: 10 }}>
              <View style={s.row}>
                <Text style={s.txt}>Dan</Text>
                <TimeInput value={st.rStart} onChange={(v) => set({ rStart: v })} />
                <Text style={s.txt}>Gacha</Text>
                <TimeInput value={st.rEnd} onChange={(v) => set({ rEnd: v })} />
              </View>
              <View style={[s.row, { marginTop: 8 }]}>
                <Text style={s.txt}>Kuniga necha marta</Text>
                <TextInput
                  style={[s.input, { width: 70 }]}
                  keyboardType="number-pad"
                  maxLength={2}
                  value={String(st.rCount)}
                  onChangeText={(x) => {
                    const n = parseInt(x.replace(/\D/g, ''), 10);
                    set({ rCount: isNaN(n) ? 1 : Math.min(Math.max(n, 1), 30) });
                  }}
                />
              </View>
            </View>
          )}
        </View>

        <View style={s.card}>
          <View style={s.row}>
            <Text style={s.big}>Tungi sukunat</Text>
            <Switch value={st.quietOn} onValueChange={(v) => set({ quietOn: v })} />
          </View>
          {st.quietOn && (
            <View style={[s.row, { marginTop: 8 }]}>
              <Text style={s.txt}>Dan</Text>
              <TimeInput value={st.qStart} onChange={(v) => set({ qStart: v })} />
              <Text style={s.txt}>Gacha</Text>
              <TimeInput value={st.qEnd} onChange={(v) => set({ qEnd: v })} />
            </View>
          )}
        </View>

        <View style={s.card}>
          <Text style={s.label}>Zikrlar ro‘yxati</Text>
          <Text style={s.hint}>Bosib yoqing yoki o‘chiring. Faqat yoqilganlari keladi.</Text>
          {st.zikrs.map((z) => (
            <View key={z.id} style={[s.row, s.zRow]}>
              <TouchableOpacity style={{ flex: 1 }} onPress={() => set({ zikrs: st.zikrs.map((x) => (x.id === z.id ? { ...x, on: !x.on } : x)) })}>
                <Text style={[s.txt, !z.on && s.off]}>{z.on ? '✓  ' : '○  '}{z.text}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => set({ zikrs: st.zikrs.filter((x) => x.id !== z.id) })}>
                <Text style={s.del}>O‘chirish</Text>
              </TouchableOpacity>
            </View>
          ))}
          <View style={[s.row, { marginTop: 10 }]}>
            <TextInput
              style={[s.input, { flex: 1, textAlign: 'left', marginRight: 8 }]}
              placeholder="Yangi zikr matni"
              value={newZikr}
              onChangeText={setNewZikr}
              onSubmitEditing={addZikr}
            />
            <TouchableOpacity style={s.btn} onPress={addZikr}>
              <Text style={s.btnTxt}>Qo‘shish</Text>
            </TouchableOpacity>
          </View>
        </View>

        {Platform.OS === 'android' && (
          <TouchableOpacity style={s.btnLight} onPress={openExact}>
            <Text style={s.btnLightTxt}>Aniq vaqt ruxsatini yoqish</Text>
          </TouchableOpacity>
        )}
        <Text style={s.hint}>
          Eslatmalar keyingi 7 kunga rejalashtiriladi. Ilovani haftada bir marta ochsangiz, rejalar yangilanib turadi.
        </Text>
      </ScrollView>
    </View>
  );
}

const G = '#1f7a4d';
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f4f6f4', paddingTop: StatusBar.currentHeight || 30 },
  scroll: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: '700', color: G, marginBottom: 12 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  big: { fontSize: 17, fontWeight: '600', color: '#222' },
  label: { fontSize: 15, fontWeight: '600', color: '#222' },
  txt: { fontSize: 15, color: '#222' },
  off: { color: '#999' },
  hint: { fontSize: 12, color: '#777', marginTop: 6 },
  input: { borderWidth: 1, borderColor: '#ccd5cd', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, fontSize: 15, minWidth: 70, textAlign: 'center', backgroundColor: '#fafafa' },
  chip: { borderWidth: 1, borderColor: G, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7, marginRight: 8, marginBottom: 8 },
  chipOn: { backgroundColor: G },
  chipTxt: { color: G, fontSize: 14 },
  chipTxtOn: { color: '#fff' },
  del: { color: '#c0392b', fontSize: 13, paddingLeft: 10 },
  zRow: { paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#ddd' },
  btn: { backgroundColor: G, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 },
  btnTxt: { color: '#fff', fontWeight: '600' },
  btnLight: { borderWidth: 1, borderColor: G, borderRadius: 8, paddingVertical: 10, alignItems: 'center', marginTop: 6, marginBottom: 6 },
  btnLightTxt: { color: G, fontWeight: '600' },
});
