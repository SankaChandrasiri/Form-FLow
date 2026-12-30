// Rest countdown. It counts from the clock, so it stays right after the app was in the background.
import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Enter, Pop, Tap } from '../motion';
import { C } from '../theme';

const R = 25, LEN = 2 * Math.PI * R;
export default function RestTimer({ end, total, quick, onChange, onStop }: { /** go on at once when the time is over */ quick?: boolean; end: number; total: number; onChange(end: number, total: number): void; onStop(): void }) {
  const [now, setNow] = useState(Date.now());
  const buzzed = useRef(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  const left = Math.max(0, Math.ceil((end - now) / 1000)); const over = left === 0;
  useEffect(() => {
    if (!over) { buzzed.current = false; return; }
    if (!buzzed.current) { buzzed.current = true; Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); }
    const t = setTimeout(onStop, quick ? 0 : 6000); return () => clearTimeout(t);
  }, [over, onStop, quick]);
  const add = (s: number) => onChange(Math.max(Date.now(), end + s * 1000), Math.max(15, total + s));
  // a plain function, not a component: a new component on every tick would swallow taps
  const small = (t: string, l: string, on: () => void) => (
    <Tap to={0.9} accessibilityLabel={l} onPress={on} style={{ minWidth: 52, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card2 }}>
      <Text style={{ color: C.text, fontWeight: '700', fontSize: 15 }}>{t}</Text>
    </Tap>
  );
  return (
    <Enter y={24}>
      <View accessibilityRole="timer" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 18, backgroundColor: over ? C.goodBg : C.card, borderWidth: 1, borderColor: over ? C.good : C.line }}>
        <View style={{ width: 60, height: 60, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={60} height={60} style={{ position: 'absolute' }}>
            <Circle cx={30} cy={30} r={R} stroke={C.card2} strokeWidth={6} fill="none" />
            <Circle cx={30} cy={30} r={R} stroke={over ? C.good : C.accent} strokeWidth={6} fill="none" strokeLinecap="round" transform="rotate(-90 30 30)"
              strokeDasharray={`${LEN} ${LEN}`} strokeDashoffset={over ? 0 : LEN * (1 - Math.min(1, Math.max(0, end - now) / (total * 1000)))} />
          </Svg>
          {over ? <Pop><Text style={{ color: C.good, fontSize: 22, fontWeight: '800' }}>✓</Text></Pop> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.sub, fontSize: 13, fontWeight: '600' }}>{over ? 'Rest over' : 'Rest'}</Text>
          <Text style={{ color: C.text, fontSize: over ? 18 : 26, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{over ? 'Next set' : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}</Text>
        </View>
        {!over && small('−15', '15 seconds less rest', () => add(-15))}
        {!over && small('+15', '15 seconds more rest', () => add(15))}
        {small(over ? 'OK' : 'Skip', 'End rest', onStop)}
      </View>
    </Enter>
  );
}
