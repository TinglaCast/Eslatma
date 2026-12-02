import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Image, Pressable, AppState, ScrollView, Platform } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { C, SERIF } from './ui';
import { tr, rtl, LANGS, LNAME } from './i18n';
import { KEY, loadState, applyAll, expireAlarms } from './logic';
import { HomeScreen, PrayerScreen } from './screens1';
import { TasbehScreen, TimeScreen, ZikrScreen } from './screens2';

const TABS = [
  ['home', 'tHome', 'home'],
  ['prayer', 'tPrayer', 'moon'],
  ['tasbeh', 'tTasbeh', 'ellipse'],
  ['time', 'tTime', 'alarm'],
  ['zikr', 'tZikr', 'notifications'],
];

async function ensurePerm() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: 'Eslatma', importance: Notifications.AndroidImportance.DEFAULT });
    }
    const p = await Notifications.getPermissionsAsync();
    if (!p.granted && p.canAskAgain) await Notifications.requestPermissionsAsync();
  } catch (e) {}
}

function Root() {
  const insets = useSafeAreaInsets();
  const [st, setSt] = useState(null);
  const [tab, setTab] = useState('home');
  const [tick, setTick] = useState(0);
  const asked = useRef(false);

  useEffect(() => {
    (async () => {
      const s = expireAlarms(await loadState());
      setSt(s);
      try { await Notifications.cancelAllScheduledNotificationsAsync(); } catch (e) {}
    })();
  }, []);

  const set = useCallback((p) => setSt((prev) => ({ ...prev, ...(typeof p === 'function' ? p(prev) : p) })), []);

  useEffect(() => {
    if (!st) return undefined;
    const id = setTimeout(() => { AsyncStorage.setItem(KEY, JSON.stringify(st)).catch(() => {}); }, 400);
    return () => clearTimeout(id);
  }, [st]);

  const sig = useMemo(() => {
    if (!st) return '';
    return JSON.stringify([st.enabled, st.mode, st.times, st.intervalMin, st.rStart, st.rEnd, st.rCount, st.quietOn, st.qStart, st.qEnd,
      st.zikrs, st.lang, st.voiceOn, st.repeat, st.prayerOn, st.prayerSel, st.method, st.hanafi, st.loc, st.alarms, st.notes, tick]);
  }, [st, tick]);

  useEffect(() => {
    if (!st) return undefined;
    const id = setTimeout(async () => {
      const need = st.enabled || st.prayerOn || st.alarms.some((a) => a.on) || st.notes.some((n) => n.remindAt > Date.now());
      if (need && !asked.current) { asked.current = true; await ensurePerm(); }
      applyAll(st);
    }, 700);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        setSt((prev) => (prev ? expireAlarms(prev) : prev));
        setTick((x) => x + 1);
      }
    });
    return () => sub.remove();
  }, []);

  const lang = st ? st.lang : 'uz';
  const t = useCallback((k, v) => tr(lang, k, v), [lang]);
  if (!st) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  const isAr = rtl(lang);
  const align = isAr ? 'right' : 'left';
  const dir = isAr ? 'row-reverse' : 'row';
  const props = { st, set, t, align, dir };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="light" />
      <LinearGradient colors={['#1B1608', C.bg]} style={{ paddingTop: insets.top + 8, paddingBottom: 10, paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Image source={require('./icon.png')} style={{ width: 36, height: 36, borderRadius: 10 }} />
            <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 24, fontWeight: '700', marginLeft: 10 }}>{t('app')}</Text>
          </View>
          <View style={{ flexDirection: 'row' }}>
            {LANGS.map((l) => (
              <Pressable key={l} onPress={() => set({ lang: l })}
                style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 10, marginLeft: 5, backgroundColor: l === lang ? C.gold : C.card2, borderWidth: 1, borderColor: l === lang ? C.gold2 : C.line }}>
                <Text style={{ color: l === lang ? '#1A1405' : C.sub, fontWeight: '700', fontSize: 12 }}>{LNAME[l]}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </LinearGradient>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        {tab === 'home' ? <HomeScreen {...props} goTab={setTab} /> : null}
        {tab === 'prayer' ? <PrayerScreen {...props} /> : null}
        {tab === 'tasbeh' ? <TasbehScreen {...props} /> : null}
        {tab === 'time' ? <TimeScreen {...props} /> : null}
        {tab === 'zikr' ? <ZikrScreen {...props} /> : null}
      </ScrollView>

      <View style={{ flexDirection: 'row', backgroundColor: '#101014', borderTopWidth: 1, borderTopColor: '#3A3118', paddingBottom: Math.max(insets.bottom, 6), paddingTop: 6 }}>
        {TABS.map(([k, lk, icon]) => {
          const a = tab === k;
          return (
            <Pressable key={k} onPress={() => setTab(k)} style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
              <View style={{ height: 3, width: 24, borderRadius: 2, backgroundColor: a ? C.gold : 'transparent', marginBottom: 5 }} />
              <Ionicons name={icon} size={22} color={a ? C.gold : C.sub} />
              <Text style={{ color: a ? C.gold : C.sub, fontSize: 11, marginTop: 2, fontWeight: a ? '700' : '500' }}>{t(lk)}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Root />
    </SafeAreaProvider>
  );
}
