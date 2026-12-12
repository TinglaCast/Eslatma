import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Image, Pressable, AppState, ScrollView, Platform, Keyboard, TextInput, findNodeHandle, PermissionsAndroid } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { C, SERIF } from './ui';
import { tr, rtl, LANGS, LNAME } from './i18n';
import { KEY, Z, loadState, applyAll, expireAlarms, detectLocation, startWalkDetector, stopWalkDetector, readSteps, startStepLive, stopStepLive, refreshWidgetsNow } from './logic';
import { HomeScreen, PrayerScreen } from './screens1';
import { TasbehScreen, TimeScreen, ZikrScreen, StepsScreen } from './screens2';
import Splash from './splash';
import { loadHijriCache, syncHijri } from './hijri';
import { AboutButton } from './extras';
import { trackOpen } from './analytics';

const TABS = [
  ['home', 'tHome', 'home'],
  ['prayer', 'tPrayer', 'moon'],
  ['tasbeh', 'tTasbeh', 'ellipse'],
  ['steps', 'tSteps', 'walk'],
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
  const [kb, setKb] = useState(0);
  const [showSplash, setShowSplash] = useState(true);
  const asked = useRef(false);
  const scrollRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', (e) => {
      setKb(e.endCoordinates.height);
      setTimeout(() => {
        try {
          const inp = TextInput.State.currentlyFocusedInput && TextInput.State.currentlyFocusedInput();
          if (inp && contentRef.current && scrollRef.current) {
            inp.measureLayout(findNodeHandle(contentRef.current), (x, y) => {
              scrollRef.current.scrollTo({ y: Math.max(0, y - 160), animated: true });
            }, () => {});
          }
        } catch (er) {}
      }, 150);
    });
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(0));
    return () => { a.remove(); b.remove(); };
  }, []);

  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const s = expireAlarms(await loadState());
      setSt(s);
      try { await Notifications.cancelAllScheduledNotificationsAsync(); } catch (e) {}
      try {
        const l = await Promise.race([detectLocation(s.loc.id !== 'gps'), new Promise((r) => setTimeout(() => r(null), 15000))]);
        if (l && !l.error) setSt((prev) => (prev ? { ...prev, loc: l } : prev));
      } catch (e) {}
      setReady(true);
    })();
  }, []);

  const stRef = useRef(null);
  stRef.current = st;
  const set = useCallback((p) => setSt((prev) => ({ ...prev, ...(typeof p === 'function' ? p(prev) : p) })), []);

  useEffect(() => {
    if (!st) return undefined;
    const id = setTimeout(() => { AsyncStorage.setItem(KEY, JSON.stringify(st)).catch(() => {}); }, 400);
    return () => clearTimeout(id);
  }, [st]);

  const sig = useMemo(() => {
    if (!st) return '';
    return JSON.stringify([st.enabled, st.mode, st.times, st.intervalMin, st.rStart, st.rEnd, st.rCount, st.quietOn, st.qStart, st.qEnd,
      st.zikrs, st.lang, st.voiceOn, st.repeat, st.alarmTone, st.azanOn, st.azanSound, st.fastOn, st.stepGoal, st.ramAdj, st.cueOn, st.prayerOn, st.prayerSel, st.method, st.hanafi, st.loc, st.alarms, st.notes, tick]);
  }, [st, tick]);

  useEffect(() => {
    if (!st || !ready) return undefined;
    const id = setTimeout(async () => {
      const need = st.enabled || st.prayerOn || st.alarms.some((a) => a.on) || st.notes.some((n) => n.remindAt > Date.now());
      if (need && !asked.current) { asked.current = true; await ensurePerm(); }
      applyAll(st);
    }, 700);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, ready]);

  useEffect(() => {
    const PERM = 'android.permission.ACTIVITY_RECOGNITION';
    let timer = null;
    const tickSteps = async (first) => {
      try {
        if (await PermissionsAndroid.check(PERM)) await readSteps(first);
      } catch (e) {}
    };
    const on = async () => {
      startWalkDetector();
      await tickSteps(true);
      await startStepLive();
      if (!timer) timer = setInterval(() => tickSteps(false), 3000);
    };
    const off = async () => {
      if (timer) { clearInterval(timer); timer = null; }
      await tickSteps(false);
      refreshWidgetsNow();
      stopStepLive();
      stopWalkDetector();
    };
    if (AppState.currentState === 'active') on();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') on(); else off(); });
    return () => { sub.remove(); if (timer) clearInterval(timer); stopStepLive(); stopWalkDetector(); };
  }, []);

  // Ovoz tugmalari ilova ichida budilnik ovozini boshqaradi (zikr va azon ham shu ovozda chiqadi)
  useEffect(() => {
    const keys = () => { try { Z && Z.setAlarmVolumeKeys && Z.setAlarmVolumeKeys(true); } catch (e) {} };
    keys();
    const t1 = setTimeout(keys, 1500);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') keys(); });
    return () => { clearTimeout(t1); sub.remove(); };
  }, []);

  // Anonim statistika (faqat ilova ochilganini hisoblaydi)
  useEffect(() => {
    const go = () => { const s = stRef.current; if (s) trackOpen(s.lang, s.statsOn); };
    const t1 = setTimeout(go, 4000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') go(); });
    return () => { clearTimeout(t1); sub.remove(); };
  }, []);

  useEffect(() => {
    loadHijriCache().then(() => syncHijri(false));
    const iv = setInterval(() => { syncHijri(false); }, 30 * 60000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') syncHijri(false); });
    return () => { clearInterval(iv); sub.remove(); };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        setSt((prev) => (prev ? expireAlarms(prev) : prev));
        setTick((x) => x + 1);
        detectLocation(false).then((l) => {
          if (!l || l.error) return;
          setSt((prev) => (prev && (prev.loc.id !== 'gps' || Math.abs(prev.loc.lat - l.lat) > 0.05 || Math.abs(prev.loc.lon - l.lon) > 0.05) ? { ...prev, loc: l } : prev));
        }).catch(() => {});
      }
    });
    return () => sub.remove();
  }, []);

  const lang = st ? st.lang : 'uz';
  const t = useCallback((k, v) => tr(lang, k, v), [lang]);
  if (!st) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  const splashEl = showSplash ? <Splash key="splash" lang={lang} onDone={() => setShowSplash(false)} /> : null;

  const isAr = rtl(lang);
  const align = isAr ? 'right' : 'left';
  const dir = isAr ? 'row-reverse' : 'row';
  const props = { st, set, t, align, dir };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
    <View style={{ flex: 1, backgroundColor: C.bg, paddingBottom: kb }}>
      <StatusBar style="light" />
      <LinearGradient colors={['#1B1608', C.bg]} style={{ paddingTop: insets.top + 8, paddingBottom: 10, paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Image source={require('./icon.png')} style={{ width: 36, height: 36, borderRadius: 10 }} />
            <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 22, fontWeight: '700', marginLeft: 8 }}>{t('app')}</Text>
          </View>
          <View style={{ flexDirection: 'row' }}>
            {LANGS.map((l) => (
              <Pressable key={l} onPress={() => set({ lang: l })}
                style={{ paddingHorizontal: 7, paddingVertical: 6, borderRadius: 10, marginLeft: 4, backgroundColor: l === lang ? C.gold : C.card2, borderWidth: 1, borderColor: l === lang ? C.gold2 : C.line }}>
                <Text style={{ color: l === lang ? '#1A1405' : C.sub, fontWeight: '700', fontSize: 12 }}>{LNAME[l]}</Text>
              </Pressable>
            ))}
            <AboutButton st={st} set={set} t={t} align={align} dir={dir} />
          </View>
        </View>
      </LinearGradient>

      <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <View ref={contentRef} collapsable={false}>
        {tab === 'home' ? <HomeScreen {...props} goTab={setTab} /> : null}
        {tab === 'prayer' ? <PrayerScreen {...props} /> : null}
        {tab === 'tasbeh' ? <TasbehScreen {...props} /> : null}
        {tab === 'steps' ? <StepsScreen {...props} /> : null}
        {tab === 'time' ? <TimeScreen {...props} /> : null}
        {tab === 'zikr' ? <ZikrScreen {...props} /> : null}
        </View>
      </ScrollView>

      {kb > 0 ? null : <View style={{ flexDirection: 'row', backgroundColor: '#101014', borderTopWidth: 1, borderTopColor: '#3A3118', paddingBottom: Math.max(insets.bottom, 6), paddingTop: 6 }}>
        {TABS.map(([k, lk, icon]) => {
          const a = tab === k;
          return (
            <Pressable key={k} onPress={() => setTab(k)} style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
              <View style={{ height: 3, width: 24, borderRadius: 2, backgroundColor: a ? C.gold : 'transparent', marginBottom: 5 }} />
              <Ionicons name={icon} size={22} color={a ? C.gold : C.sub} />
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: a ? C.gold : C.sub, fontSize: 11, marginTop: 2, fontWeight: a ? '700' : '500', paddingHorizontal: 2 }}>{t(lk)}</Text>
            </Pressable>
          );
        })}
      </View>}
    </View>
    {splashEl}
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
