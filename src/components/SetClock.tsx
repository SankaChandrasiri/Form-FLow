// Counts a timed set down and ends it by itself. Both sides run one after the other.
import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { C } from '../theme';
import { Btn } from './ui';

export default function SetClock({ seconds, sides, auto, wait, onDone }: { seconds: number; sides: 1 | 2; /** start at once */ auto: boolean; /** resting: start when the rest is over */ wait: boolean; onDone(): void }) {
  const [start, setStart] = useState<number | null>(auto ? Date.now() : null), [now, setNow] = useState(Date.now()), rested = useRef(wait), over = useRef(false), side = useRef(1);
  useEffect(() => { if (rested.current && !wait && auto && start === null) { setNow(Date.now()); setStart(Date.now()); } }, [wait, auto]);
  useEffect(() => { if (start === null) return; const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t); }, [start]);
  const gone = start === null ? 0 : Math.max(0, (now - start) / 1000), total = seconds * sides, at = gone >= seconds && sides === 2 ? 2 : 1, left = Math.max(0, Math.ceil(seconds * at - gone));
  useEffect(() => {
    if (start === null) return;
    if (at !== side.current) { side.current = at; Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); }
    if (gone >= total && !over.current) { over.current = true; onDone(); }
  });
  if (start === null) return <Btn title={wait ? 'Start now' : `Start ${seconds} s${sides === 2 ? ' each side' : ''}`} tall kind="hero" onPress={() => { setNow(Date.now()); setStart(Date.now()); }} />;
  return (
    <View style={{ gap: 10 }}>
      <View accessibilityRole="timer" style={{ alignItems: 'center' }}>
        <Text style={{ color: C.text, fontSize: 64, lineHeight: 70, fontWeight: '800', letterSpacing: -2, fontVariant: ['tabular-nums'] }}>{left}</Text>
        {sides === 2 ? <Text style={{ color: C.sub, fontSize: 15, fontWeight: '700' }}>{at === 1 ? 'First side' : 'Now the other side'}</Text> : null}
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: C.card2, overflow: 'hidden' }}><View style={{ height: 8, width: `${Math.min(100, (100 * gone) / total)}%`, backgroundColor: C.fill }} /></View>
      <Btn title="Done now" tall kind="ghost" onPress={() => { over.current = true; onDone(); }} />
    </View>
  );
}
