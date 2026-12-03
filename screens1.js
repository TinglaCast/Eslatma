import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Line, Polygon, Text as SvgText, G } from 'react-native-svg';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { Accelerometer, Magnetometer } from 'expo-sensors';
import { Ionicons } from '@expo/vector-icons';
import { C, SERIF, Card, Title, Sw, Chip, Btn, Row, QuoteCard } from './ui';
import { fmtDate } from './i18n';
import {
  PRAYERS, getPrayerTimes, fmtTime, nextPrayerInfo, ramadanInfo, qiblaBearing, nextAlarmTime, todayStr, locLabel, detectLocation,
} from './logic';

function useTick(ms = 30000) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setN((x) => x + 1), ms);
    return () => clearInterval(i);
  }, [ms]);
  return n;
}

function remainText(t, ms) {
  const mins = Math.max(0, Math.ceil(ms / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? t('inHM', { h, m }) : t('inM', { m });
}

export function RamadanCard({ st, t, align, dir }) {
  useTick(60000);
  const info = ramadanInfo(st.ramAdj);
  let pt = null;
  try { pt = getPrayerTimes(st.loc, new Date(), st.method, st.hanafi); } catch (e) {}
  return (
    <LinearGradient colors={[C.gold2, C.goldDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 24, padding: 1.5, marginBottom: 14 }}>
      <LinearGradient colors={['#2B2209', '#120F06']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 23, padding: 18, overflow: 'hidden' }}>
        <Ionicons name="moon" size={120} color="rgba(212,175,55,0.10)" style={{ position: 'absolute', right: -10, top: -10 }} />
        <Ionicons name="star" size={18} color="rgba(243,215,122,0.5)" style={{ position: 'absolute', right: 110, top: 24 }} />
        {info.during ? (
          <View>
            <Text style={{ color: C.gold2, fontFamily: SERIF, fontSize: 15, textAlign: align }}>{t('ramBless')}</Text>
            <Text style={{ color: C.text, fontFamily: SERIF, fontSize: 30, fontWeight: '700', marginTop: 6, textAlign: align }}>{t('ramDay', { n: info.dayNo })}</Text>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', marginTop: 14 }}>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: C.gold, width: Math.min(100, (info.dayNo / 30) * 100) + '%' }} />
            </View>
            {pt ? (
              <Row dir={dir} style={{ marginTop: 14 }}>
                <Text style={{ color: C.sub, fontSize: 14 }}>{t('suhoor')}: <Text style={{ color: C.gold2, fontWeight: '700' }}>{fmtTime(pt.fajr)}</Text></Text>
                <Text style={{ color: C.sub, fontSize: 14 }}>{t('iftar')}: <Text style={{ color: C.gold2, fontWeight: '700' }}>{fmtTime(pt.maghrib)}</Text></Text>
              </Row>
            ) : null}
          </View>
        ) : (
          <View>
            <Text style={{ color: C.gold2, fontFamily: SERIF, fontSize: 15, textAlign: align }}>{t('ramLeft')}</Text>
            <View style={{ flexDirection: dir, alignItems: 'flex-end', marginTop: 4 }}>
              <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 68, fontWeight: '700', lineHeight: 78 }}>{info.days}</Text>
              <Text style={{ color: C.text, fontFamily: SERIF, fontSize: 22, marginHorizontal: 10, marginBottom: 12 }}>{t('ramDays')}</Text>
            </View>
            <Text style={{ color: C.sub, fontSize: 13, textAlign: align }}>{t('ramStart', { d: fmtDate(st.lang, info.start) })}</Text>
          </View>
        )}
      </LinearGradient>
    </LinearGradient>
  );
}

export function HomeScreen({ st, set, t, align, dir, goTab }) {
  useTick(30000);
  const np = nextPrayerInfo(st);
  const today = todayStr();
  const n = st.daily.date === today ? st.daily.n : 0;
  const pct = Math.min(100, Math.round((n / Math.max(1, st.goal)) * 100));
  const now = Date.now();
  const alarmTimes = st.alarms.filter((a) => a.on).map((a) => ({ a, at: a.days.length ? nextAlarmTime(a) : a.at })).filter((x) => x.at && x.at > now).sort((x, y) => x.at - y.at);
  const noteTimes = st.notes.filter((x) => x.remindAt && x.remindAt > now).sort((x, y) => x.remindAt - y.remindAt);
  const fmtAt = (ms) => { const d = new Date(ms); return fmtDate(st.lang, d).slice(0, -5) + ', ' + fmtTime(d); };
  return (
    <View>
      <RamadanCard st={st} t={t} align={align} dir={dir} />
      <QuoteCard text={t('account')} />

      {np ? (
        <Card>
          <Title align={align} icon="moon-outline">{t('nextPrayer')}</Title>
          <Row dir={dir}>
            <View>
              <Text style={{ color: C.text, fontFamily: SERIF, fontSize: 26, fontWeight: '700', textAlign: align }}>{t('p_' + np.key)}</Text>
              <Text style={{ color: C.sub, fontSize: 14, marginTop: 2, textAlign: align }}>{remainText(t, np.time.getTime() - Date.now())}</Text>
            </View>
            <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 38, fontWeight: '700' }}>{fmtTime(np.time)}</Text>
          </Row>
        </Card>
      ) : null}

      <Card>
        <Title align={align} icon="radio-button-on">{t('goalToday')}</Title>
        <Row dir={dir}>
          <Text style={{ color: C.text, fontFamily: SERIF, fontSize: 28, fontWeight: '700' }}>{n} <Text style={{ color: C.sub, fontSize: 18 }}>/ {st.goal}</Text></Text>
          <Btn label={t('goTasbeh')} kind="ghost" onPress={() => goTab('tasbeh')} />
        </Row>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: C.card2, marginTop: 12 }}>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: pct >= 100 ? C.green : C.gold, width: pct + '%' }} />
        </View>
      </Card>

      <Card>
        <Title align={align} icon="notifications-outline">{t('upcoming')}</Title>
        {alarmTimes.length === 0 && noteTimes.length === 0 ? (
          <Text style={{ color: C.sub, textAlign: align }}>{t('noUpcoming')}</Text>
        ) : (
          <Pressable onPress={() => goTab('time')}>
            {alarmTimes.slice(0, 2).map((x) => (
              <Row key={x.a.id} dir={dir} style={{ marginBottom: 8 }}>
                <Text style={{ color: C.text, fontSize: 16 }}><Ionicons name="alarm-outline" size={16} color={C.gold} /> {x.a.label || t('alarm')}</Text>
                <Text style={{ color: C.gold2, fontFamily: SERIF, fontSize: 16 }}>{fmtAt(x.at)}</Text>
              </Row>
            ))}
            {noteTimes.slice(0, 2).map((x) => (
              <Row key={x.id} dir={dir} style={{ marginBottom: 8 }}>
                <Text style={{ color: C.text, fontSize: 16, flexShrink: 1 }} numberOfLines={1}><Ionicons name="document-text-outline" size={16} color={C.gold} /> {x.title || t('note')}</Text>
                <Text style={{ color: C.gold2, fontFamily: SERIF, fontSize: 16 }}>{fmtAt(x.remindAt)}</Text>
              </Row>
            ))}
          </Pressable>
        )}
      </Card>

      <Card>
        <Row dir={dir}>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '600', flexShrink: 1 }}>{t('zikrReminders')}</Text>
          <Sw value={st.enabled} onValueChange={(v) => set({ enabled: v })} />
        </Row>
      </Card>
    </View>
  );
}

function Compass({ loc, t, align }) {
  const q = qiblaBearing(loc);
  const [h, setH] = useState(0);
  const [weak, setWeak] = useState(false);
  const [ok, setOk] = useState(true);
  const acc = useRef(null);
  const mag = useRef(null);
  const hr = useRef(null);
  const decl = useRef(0);
  const was = useRef(false);

  useEffect(() => {
    let alive = true;
    let sa = null;
    let sm = null;
    (async () => {
      try {
        await Location.requestForegroundPermissionsAsync();
        const hd = await Location.getHeadingAsync();
        if (alive && hd.trueHeading >= 0 && hd.magHeading >= 0) decl.current = ((hd.trueHeading - hd.magHeading + 540) % 360) - 180;
      } catch (e) {}
    })();
    try {
      Magnetometer.isAvailableAsync().then((a) => { if (!a && alive) setOk(false); }).catch(() => {});
      Accelerometer.setUpdateInterval(40);
      Magnetometer.setUpdateInterval(40);
      sa = Accelerometer.addListener((d) => {
        const v = [d.x, d.y, d.z];
        acc.current = acc.current ? acc.current.map((p, i) => p + 0.12 * (v[i] - p)) : v;
      });
      sm = Magnetometer.addListener((d) => {
        const v = [d.x, d.y, d.z];
        mag.current = mag.current ? mag.current.map((p, i) => p + 0.15 * (v[i] - p)) : v;
        const a = acc.current;
        const e = mag.current;
        if (!a) return;
        const al = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
        if (al < 0.1) return;
        const ax = a[0] / al, ay = a[1] / al, az = a[2] / al;
        let hx = e[1] * az - e[2] * ay;
        let hy = e[2] * ax - e[0] * az;
        let hz = e[0] * ay - e[1] * ax;
        const nh = Math.sqrt(hx * hx + hy * hy + hz * hz);
        if (nh < 1) return;
        hx /= nh; hy /= nh; hz /= nh;
        const my = az * hx - ax * hz;
        const deg = ((Math.atan2(hy, my) * 180) / Math.PI + decl.current + 360) % 360;
        if (hr.current === null) hr.current = deg;
        else {
          const dd = ((deg - hr.current + 540) % 360) - 180;
          hr.current = (hr.current + dd * 0.2 + 360) % 360;
        }
        setH(hr.current);
        const mf = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]);
        setWeak(mf < 20 || mf > 70);
      });
    } catch (e) {
      setOk(false);
    }
    return () => {
      alive = false;
      if (sa) sa.remove();
      if (sm) sm.remove();
    };
  }, []);

  const diff = Math.abs(((q - h + 540) % 360) - 180);
  const aligned = diff < 4;
  useEffect(() => {
    if (aligned && !was.current) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    was.current = aligned;
  }, [aligned]);
  const S = 280, c = 140, R = 112;
  const pos = (deg, r) => [c + r * Math.sin((deg * Math.PI) / 180), c - r * Math.cos((deg * Math.PI) / 180)];
  const [qx, qy] = pos(q, R);
  const col = aligned ? C.green : C.gold;
  if (!ok) return <Text style={{ color: C.danger, textAlign: align }}>{t('qiblaFail')}</Text>;
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: S, height: S, alignItems: 'center' }}>
        <View style={{ width: S, height: S, transform: [{ rotate: -h + 'deg' }] }}>
          <Svg width={S} height={S} viewBox={'0 0 ' + S + ' ' + S}>
            <Circle cx={c} cy={c} r={132} fill="#101015" stroke={C.goldDark} strokeWidth={2} />
            <Circle cx={c} cy={c} r={92} fill="none" stroke="#2A2A33" strokeWidth={1} />
            {Array.from({ length: 24 }).map((_, i) => {
              const [x1, y1] = pos(i * 15, 124);
              const [x2, y2] = pos(i * 15, i % 6 === 0 ? 112 : 118);
              return <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i % 6 === 0 ? C.gold : C.sub} strokeWidth={i % 6 === 0 ? 2 : 1} />;
            })}
            {[['N', 0], ['E', 90], ['S', 180], ['W', 270]].map(([l, d]) => {
              const [x, y] = pos(d, 98);
              return <SvgText key={l} x={x} y={y + 6} fill={l === 'N' ? C.danger : C.text} fontSize={18} fontWeight="bold" textAnchor="middle">{l}</SvgText>;
            })}
            <Line x1={c} y1={c} x2={qx} y2={qy} stroke={col} strokeWidth={2} strokeDasharray="4 4" />
            <Circle cx={qx} cy={qy} r={13} fill={col} />
            <Polygon points={(qx - 6) + ',' + (qy + 5) + ' ' + (qx + 6) + ',' + (qy + 5) + ' ' + qx + ',' + (qy - 7)} fill="#1A1405" />
            <Circle cx={c} cy={c} r={5} fill={C.gold} />
          </Svg>
        </View>
        <View style={{ position: 'absolute', top: -4 }}>
          <Svg width={22} height={22} viewBox="0 0 22 22"><Polygon points="11,20 3,2 19,2" fill={col} /></Svg>
        </View>
      </View>
      <Text style={{ color: aligned ? C.green : C.text, fontFamily: SERIF, fontSize: 20, fontWeight: '700', marginTop: 8 }}>
        {aligned ? t('qiblaOk') : t('qiblaAngle', { n: Math.round(q) })}
      </Text>
      {weak ? <Text style={{ color: C.sub, fontSize: 13, marginTop: 6, textAlign: 'center' }}>{t('calib')}</Text> : null}
    </View>
  );
}

export function PrayerScreen({ st, set, t, align, dir }) {
  useTick(30000);
  const [qOn, setQOn] = useState(false);
  let pt = null;
  try { pt = getPrayerTimes(st.loc, new Date(), st.method, st.hanafi); } catch (e) {}
  const np = nextPrayerInfo(st);
  async function refreshLoc() {
    const r = await detectLocation(true);
    if (!r) return;
    if (r.error === 'perm') { Alert.alert(t('permDenied')); return; }
    if (r.error) { Alert.alert(t('locFail')); return; }
    set({ loc: r });
  }
  const methods = ['mwl', 'karachi', 'egypt', 'umm', 'turkey'];
  const chipWrap = { flexDirection: dir === 'row-reverse' ? 'row-reverse' : 'row', flexWrap: 'wrap' };
  return (
    <View>
      <Card>
        <Title align={align} icon="location-outline">{t('location')}</Title>
        <Row dir={dir}>
          <Text style={{ color: C.text, fontFamily: SERIF, fontSize: 20, fontWeight: '700', flexShrink: 1, textAlign: align }}>{locLabel(st.loc, st.lang)}</Text>
          <Btn label={t('refresh')} kind="ghost" icon="navigate" onPress={refreshLoc} style={{ marginLeft: 8 }} />
        </Row>
      </Card>

      <Card gold>
        {PRAYERS.map((k, i) => {
          const isNext = np && np.key === k;
          return (
            <Row key={k} dir={dir} style={{ paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
              <View style={{ flexDirection: dir, alignItems: 'center' }}>
                <Ionicons name={k === 'sunrise' ? 'sunny-outline' : 'moon-outline'} size={18} color={isNext ? C.gold2 : C.sub} style={{ marginHorizontal: 8 }} />
                <Text style={{ color: isNext ? C.gold2 : C.text, fontFamily: SERIF, fontSize: 20, fontWeight: isNext ? '700' : '500' }}>{t('p_' + k)}</Text>
              </View>
              <View style={{ flexDirection: dir, alignItems: 'center' }}>
                <Text style={{ color: isNext ? C.gold2 : C.text, fontFamily: SERIF, fontSize: 24, fontWeight: '700', marginHorizontal: 12 }}>{pt ? fmtTime(pt[k]) : '--:--'}</Text>
                <Sw value={!!st.prayerSel[k]} onValueChange={(v) => set({ prayerSel: { ...st.prayerSel, [k]: v } })} />
              </View>
            </Row>
          );
        })}
      </Card>

      <Card>
        <Row dir={dir}>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '600', flexShrink: 1 }}>{t('prayerNotif')}</Text>
          <Sw value={st.prayerOn} onValueChange={(v) => set({ prayerOn: v })} />
        </Row>
        <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 14, marginTop: 16, marginBottom: 8, textAlign: align }}>{t('method')}</Text>
        <View style={chipWrap}>
          {methods.map((m) => <Chip key={m} label={t('m_' + m)} active={st.method === m} onPress={() => set({ method: m })} />)}
        </View>
        <Row dir={dir} style={{ marginTop: 6 }}>
          <Text style={{ color: C.text, fontSize: 15, flexShrink: 1 }}>{t('hanafi')}</Text>
          <Sw value={st.hanafi} onValueChange={(v) => set({ hanafi: v })} />
        </Row>
      </Card>

      <Card>
        <Title align={align} icon="compass-outline">{t('qibla')}</Title>
        {qOn ? <Compass loc={st.loc} t={t} align={align} /> : null}
        <Btn label={qOn ? t('hideQibla') : t('showQibla')} kind={qOn ? 'ghost' : 'gold'} icon="compass" onPress={() => setQOn(!qOn)} style={{ marginTop: qOn ? 14 : 0 }} />
      </Card>
    </View>
  );
}
