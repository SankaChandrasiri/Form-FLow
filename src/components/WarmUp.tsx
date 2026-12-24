// Guided warm-up before a workout: a short list first, then one move at a time with the 3D figure and a timer.
import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { byId } from '../data/exercises';
import type { WarmStep } from '../logic/planner';
import { Enter, Tap } from '../motion';
import { C } from '../theme';
import { ExercisePic } from './MuscleMap';
import Player3D from './Player3D';
import { Btn, Row, Sub } from './ui';

export default function WarmUp({ steps, onDone, onBack }: { steps: WarmStep[]; onDone(): void; onBack(): void }) {
  const [i, setI] = useState(-1);
  const [end, setEnd] = useState(0);
  const [left, setLeft] = useState<number | null>(null); // ms left while paused
  const [now, setNow] = useState(Date.now());
  const go = (n: number) => { if (n >= steps.length) { onDone(); return; } setI(n); setLeft(null); setNow(Date.now()); setEnd(Date.now() + steps[n].seconds * 1000); };
  const running = i >= 0 && left === null, ms = left ?? Math.max(0, end - now);
  useEffect(() => { if (!running) return; const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, [running]);
  useEffect(() => { if (running && now >= end) { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); go(i + 1); } });
  const mins = Math.round(steps.reduce((t, s) => t + s.seconds, 0) / 60);
  const head = (sub: string) => (
    <View style={{ backgroundColor: C.head, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Tap onPress={onBack} style={{ minHeight: 44, minWidth: 64, justifyContent: 'center' }}><Text style={{ color: C.onHead, fontSize: 16, fontWeight: '700' }}>‹ Today</Text></Tap>
        <Tap onPress={onDone} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: C.onHead, fontSize: 16, fontWeight: '700' }}>Skip warm-up</Text></Tap>
      </Row>
      <Text accessibilityRole="header" style={{ color: C.onHead, fontSize: 28, fontWeight: '800', letterSpacing: -0.6 }}>Warm-up</Text>
      <Text style={{ color: C.headSub, fontSize: 15 }}>{sub}</Text>
    </View>
  );
  if (i < 0) return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {head(`${steps.length} moves, about ${mins} min, chosen for today's muscles`)}
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        {steps.map((s, n) => (
          <Enter key={s.exerciseId} delay={n * 40} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderTopWidth: n ? 1 : 0, borderTopColor: C.line }}>
            <ExercisePic id={s.exerciseId} size={72} />
            <View style={{ flex: 1 }}><Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>{byId(s.exerciseId)!.name}</Text><Sub>{s.note}</Sub></View>
            <Text style={{ color: C.sub, fontSize: 15, fontWeight: '700' }}>{s.seconds} s</Text>
          </Enter>
        ))}
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line }}><Btn title="Start warm-up" kind="hero" onPress={() => go(0)} /></View>
    </View>
  );
  const s = steps[i], ex = byId(s.exerciseId)!, sec = Math.ceil(ms / 1000);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {head(`Move ${i + 1} of ${steps.length}`)}
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        <Player3D exerciseId={s.exerciseId} height={360} />
        <View style={{ height: 6, backgroundColor: C.card2 }}><View style={{ height: 6, width: `${100 * (1 - ms / (s.seconds * 1000))}%`, backgroundColor: C.fill }} /></View>
        <Row style={{ padding: 16, alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.text, fontSize: 23, fontWeight: '800', letterSpacing: -0.4 }}>{ex.name}</Text>
            <Text style={{ color: C.sub, fontSize: 15, marginTop: 2 }}>{ex.perSide && sec <= s.seconds / 2 ? 'Now the other side' : s.note}</Text>
          </View>
          <Text accessibilityRole="timer" style={{ color: C.text, fontSize: 40, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{sec}</Text>
        </Row>
        <View style={{ paddingHorizontal: 16 }}>
          {ex.cues.map(c => <Text key={c} style={{ color: C.text, fontSize: 15, lineHeight: 24 }}>•  {c}</Text>)}
          {ex.safety ? <Text style={{ color: C.amber, fontSize: 14, marginTop: 8 }}>⚠ {ex.safety}</Text> : null}
        </View>
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line }}>
        <Row>
          <View style={{ flex: 1 }}><Btn title={left === null ? 'Pause' : 'Go on'} kind="ghost" onPress={() => { if (left === null) setLeft(ms); else { setNow(Date.now()); setEnd(Date.now() + left); setLeft(null); } }} /></View>
          <View style={{ flex: 2 }}><Btn title={i === steps.length - 1 ? 'Start workout' : `Next: ${byId(steps[i + 1].exerciseId)!.name}`} onPress={() => go(i + 1)} /></View>
        </Row>
      </View>
    </View>
  );
}
