// Progress: the muscle heat map and estimated 1RM trends.
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { byId } from '../data/exercises';
import { e1rm } from '../logic/suggest';
import { useStore } from '../store';
import { Grow } from '../motion';
import { C } from '../theme';
import HeatMap from '../components/HeatMap';
import { Card, H2, Row, Sub, Top } from '../components/ui';

export default function ProgressScreen({ openExercise }: { openExercise(id: string): void }) {
  const { logs } = useStore();
  const byEx: Record<string, { date: string; v: number }[]> = {};
  for (const l of logs) {
    const ex = byId(l.exerciseId); if (!ex || ex.mode !== 'weighted') continue;
    const best = Math.max(0, ...l.sets.map(s => e1rm(s.weightKg ?? 0, s.reps ?? 0) ?? 0));
    if (best) (byEx[l.exerciseId] ??= []).push({ date: l.date, v: best });
  }
  const sessions = new Set(logs.map(l => l.date)).size;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
      <Top title="Progress" sub={`${sessions} training day${sessions === 1 ? '' : 's'} logged · ${logs.length} exercise entries`} />
      <HeatMap openExercise={openExercise} />
      {Object.entries(byEx).map(([id, pts]) => {
        const ex = byId(id)!; const s = [...pts].sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-12);
        const max = Math.max(...s.map(p => p.v)), min = Math.min(...s.map(p => p.v));
        return (
          <Card key={id}>
            <Row style={{ justifyContent: 'space-between' }}><H2>{ex.name}</H2><Text style={{ color: C.accent, fontWeight: '800' }}>{Math.round(s[s.length - 1].v)} kg</Text></Row>
            <Sub>Estimated 1-rep max per session</Sub>
            <Row style={{ alignItems: 'flex-end', height: 70, marginTop: 8, gap: 4 }}>
              {s.map((p, i) => <View key={i} style={{ flex: 1, height: 12 + 56 * (max === min ? 1 : (p.v - min) / (max - min)) }}><Grow up value={1} delay={i * 30} color={i === s.length - 1 ? C.accent : C.low} /></View>)}
            </Row>
          </Card>
        );
      })}
    </ScrollView>
  );
}
