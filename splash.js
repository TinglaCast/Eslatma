import React, { useEffect, useRef } from 'react';
import { View, Text, Image, Animated, Easing, Pressable, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { C, SERIF } from './ui';
import { tr } from './i18n';

const AYAH = 'وَذَكِّرْ فَإِنَّ الذِّكْرَىٰ تَنفَعُ الْمُؤْمِنِينَ';

export default function Splash({ lang, onDone }) {
  const a = useRef({
    logo: new Animated.Value(0), glow: new Animated.Value(0), ring: new Animated.Value(0), line: new Animated.Value(0),
    ar: new Animated.Value(0), tr: new Animated.Value(0), ref: new Animated.Value(0), out: new Animated.Value(1),
  }).current;
  const done = useRef(false);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    Animated.timing(a.out, { toValue: 0, duration: 350, useNativeDriver: true }).start(() => onDone());
  };

  useEffect(() => {
    const T = (v, to, d, delay = 0, easing = Easing.out(Easing.cubic)) =>
      Animated.timing(v, { toValue: to, duration: d, delay, easing, useNativeDriver: true });
    Animated.parallel([
      T(a.logo, 1, 800, 0, Easing.out(Easing.back(1.4))),
      T(a.glow, 1, 1300),
      T(a.ring, 1, 3300, 0, Easing.linear),
      T(a.line, 1, 700, 600),
      T(a.ar, 1, 800, 900),
      T(a.tr, 1, 800, 1500),
      T(a.ref, 1, 600, 2100),
    ]).start();
    const id = setTimeout(finish, 3500);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logoScale = a.logo.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  const glowScale = a.glow.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.15] });
  const spin = a.ring.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '160deg'] });
  const trY = a.tr.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });
  const arY = a.ar.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
  const isAr = lang === 'ar';

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: C.bg, opacity: a.out, zIndex: 100 }]}>
      <Pressable style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 }} onPress={finish}>
        <View style={{ width: 240, height: 240, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={{ position: 'absolute', opacity: a.glow, transform: [{ scale: glowScale }] }}>
            <Svg width={300} height={300} viewBox="0 0 300 300">
              <Defs>
                <RadialGradient id="gl" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor="#D4AF37" stopOpacity="0.38" />
                  <Stop offset="0.6" stopColor="#D4AF37" stopOpacity="0.10" />
                  <Stop offset="1" stopColor="#D4AF37" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Circle cx={150} cy={150} r={150} fill="url(#gl)" />
            </Svg>
          </Animated.View>
          <Animated.View style={{ position: 'absolute', opacity: a.glow, transform: [{ rotate: spin }] }}>
            <Svg width={236} height={236} viewBox="0 0 236 236">
              <Circle cx={118} cy={118} r={112} fill="none" stroke={C.goldDark} strokeWidth={1} />
              <Circle cx={118} cy={118} r={104} fill="none" stroke={C.gold} strokeWidth={2} strokeDasharray="2 10" strokeLinecap="round" />
              <Circle cx={118} cy={6} r={4} fill={C.gold2} />
              <Circle cx={230} cy={118} r={2.5} fill={C.gold} />
              <Circle cx={36} cy={200} r={3} fill={C.gold2} />
            </Svg>
          </Animated.View>
          <Animated.View style={{ opacity: a.logo, transform: [{ scale: logoScale }] }}>
            <Image source={require('./adaptive-foreground.png')} style={{ width: 190, height: 190, tintColor: C.gold2 }} resizeMode="contain" />
          </Animated.View>
        </View>

        <Animated.View style={{ width: 120, height: 2, borderRadius: 1, backgroundColor: C.gold, marginTop: 18, marginBottom: 22, opacity: a.line, transform: [{ scaleX: a.line }] }} />

        <Animated.Text style={{ opacity: a.ar, transform: [{ translateY: arY }], color: C.gold2, fontFamily: SERIF, fontSize: isAr ? 30 : 26, lineHeight: isAr ? 52 : 46, textAlign: 'center', writingDirection: 'rtl' }}>
          {AYAH}
        </Animated.Text>

        <Animated.Text style={{ opacity: a.tr, transform: [{ translateY: trY }], color: C.text, fontFamily: SERIF, fontStyle: 'italic', fontSize: 18, lineHeight: isAr ? 1 : 27, height: isAr ? 1 : undefined, textAlign: 'center', marginTop: isAr ? 0 : 14 }}>
          {isAr ? ' ' : tr(lang, 'splashText')}
        </Animated.Text>

        <Animated.Text style={{ opacity: a.ref, color: C.goldDark, fontSize: 13, marginTop: 14, textAlign: 'center' }}>
          {tr(lang, 'splashRef')}
        </Animated.Text>
      </Pressable>
    </Animated.View>
  );
}
