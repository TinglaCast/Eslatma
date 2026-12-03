import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, TextInput, Platform, Keyboard } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';

export const C = {
  bg: '#0A0A0C', card: '#15151B', card2: '#1D1D26', gold: '#D4AF37', gold2: '#F3D77A', goldDark: '#8A6D1F',
  text: '#F5F0E1', sub: '#9A968A', line: '#2A2A33', danger: '#E5604F', green: '#4FB286',
};
export const SERIF = Platform.select({ ios: 'Georgia', default: 'serif' });
const p2 = (n) => String(n).padStart(2, '0');

export function Card({ children, style, gold }) {
  return (
    <LinearGradient
      colors={gold ? [C.gold2, C.goldDark] : ['#4A3F1E', '#22222B']}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={[{ borderRadius: 20, padding: 1, marginBottom: 14 }, style]}
    >
      <View style={{ backgroundColor: C.card, borderRadius: 19, padding: 16 }}>{children}</View>
    </LinearGradient>
  );
}

export function Title({ children, align = 'left', icon }) {
  return (
    <View style={{ flexDirection: align === 'right' ? 'row-reverse' : 'row', alignItems: 'center', marginBottom: 12 }}>
      {icon ? <Ionicons name={icon} size={16} color={C.gold} style={{ marginHorizontal: 6 }} /> : null}
      <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 15, fontWeight: '700', textAlign: align }}>{children}</Text>
    </View>
  );
}

export function Sw({ value, onValueChange }) {
  return (
    <Pressable
      onPress={() => onValueChange(!value)} hitSlop={8}
      style={{ width: 52, height: 30, borderRadius: 15, backgroundColor: value ? C.gold : '#33333D', padding: 3, justifyContent: 'center', alignItems: value ? 'flex-end' : 'flex-start' }}
    >
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: value ? '#1A1405' : '#8A8A95' }} />
    </Pressable>
  );
}

export function Chip({ label, active, onPress, icon }) {
  return (
    <Pressable
      onPress={onPress}
      style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, marginRight: 8, marginBottom: 8, flexDirection: 'row', alignItems: 'center',
        backgroundColor: active ? C.gold : C.card2, borderWidth: 1, borderColor: active ? C.gold2 : C.line }}
    >
      {icon ? <Ionicons name={icon} size={14} color={active ? '#1A1405' : C.gold} style={{ marginRight: 5 }} /> : null}
      <Text style={{ color: active ? '#1A1405' : C.text, fontSize: 14, fontWeight: active ? '700' : '500' }}>{label}</Text>
    </Pressable>
  );
}

export function Btn({ label, onPress, kind = 'gold', icon, style }) {
  const gold = kind === 'gold';
  const inner = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 18 }}>
      {icon ? <Ionicons name={icon} size={18} color={gold ? '#1A1405' : kind === 'danger' ? C.danger : C.gold} style={{ marginRight: 6 }} /> : null}
      <Text style={{ color: gold ? '#1A1405' : kind === 'danger' ? C.danger : C.gold, fontWeight: '700', fontSize: 15 }}>{label}</Text>
    </View>
  );
  if (gold) {
    return (
      <Pressable onPress={onPress} style={style}>
        <LinearGradient colors={[C.gold2, C.gold, C.goldDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 14 }}>{inner}</LinearGradient>
      </Pressable>
    );
  }
  return (
    <Pressable onPress={onPress} style={[{ borderRadius: 14, borderWidth: 1, borderColor: kind === 'danger' ? C.danger : C.goldDark }, style]}>{inner}</Pressable>
  );
}

export function Segmented({ options, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.card2, borderRadius: 14, padding: 3, marginBottom: 12 }}>
      {options.map((o) => {
        const a = o.k === value;
        return (
          <Pressable key={String(o.k)} onPress={() => onChange(o.k)} style={{ flex: 1, paddingVertical: 9, borderRadius: 11, backgroundColor: a ? C.gold : 'transparent', alignItems: 'center' }}>
            <Text style={{ color: a ? '#1A1405' : C.sub, fontWeight: '700', fontSize: 13 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function pickTime(cur, cb) {
  const [h, m] = String(cur || '08:00').split(':').map(Number);
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  DateTimePickerAndroid.open({
    value: d, mode: 'time', is24Hour: true,
    onChange: (e, s) => {
      if (e.type === 'set' && s) cb(p2(s.getHours()) + ':' + p2(s.getMinutes()));
    },
  });
}

export function pickDate(ms, cb) {
  const base = new Date(ms || Date.now());
  DateTimePickerAndroid.open({
    value: base, mode: 'date', minimumDate: new Date(),
    onChange: (e, s) => {
      if (e.type !== 'set' || !s) return;
      const day = new Date(s);
      DateTimePickerAndroid.open({
        value: base, mode: 'time', is24Hour: true,
        onChange: (e2, s2) => {
          if (e2.type !== 'set' || !s2) return;
          day.setHours(s2.getHours(), s2.getMinutes(), 0, 0);
          cb(day.getTime());
        },
      });
    },
  });
}

export function TimeInput({ value, onChange, style }) {
  return (
    <Pressable onPress={() => pickTime(value, onChange)} style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.card2, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9, borderWidth: 1, borderColor: C.line }, style]}>
      <Ionicons name="time-outline" size={16} color={C.gold} style={{ marginRight: 6 }} />
      <Text style={{ color: C.text, fontFamily: SERIF, fontSize: 18, fontWeight: '700' }}>{value}</Text>
    </Pressable>
  );
}

export function NumInput({ value, onChange, min = 0, max = 999, step = 1, suffix }) {
  const set = (v) => onChange(Math.max(min, Math.min(max, v)));
  const b = { width: 36, height: 36, borderRadius: 18, backgroundColor: C.card2, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Pressable style={b} onPress={() => set(value - step)}><Ionicons name="remove" size={18} color={C.gold} /></Pressable>
      <Text style={{ color: C.text, fontFamily: SERIF, fontSize: 18, fontWeight: '700', minWidth: 60, textAlign: 'center' }}>{value}{suffix ? ' ' + suffix : ''}</Text>
      <Pressable style={b} onPress={() => set(value + step)}><Ionicons name="add" size={18} color={C.gold} /></Pressable>
    </View>
  );
}

export function Field(props) {
  return (
    <TextInput
      placeholderTextColor={C.sub}
      {...props}
      style={[{ backgroundColor: C.card2, color: C.text, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16 }, props.style]}
    />
  );
}

export function Row({ dir = 'row', style, children }) {
  return <View style={[{ flexDirection: dir, alignItems: 'center', justifyContent: 'space-between' }, style]}>{children}</View>;
}

export function useKeyboard() {
  const [h, setH] = useState(0);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', (e) => setH(e.endCoordinates.height));
    const b = Keyboard.addListener('keyboardDidHide', () => setH(0));
    return () => { a.remove(); b.remove(); };
  }, []);
  return h;
}

export function QuoteCard({ text, src, align = 'center', gold = true }) {
  return (
    <Card gold={gold}>
      <View style={{ alignItems: 'center' }}>
        <Text style={{ color: C.gold, fontFamily: SERIF, fontSize: 40, lineHeight: 40, height: 28 }}>{'\u201C'}</Text>
        <Text style={{ color: C.text, fontFamily: SERIF, fontStyle: 'italic', fontSize: 16, lineHeight: 24, textAlign: 'center', marginTop: 6 }}>{text}</Text>
        {src ? <Text style={{ color: C.goldDark, fontSize: 12, marginTop: 8 }}>{src}</Text> : null}
      </View>
    </Card>
  );
}
