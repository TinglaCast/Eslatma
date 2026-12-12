import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Animated, Modal, ScrollView, Alert, AppState, PermissionsAndroid } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, RadialGradient, Stop, Polygon } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { C, SERIF, Card, Title, Sw, Chip, Btn, Segmented, TimeInput, NumInput, Field, Row, pickDate, pickTime, useKeyboard, QuoteCard } from './ui';
import { DAYS, fmtDate, zikrText, LANGS } from './i18n';
import { Z, todayStr, nextAlarmTime, fmtTime, speechText, readSteps, subscribeSteps, startStepLive, stepLiveOn } from './logic';

/* ---------------- TASBEH ---------------- */
export function TasbehScreen({ st, set, t, align, dir }) {
  const N = 33, SZ = 300, c = 150, R = 118;
  const cycle = st.cycle;
  const rot = useRef(new Animated.Value(-(st.count / cycle) * 360)).current;
  const sc = useRef(new Animated.Value(1)).current;
  const today = todayStr();
  const dn = st.daily.date === today ? st.daily.n : 0;
  const pos = (st.count / cycle) * N;
  const idx = Math.floor(pos);

  function tap() {
    const nd = dn + 1;
    let count = st.count + 1;
    let rounds = st.rounds;
    let done = false;
    if (count >= cycle) { count = 0; rounds += 1; done = true; }
    set({ count, rounds, total: st.total + 1, daily: { date: today, n: nd } });
    Animated.timing(rot, { toValue: -((st.count + 1) / cycle) * 360, duration: 140, useNativeDriver: true }).start(() => {
      if (done) rot.setValue(0);
    });
    if (st.haptics) {
      if (nd === st.goal) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      else if (done) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }
  function reset() {
    set({ count: 0 });
    rot.setValue(0);
  }
  function setCycle(v) {
    set({ cycle: v, count: 0 });
    rot.setValue(0);
  }
  const circ = 2 * Math.PI * 140;
  const spin = rot.interpolate({ inputRange: [-360, 0], outputRange: ['-360deg', '0deg'], extrapolate: 'extend' });
  return (
    <View>
      <View style={{ alignItems: 'center', marginVertical: 6 }}>
        <Pressable
          onPress={tap}
          onPressIn={() => Animated.spring(sc, { toValue: 0.96, useNativeDriver: true, speed: 40 }).start()}
          onPressOut={() => Animated.spring(sc, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 14 }).start()}
        >
          <Animated.View style={{ width: SZ, height: SZ, transform: [{ scale: sc }] }}>
            <Svg width={SZ} height={SZ} viewBox="0 0 300 300" style={{ position: 'absolute' }}>
              <Defs>
                <RadialGradient id="disc" cx="50%" cy="40%" r="60%">
                  <Stop offset="0" stopColor="#2A2412" />
                  <Stop offset="1" stopColor="#0E0D0A" />
                </RadialGradient>
              </Defs>
              <Circle cx={c} cy={c} r={142} fill="none" stroke="#24242C" strokeWidth={5} />
              <Circle cx={c} cy={c} r={142} fill="none" stroke={C.gold} strokeWidth={5} strokeLinecap="round"
                strokeDasharray={circ} strokeDashoffset={circ * (1 - st.count / cycle)} transform="rotate(-90 150 150)" />
              <Circle cx={c} cy={c} r={86} fill="url(#disc)" stroke={C.goldDark} strokeWidth={2} />
            </Svg>
            <Animated.View style={{ position: 'absolute', width: SZ, height: SZ, transform: [{ rotate: spin }] }}>
              <Svg width={SZ} height={SZ} viewBox="0 0 300 300">
                <Defs>
                  <RadialGradient id="bead" cx="35%" cy="30%" r="70%">
                    <Stop offset="0" stopColor="#FFF3C4" />
                    <Stop offset="0.5" stopColor={C.gold} />
                    <Stop offset="1" stopColor="#6B520F" />
                  </RadialGradient>
                  <RadialGradient id="beadOff" cx="35%" cy="30%" r="70%">
                    <Stop offset="0" stopColor="#4A4A55" />
                    <Stop offset="1" stopColor="#1C1C23" />
                  </RadialGradient>
                </Defs>
                {Array.from({ length: N }).map((_, i) => {
                  const a = (i / N) * 2 * Math.PI;
                  const x = c + R * Math.sin(a);
                  const y = c - R * Math.cos(a);
                  const cur = i === idx;
                  return <Circle key={i} cx={x} cy={y} r={cur ? 11 : 8} fill={i < idx || cur ? 'url(#bead)' : 'url(#beadOff)'} stroke={cur ? C.gold2 : 'none'} strokeWidth={cur ? 2 : 0} />;
                })}
              </Svg>
            </Animated.View>
            <View style={{ position: 'absolute', top: 0, left: 139 }}>
              <Svg width={22} height={16} viewBox="0 0 22 16"><Polygon points="11,15 2,1 20,1" fill={C.gold2} /></Svg>
            </View>
            <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }} pointerEvents="none">
              <Text style={{ color: C.gold2, fontFamily: SERIF, fontSize: 64, fontWeight: '700' }}>{st.count}</Text>
              <Text style={{ color: C.sub, fontFamily: SERIF, fontSize: 16 }}>/ {cycle}</Text>
              <Text style={{ color: C.goldDark, fontSize: 12, marginTop: 4 }}>{t('tapHint')}</Text>
            </View>
          </Animated.View>
        </Pressable>
      </View>

      <Card>
        <Row dir={dir}>
          {[['round', st.rounds], ['total', st.total], ['today', dn]].map(([k, v]) => (
            <View key={k} style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ color: C.gold2, fontFamily: SERIF, fontSize: 26, fontWeight: '700' }}>{v}</Text>
              <Text style={{ color: C.sub, fontSize: 12 }}>{t(k)}</Text>
            </View>
          ))}
        </Row>
        {dn >= st.goal ? <Text style={{ color: C.green, fontWeight: '700', textAlign: 'center', marginTop: 12 }}>{t('goalDone')}</Text> : null}
      </Card>

      <Card>
        <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 14, marginBottom: 8, textAlign: align }}>{t('cycle')}</Text>
        <Segmented options={[{ k: 33, label: '33' }, { k: 99, label: '99' }, { k: 100, label: '100' }]} value={cycle} onChange={setCycle} />
        <Row dir={dir} style={{ marginBottom: 14 }}>
          <Text style={{ color: C.text, fontSize: 15 }}>{t('goal')}</Text>
          <NumInput value={st.goal} onChange={(v) => set({ goal: v })} min={10} max={5000} step={10} />
        </Row>
        <Row dir={dir} style={{ marginBottom: 14 }}>
          <Text style={{ color: C.text, fontSize: 15 }}>{t('haptics')}</Text>
          <Sw value={st.haptics} onValueChange={(v) => set({ haptics: v })} />
        </Row>
        <Btn label={t('reset')} kind="ghost" icon="refresh" onPress={reset} />
      </Card>
    </View>
  );
}

/* ---------------- VAQT (uyg'otgich + yozuvlar) ---------------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function TimeScreen({ st, set, t, align, dir }) {
  const [seg, setSeg] = useState('alarms');
  const [ea, setEa] = useState(null);
  const [en, setEn] = useState(null);
  const kb = useKeyboard();
  const insets = useSafeAreaInsets();
  const sheetPad = (kb > 0 ? 0 : insets.bottom) + 24;
  const [tonesOpen, setTonesOpen] = useState(false);
  useEffect(() => {
    try { Z && Z.setAlarmVolumeKeys && Z.setAlarmVolumeKeys(true); } catch (e) {}
    return () => { try { Z && Z.setAlarmVolumeKeys && Z.setAlarmVolumeKeys(false); } catch (e) {} };
  }, []);
  const [tones, setTones] = useState([]);
  const curTone = st.alarmTone && st.alarmTone.uri ? st.alarmTone : { uri: '', title: '' };
  function openTones() {
    setTonesOpen(true);
    if (Z && Z.listRingtones) Z.listRingtones().then((l) => setTones(l || [])).catch(() => {});
  }
  function closeTones() {
    try { Z && Z.stopPreview && Z.stopPreview(); } catch (e) {}
    setTonesOpen(false);
  }
  async function testNoteSound() {
    try {
      const ok = Z && Z.playCue ? await Z.playCue('eslatma_' + st.lang) : false;
      if (!ok) Alert.alert(t('audioMissing'));
    } catch (e) {
      Alert.alert(t('audioMissing'));
    }
  }
  function pickTone(uri, title) {
    set({ alarmTone: { uri, title } });
    try { Z && Z.previewTone && Z.previewTone(uri); } catch (e) {}
  }
  const dn = DAYS[st.lang];

  const daysText = (a) => {
    if (!a.days.length) return t('once');
    if (a.days.length === 7) return t('everyDay');
    if (a.days.length === 5 && [0, 1, 2, 3, 4].every((d) => a.days.includes(d))) return t('workdays');
    return a.days.slice().sort().map((d) => dn[d]).join(' ');
  };
  function toggleAlarm(a, v) {
    const upd = { ...a, on: v, at: v ? nextAlarmTime({ ...a }) : a.at };
    set({ alarms: st.alarms.map((x) => (x.id === a.id ? upd : x)) });
  }
  function saveAlarm() {
    const a = { ...ea, on: true, at: nextAlarmTime(ea) };
    const exists = st.alarms.some((x) => x.id === a.id);
    set({ alarms: exists ? st.alarms.map((x) => (x.id === a.id ? a : x)) : [...st.alarms, a] });
    setEa(null);
  }
  function saveNote() {
    if (!en.title.trim() && !en.text.trim()) { setEn(null); return; }
    const exists = st.notes.some((x) => x.id === en.id);
    set({ notes: exists ? st.notes.map((x) => (x.id === en.id ? en : x)) : [...st.notes, en] });
    setEn(null);
  }
  const alarms = st.alarms.slice().sort((a, b) => a.time.localeCompare(b.time));
  const notes = st.notes.slice().sort((a, b) => (a.remindAt || 9e15) - (b.remindAt || 9e15));
  const fmtAt = (ms) => { const d = new Date(ms); return fmtDate(st.lang, d) + ', ' + fmtTime(d); };

  return (
    <View>
      <Segmented options={[{ k: 'alarms', label: t('alarms') }, { k: 'notes', label: t('notes') }]} value={seg} onChange={setSeg} />

      {seg === 'alarms' ? (
        <View>
          <Card>
            <Row dir={dir}>
              <View style={{ flexShrink: 1, marginRight: 10 }}>
                <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 14, textAlign: align }}>{t('ringtone')}</Text>
                <Text style={{ color: C.text, fontSize: 16, marginTop: 2, textAlign: align }} numberOfLines={1}>{curTone.uri ? curTone.title : t('toneApp')}</Text>
              </View>
              <Btn label={t('toneChange')} kind="ghost" icon="musical-notes" onPress={openTones} />
            </Row>
          </Card>
          {alarms.length === 0 ? <Text style={{ color: C.sub, textAlign: 'center', marginVertical: 30 }}>{t('noAlarms')}</Text> : null}
          {alarms.map((a) => (
            <Card key={a.id}>
              <Pressable onPress={() => setEa({ ...a })}>
                <Row dir={dir}>
                  <View style={{ flexShrink: 1 }}>
                    <Text style={{ color: a.on ? C.gold2 : C.sub, fontFamily: SERIF, fontSize: 44, fontWeight: '700', textAlign: align }}>{a.time}</Text>
                    <Text style={{ color: C.text, fontSize: 15, textAlign: align }}>{a.label || t('alarm')}</Text>
                    <Text style={{ color: C.sub, fontSize: 13, marginTop: 2, textAlign: align }}>{daysText(a)}</Text>
                  </View>
                  <Sw value={a.on} onValueChange={(v) => toggleAlarm(a, v)} />
                </Row>
              </Pressable>
            </Card>
          ))}
          <Btn label={t('newAlarm')} icon="add" onPress={() => setEa({ id: uid(), time: '07:00', label: '', days: [], on: true, at: 0 })} />
        </View>
      ) : (
        <View>
          <Btn label={t('testSound')} kind="ghost" icon="volume-high-outline" onPress={testNoteSound} style={{ marginBottom: 14 }} />
          {notes.length === 0 ? <Text style={{ color: C.sub, textAlign: 'center', marginVertical: 30 }}>{t('noNotes')}</Text> : null}
          {notes.map((n) => {
            const past = n.remindAt && n.remindAt <= Date.now();
            return (
              <Card key={n.id}>
                <Pressable onPress={() => setEn({ ...n })}>
                  <Text style={{ color: C.text, fontFamily: SERIF, fontSize: 18, fontWeight: '700', textAlign: align }}>{n.title || t('note')}</Text>
                  {n.text ? <Text style={{ color: C.sub, fontSize: 14, marginTop: 4, textAlign: align }} numberOfLines={3}>{n.text}</Text> : null}
                  <View style={{ flexDirection: dir, alignItems: 'center', marginTop: 10 }}>
                    <Ionicons name={n.remindAt ? 'notifications' : 'notifications-off-outline'} size={15} color={past ? C.sub : C.gold} />
                    <Text style={{ color: past ? C.sub : C.gold2, fontSize: 13, marginHorizontal: 6 }}>
                      {n.remindAt ? fmtAt(n.remindAt) + (past ? ' · ' + t('passed') : '') : t('noRemind')}
                    </Text>
                  </View>
                </Pressable>
              </Card>
            );
          })}
          <Btn label={t('newNote')} icon="add" onPress={() => setEn({ id: uid(), title: '', text: '', remindAt: 0, created: Date.now() })} />
        </View>
      )}

      {/* Ringtone tanlash */}
      <Modal visible={tonesOpen} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={closeTones}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: C.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: insets.bottom + 24, borderTopWidth: 1, borderColor: C.goldDark }}>
            <Title align={align} icon="musical-notes">{t('ringtone')}</Title>
            <ScrollView style={{ maxHeight: 380 }}>
              <Pressable onPress={() => pickTone('', '')} style={{ flexDirection: dir, alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
                <Text style={{ color: C.gold2, fontFamily: SERIF, fontSize: 17, fontWeight: '700', flexShrink: 1 }}>{t('toneApp')}</Text>
                {!curTone.uri ? <Ionicons name="checkmark-circle" size={22} color={C.gold} /> : null}
              </Pressable>
              <Text style={{ color: C.sub, fontSize: 13, marginTop: 14, marginBottom: 4, textAlign: align }}>{t('toneDevice')}</Text>
              {tones.length === 0 ? <Text style={{ color: C.sub, textAlign: align, paddingVertical: 10 }}>{t('toneNone')}</Text> : null}
              {tones.map((x) => (
                <Pressable key={x.uri} onPress={() => pickTone(x.uri, x.title)} style={{ flexDirection: dir, alignItems: 'center', justifyContent: 'space-between', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line }}>
                  <Text style={{ color: C.text, fontSize: 16, flexShrink: 1 }}>{x.title}</Text>
                  {curTone.uri === x.uri ? <Ionicons name="checkmark-circle" size={22} color={C.gold} /> : null}
                </Pressable>
              ))}
            </ScrollView>
            <Btn label={t('toneClose')} onPress={closeTones} style={{ marginTop: 16 }} />
          </View>
        </View>
      </Modal>

      {/* Uyg'otgich tahrirlash */}
      <Modal visible={!!ea} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={() => setEa(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end', paddingBottom: kb }}>
          {ea ? (
            <View style={{ backgroundColor: C.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: sheetPad, borderTopWidth: 1, borderColor: C.goldDark }}>
              <Title align={align} icon="alarm-outline">{st.alarms.some((x) => x.id === ea.id) ? t('editAlarm') : t('newAlarm')}</Title>
              <View style={{ alignItems: 'center', marginBottom: 14 }}>
                <TimeInput value={ea.time} onChange={(v) => setEa({ ...ea, time: v })} style={{ paddingHorizontal: 26, paddingVertical: 12 }} />
              </View>
              <Field placeholder={t('label')} value={ea.label} onChangeText={(v) => setEa({ ...ea, label: v })} style={{ marginBottom: 14, textAlign: align }} />
              <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 14, marginBottom: 8, textAlign: align }}>{t('days')}: {daysText(ea)}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 }}>
                {dn.map((d, i) => {
                  const a = ea.days.includes(i);
                  return (
                    <Pressable key={i} onPress={() => setEa({ ...ea, days: a ? ea.days.filter((x) => x !== i) : [...ea.days, i] })}
                      style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: a ? C.gold : C.card2, borderWidth: 1, borderColor: a ? C.gold2 : C.line }}>
                      <Text style={{ color: a ? '#1A1405' : C.text, fontSize: 12, fontWeight: '700' }}>{d}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Row dir={dir}>
                {st.alarms.some((x) => x.id === ea.id) ? (
                  <Btn label={t('del')} kind="danger" onPress={() => { set({ alarms: st.alarms.filter((x) => x.id !== ea.id) }); setEa(null); }} />
                ) : <Btn label={t('cancel')} kind="ghost" onPress={() => setEa(null)} />}
                <Btn label={t('save')} onPress={saveAlarm} />
              </Row>
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Yozuv tahrirlash */}
      <Modal visible={!!en} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={() => setEn(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end', paddingBottom: kb }}>
          {en ? (
            <View style={{ backgroundColor: C.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: sheetPad, borderTopWidth: 1, borderColor: C.goldDark }}>
              <Title align={align} icon="document-text-outline">{st.notes.some((x) => x.id === en.id) ? t('editNote') : t('newNote')}</Title>
              <Field placeholder={t('title')} value={en.title} onChangeText={(v) => setEn({ ...en, title: v })} style={{ marginBottom: 10, textAlign: align }} />
              <Field placeholder={t('text')} value={en.text} multiline onChangeText={(v) => setEn({ ...en, text: v })} style={{ marginBottom: 14, minHeight: 90, textAlignVertical: 'top', textAlign: align }} />
              <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 14, marginBottom: 8, textAlign: align }}>{t('remindAt')}</Text>
              <Row dir={dir} style={{ marginBottom: 18 }}>
                <Btn label={en.remindAt ? fmtAt(en.remindAt) : t('pickDT')} kind="ghost" icon="calendar-outline" onPress={() => pickDate(en.remindAt || Date.now() + 3600000, (ms) => setEn((p) => ({ ...p, remindAt: ms })))} style={{ flexShrink: 1 }} />
                {en.remindAt ? <Pressable onPress={() => setEn({ ...en, remindAt: 0 })} hitSlop={10}><Ionicons name="close-circle" size={26} color={C.sub} /></Pressable> : null}
              </Row>
              <Row dir={dir}>
                {st.notes.some((x) => x.id === en.id) ? (
                  <Btn label={t('del')} kind="danger" onPress={() => { set({ notes: st.notes.filter((x) => x.id !== en.id) }); setEn(null); }} />
                ) : <Btn label={t('cancel')} kind="ghost" onPress={() => setEn(null)} />}
                <Btn label={t('save')} onPress={saveNote} />
              </Row>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

/* ---------------- ZIKR eslatma sozlamalari ---------------- */
export function ZikrScreen({ st, set, t, align, dir }) {
  const [exact, setExact] = useState(true);
  const [langs, setLangs] = useState(null);
  const [newZ, setNewZ] = useState('');
  useEffect(() => {
    const chk = () => {
      if (!Z) return;
      Z.canScheduleExact().then(setExact).catch(() => {});
      Z.checkLanguages().then(setLangs).catch(() => {});
    };
    chk();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') chk(); });
    return () => sub.remove();
  }, []);
  const chipWrap = { flexDirection: dir === 'row-reverse' ? 'row-reverse' : 'row', flexWrap: 'wrap' };
  const lab = { color: C.text, fontSize: 15, flexShrink: 1 };
  const sub = { color: C.gold, fontFamily: SERIF, fontSize: 14, marginTop: 14, marginBottom: 8, textAlign: align };

  function addTime() {
    // yangi vaqt: 12:00 dan boshlanadi, keyin tahrirlanadi
    pickTime('12:00', (v) => { if (!st.times.includes(v)) set({ times: [...st.times, v].sort() }); });
  }
  function addZikr() {
    const txt = newZ.trim();
    if (!txt) return;
    set({ zikrs: [...st.zikrs, { id: 'c' + Date.now().toString(36), on: true, text: txt }] });
    setNewZ('');
  }
  function testVoice() {
    if (!Z) return;
    const on = st.zikrs.find((z) => z.on) || st.zikrs[0];
    Z.speakNow(speechText(zikrText(on, st.lang), st.lang), st.lang, st.repeat).then((ok) => {
      if (!ok) Alert.alert(t('ttsMiss'));
    });
  }

  return (
    <View>
      {!exact ? (
        <Card gold>
          <Text style={{ color: C.text, fontSize: 15, marginBottom: 12, textAlign: align }}>{t('exactNeed')}</Text>
          <Btn label={t('openSet')} icon="settings-outline" onPress={() => Z && Z.openExactSettings()} />
        </Card>
      ) : null}

      <Card>
        <Row dir={dir}>
          <Text style={[lab, { fontWeight: '700' }]}>{t('enable')}</Text>
          <Sw value={st.enabled} onValueChange={(v) => set({ enabled: v })} />
        </Row>

        <Text style={sub}>{t('mode')}</Text>
        <Segmented options={[{ k: 'times', label: t('mTimes') }, { k: 'interval', label: t('mInterval') }, { k: 'random', label: t('mRandom') }]} value={st.mode} onChange={(v) => set({ mode: v })} />

        {st.mode === 'times' ? (
          <View>
            <View style={chipWrap}>
              {st.times.map((x) => (
                <Chip key={x} label={x + '  ✕'} active onPress={() => set({ times: st.times.filter((y) => y !== x) })} />
              ))}
            </View>
            <Btn label={t('addTime')} kind="ghost" icon="add" onPress={addTime} />
          </View>
        ) : (
          <View>
            {st.mode === 'interval' ? (
              <Row dir={dir} style={{ marginBottom: 12 }}>
                <Text style={lab}>{t('evLbl')}</Text>
                <NumInput value={st.intervalMin} onChange={(v) => set({ intervalMin: v })} min={5} max={720} step={5} suffix={t('min')} />
              </Row>
            ) : (
              <Row dir={dir} style={{ marginBottom: 12 }}>
                <Text style={lab}>{t('cntLbl')}</Text>
                <NumInput value={st.rCount} onChange={(v) => set({ rCount: v })} min={1} max={30} />
              </Row>
            )}
            <Row dir={dir}>
              <Text style={lab}>{t('from')}</Text>
              <TimeInput value={st.rStart} onChange={(v) => set({ rStart: v })} />
              <Text style={lab}>{t('to')}</Text>
              <TimeInput value={st.rEnd} onChange={(v) => set({ rEnd: v })} />
            </Row>
          </View>
        )}
      </Card>

      <Card>
        <Row dir={dir}>
          <Text style={[lab, { fontWeight: '700' }]}>{t('quiet')}</Text>
          <Sw value={st.quietOn} onValueChange={(v) => set({ quietOn: v })} />
        </Row>
        {st.quietOn ? (
          <Row dir={dir} style={{ marginTop: 12 }}>
            <Text style={lab}>{t('from')}</Text>
            <TimeInput value={st.qStart} onChange={(v) => set({ qStart: v })} />
            <Text style={lab}>{t('to')}</Text>
            <TimeInput value={st.qEnd} onChange={(v) => set({ qEnd: v })} />
          </Row>
        ) : null}
      </Card>

      <Card>
        <Row dir={dir} style={{ marginBottom: 14 }}>
          <Text style={[lab, { fontWeight: '700' }]}>{t('cueVoice')}</Text>
          <Sw value={st.cueOn !== false} onValueChange={(v) => set({ cueOn: v })} />
        </Row>
        <Row dir={dir}>
          <Text style={[lab, { fontWeight: '700' }]}>{t('voice')}</Text>
          <Sw value={st.voiceOn} onValueChange={(v) => set({ voiceOn: v })} />
        </Row>
        {st.voiceOn ? (
          <View>
            <Row dir={dir} style={{ marginTop: 12 }}>
              <Text style={lab}>{t('repeat')}</Text>
              <NumInput value={st.repeat} onChange={(v) => set({ repeat: v })} min={1} max={5} />
            </Row>
            {langs && !langs[st.lang] ? <Text style={{ color: C.danger, fontSize: 13, marginTop: 10, textAlign: align }}>{t('ttsMiss')}</Text> : null}
            <Btn label={t('test')} kind="ghost" icon="volume-high-outline" onPress={testVoice} style={{ marginTop: 12 }} />
          </View>
        ) : null}
      </Card>

      <Card>
        <Title align={align} icon="list-outline">{t('list')}</Title>
        {st.zikrs.map((z, i) => (
          <Row key={z.id} dir={dir} style={{ paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <Text style={{ color: z.on ? C.text : C.sub, fontSize: 14, flex: 1, marginHorizontal: 10, textAlign: align, writingDirection: st.lang === 'ar' ? 'rtl' : 'ltr' }}>{zikrText(z, st.lang)}</Text>
            <View style={{ flexDirection: dir, alignItems: 'center' }}>
              {z.text ? (
                <Pressable onPress={() => set({ zikrs: st.zikrs.filter((x) => x.id !== z.id) })} hitSlop={8} style={{ marginHorizontal: 10 }}>
                  <Ionicons name="trash-outline" size={20} color={C.danger} />
                </Pressable>
              ) : null}
              <Sw value={z.on} onValueChange={(v) => set({ zikrs: st.zikrs.map((x) => (x.id === z.id ? { ...x, on: v } : x)) })} />
            </View>
          </Row>
        ))}
        <Text style={sub}>{t('addZikr')}</Text>
        <Field value={newZ} onChangeText={setNewZ} placeholder={t('addZikr')} multiline style={{ marginBottom: 10, textAlign: align }} />
        <Btn label={t('add')} icon="add" onPress={addZikr} />
      </Card>

      <Card>
        <Row dir={dir}>
          <Text style={lab}>{t('ramAdj')}</Text>
          <NumInput value={st.ramAdj} onChange={(v) => set({ ramAdj: v })} min={-2} max={2} />
        </Row>
      </Card>
    </View>
  );
}

/* ---------------- QADAM ---------------- */
export function StepsScreen({ st, set, t, align, dir }) {
  const [info, setInfo] = useState(null);
  const [perm, setPerm] = useState(true);
  const PERM = 'android.permission.ACTIVITY_RECOGNITION';

  const liveRef = useRef(0);
  const lastLoad = useRef(0);
  const loaded = useRef(false);

  async function load() {
    if (!Z || !Z.getSteps) { setInfo({ ok: false, today: 0, yesterday: -1 }); return; }
    try {
      const has = await PermissionsAndroid.check(PERM);
      setPerm(has);
      if (!has) return;
      if (stepLiveOn() && loaded.current && Date.now() - lastLoad.current < 15000) return;
      lastLoad.current = Date.now();
      const v0 = liveRef.current;
      const r = await readSteps(false);
      if (r) { loaded.current = true; setInfo({ ...r, today: r.today + Math.max(0, liveRef.current - v0) }); }
    } catch (e) {}
  }
  async function ask() {
    try {
      const r = await PermissionsAndroid.request(PERM);
      if (r === 'granted') { await startStepLive(); lastLoad.current = 0; load(); }
      else setPerm(false);
    } catch (e) {}
  }
  useEffect(() => {
    load();
    const i = setInterval(load, 4000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') { lastLoad.current = 0; load(); } });
    const unsub = subscribeSteps((n) => {
      liveRef.current += n;
      setInfo((p) => (p && p.ok ? { ...p, today: p.today + n } : p));
    });
    return () => { clearInterval(i); sub.remove(); unsub(); };
  }, []);

  const goal = st.stepGoal || 8000;
  const today = info && info.ok ? info.today : 0;
  const yest = info && info.ok ? info.yesterday : -1;
  const pct = Math.min(1, today / goal);
  const R = 118;
  const circ = 2 * Math.PI * R;
  const left = Math.max(0, goal - today);
  const km = (today * 0.00075).toFixed(2);

  return (
    <View>
      <QuoteCard text={t('hadith')} src={t('hadithSrc')} />

      {!perm ? (
        <Card gold>
          <Text style={{ color: C.text, fontSize: 15, marginBottom: 12, textAlign: align }}>{t('stepPerm')}</Text>
          <Btn label={t('stepGive')} icon="walk" onPress={ask} />
        </Card>
      ) : info && !info.ok ? (
        <Card><Text style={{ color: C.sub, textAlign: align }}>{t('stepNoSensor')}</Text></Card>
      ) : null}

      <Card gold>
        <View style={{ alignItems: 'center' }}>
          <View style={{ width: 270, height: 270, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={270} height={270} viewBox="0 0 270 270" style={{ position: 'absolute' }}>
              <Defs>
                <RadialGradient id="sdisc" cx="50%" cy="40%" r="60%">
                  <Stop offset="0" stopColor="#2A2412" />
                  <Stop offset="1" stopColor="#0E0D0A" />
                </RadialGradient>
              </Defs>
              <Circle cx={135} cy={135} r={R} fill="url(#sdisc)" stroke="#24242C" strokeWidth={14} />
              <Circle cx={135} cy={135} r={R} fill="none" stroke={pct >= 1 ? C.green : C.gold} strokeWidth={14} strokeLinecap="round"
                strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)} transform="rotate(-90 135 135)" />
            </Svg>
            <Ionicons name="walk" size={30} color={C.gold} />
            <Text style={{ color: C.gold2, fontFamily: SERIF, fontSize: 52, fontWeight: '700' }}>{today}</Text>
            <Text style={{ color: C.sub, fontSize: 14 }}>/ {goal} {t('stepUnit')}</Text>
          </View>
          <Text style={{ color: today >= goal ? C.green : C.text, fontFamily: SERIF, fontSize: 17, marginTop: 4, textAlign: 'center' }}>
            {today >= goal ? t('goalDone') : t('stepsLeft', { n: left })}
          </Text>
          <Text style={{ color: C.sub, fontSize: 13, marginTop: 4 }}>{t('stepKm', { n: km })}</Text>
        </View>
      </Card>

      <Card>
        <Row dir={dir}>
          <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={{ color: C.gold2, fontFamily: SERIF, fontSize: 28, fontWeight: '700' }}>{today}</Text>
            <Text style={{ color: C.sub, fontSize: 12 }}>{t('stepsToday')}</Text>
          </View>
          <View style={{ width: 1, height: 40, backgroundColor: C.line }} />
          <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={{ color: yest >= goal ? C.green : C.gold2, fontFamily: SERIF, fontSize: 28, fontWeight: '700' }}>{yest >= 0 ? yest : '—'}</Text>
            <Text style={{ color: C.sub, fontSize: 12 }}>{t('stepsYest')}</Text>
          </View>
        </Row>
      </Card>

      <Card>
        <Row dir={dir}>
          <Text style={{ color: C.text, fontSize: 15, flexShrink: 1 }}>{t('stepGoal')}</Text>
          <NumInput value={goal} onChange={(v) => set({ stepGoal: v })} min={1000} max={50000} step={500} />
        </Row>
        <Text style={{ color: C.sub, fontSize: 12, marginTop: 12, textAlign: align }}>{t('stepHint')}</Text>
      </Card>
    </View>
  );
}
