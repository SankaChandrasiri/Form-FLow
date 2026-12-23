// Progress: weekly sets per muscle against the ≥10-set guideline, and estimated 1RM trends.
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { byId, MUSCLE_NAMES, type MuscleId } from '../data/exercises';
import { e1rm, weeklySetsByMuscle } from '../logic/suggest';
import { useStore } from '../store';
import { Grow } from '../motion';
import { C, isoDate } from '../theme';
import { Card, H2, Row, Sub, Top } from '../components/ui';

export default function ProgressScreen() {
  const { logs } = useStore();
  const vol = weeklySetsByMuscle(logs, byId, isoDate());
  const muscles = (Object.keys(MUSCLE_NAMES) as MuscleId[]).filter(m => vol[m]).sort((a, b) => vol[b] - vol[a]);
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
      <Card>
        <H2>Sets per muscle · last 7 days</H2>
        <Sub style={{ marginBottom: 10 }}>About 10+ hard sets per muscle per week supports muscle growth (ACSM 2026). Helper muscles count as half a set.</Sub>
        {muscles.length === 0 && <Sub>Log a workout to see your weekly volume.</Sub>}
        {muscles.map((m, k) => {
          const v = vol[m]; const pct = Math.min(1, v / 20);
          return (
            <View key={m} style={{ marginBottom: 8 }}>
              <Row style={{ justifyContent: 'space-between' }}><Text style={{ color: C.text, fontSize: 13 }}>{MUSCLE_NAMES[m]}</Text><Text style={{ color: v >= 10 ? C.accent : C.sub, fontSize: 13, fontWeight: '700' }}>{+v.toFixed(1)}</Text></Row>
              <View style={{ height: 8, backgroundColor: C.card2, borderRadius: 4, marginTop: 3 }}>
                <Grow value={pct} delay={Math.min(k, 8) * 30} color={v >= 10 ? C.accent : C.low} />
                <View style={{ position: 'absolute', left: '50%', top: -2, width: 2, height: 12, backgroundColor: C.faint }} />
              </View>
            </View>
          );
        })}
      </Card>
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
