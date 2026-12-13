import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Modal, ScrollView, Linking, AppState, useWindowDimensions } from 'react-native';
import { C, SERIF, Card, Btn, Row, Sw } from './ui';
import { Z } from './logic';

const TG = 'https://t.me/TinglaCastadmin';

// ---------- Fon rejimi (batareya / avtostart) ----------
export function BgCard({ st, set, t, align, force }) {
  const [ok, setOk] = useState(null);
  const [msg, setMsg] = useState('');
  const check = () => {
    try { if (Z && Z.isBatteryUnrestricted) Z.isBatteryUnrestricted().then((v) => setOk(!!v)).catch(() => {}); } catch (e) {}
  };
  useEffect(() => {
    check();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    return () => sub.remove();
  }, []);
  if (!force && st.bgDone) return null;
  return (
    <Card gold>
      <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 17, fontWeight: '700', textAlign: align }}>{t('bgTitle')}</Text>
      <Text style={{ color: C.text, fontSize: 14, lineHeight: 21, marginTop: 8, textAlign: align }}>{t('bgText')}</Text>
      {ok !== null ? <Text style={{ color: ok ? '#5FD08A' : C.gold2, fontSize: 13, marginTop: 8, textAlign: align }}>{ok ? t('bgOk') : t('bgNo')}</Text> : null}
      <Btn label={t('bgBattery')} icon="battery-charging-outline" onPress={() => { try { Z && Z.openBatterySettings && Z.openBatterySettings(); } catch (e) {} }} style={{ marginTop: 12 }} />
      <Btn label={t('bgAuto')} kind="ghost" icon="power-outline" style={{ marginTop: 8 }}
        onPress={async () => {
          try {
            const r = Z && Z.openAutostartSettings ? await Z.openAutostartSettings() : false;
            setMsg(r ? '' : t('bgAutoFallback'));
          } catch (e) {}
        }} />
      {msg ? <Text style={{ color: C.sub, fontSize: 12, marginTop: 8, textAlign: align }}>{msg}</Text> : null}
      {!force ? <Btn label={t('bgDone')} kind="ghost" onPress={() => set({ bgDone: true })} style={{ marginTop: 8 }} /> : null}
    </Card>
  );
}

// ---------- "!" tugmasi va Ilova haqida oynasi ----------
export function AboutButton({ st, set, t, align, dir }) {
  const [open, setOpen] = useState(false);
  const { height: H } = useWindowDimensions();
  return (
    <View>
      <Pressable onPress={() => setOpen(true)} hitSlop={10}
        style={{ width: 22, height: 22, borderRadius: 11, marginLeft: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1.2, borderColor: C.gold }}>
        <Text style={{ color: C.gold, fontWeight: '700', fontSize: 12, lineHeight: 15 }}>!</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', padding: 16 }}>
          <View style={{ height: Math.round(H * 0.84), backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: '#5A4A1E', overflow: 'hidden' }}>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 18, paddingBottom: 28 }}>
              <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 22, fontWeight: '700', textAlign: align }}>{t('aboutTitle')}</Text>
              <Text style={{ color: C.sub, fontSize: 12, marginTop: 2, textAlign: align }}>{t('app')} · v2.1.0</Text>
              <Text style={{ color: C.text, fontSize: 15, lineHeight: 23, marginTop: 14, textAlign: align }}>{t('aboutText')}</Text>
              <Row dir={dir} style={{ marginTop: 16 }}>
                <Text style={{ color: C.text, fontSize: 15, flexShrink: 1 }}>{t('aboutStats')}</Text>
                <Sw value={st.statsOn !== false} onValueChange={(v) => set({ statsOn: v })} />
              </Row>
              <Text style={{ color: C.text, fontSize: 15, marginTop: 18, textAlign: align }}>{t('aboutContact')}</Text>
              <Pressable onPress={() => { try { Linking.openURL(TG); } catch (e) {} }} hitSlop={8}>
                <Text style={{ color: C.gold2, fontSize: 17, fontWeight: '700', marginTop: 4, textAlign: align }}>Telegram: @TinglaCastadmin</Text>
              </Pressable>
              <View style={{ marginTop: 18 }}>
                <BgCard st={st} set={set} t={t} align={align} force />
              </View>
              <Btn label={t('close')} onPress={() => setOpen(false)} style={{ marginTop: 4 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
