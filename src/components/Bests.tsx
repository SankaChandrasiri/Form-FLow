// Personal bests: one line per exercise, with the last sessions as small bars.
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { byId } from '../data/exercises';
import { e1rm } from '../logic/suggest';
import type { SetLog } from '../logic/types';
import { Grow, Tap } from '../motion';
import { useStore } from '../store';
import { C } from '../theme';
import { ExercisePic } from './MuscleMap';
import { Btn, Card, H2, Sub } from './ui';

interface Best { id: string; now: number; first: number; top: string; unit: string; pts: number[]; last: string; n: number }
export function bests(logs: ReturnType<typeof useStore>['logs']): Best[] {
  const by: Record<string, typeof logs> = {}; logs.forEach(l => { (by[l.exerciseId] ??= []).push(l); });
  return Object.entries(by).flatMap(([id, ls]) => {
    const ex = byId(id); if (!ex || ex.category === 'stretch' || ex.category === 'warmup') return [];
    const s = [...ls].sort((a, b) => (a.date < b.date ? -1 : 1));
    const val = (l: (typeof ls)[0]) => Math.max(0, ...l.sets.map(x => (ex.mode === 'weighted' ? e1rm(x.weightKg ?? 0, x.reps ?? 0) ?? 0 : ex.mode === 'hold' ? x.holdSec ?? 0 : x.reps ?? 0)));
    const pts = s.map(val).filter(Boolean); if (!pts.length) return [];
    const all = ls.flatMap(l => l.sets), heavier = (x: SetLog, y: SetLog) => (y.weightKg ?? 0) - (x.weightKg ?? 0) || (y.reps ?? 0) - (x.reps ?? 0), top = ex.mode === 'weighted' ? [...all].sort(heavier)[0] : null;
    return [{ id, now: Math.max(...pts), first: pts[0], pts: pts.slice(-8), last: s[s.length - 1].date, n: s.length, unit: ex.mode === 'weighted' ? 'kg' : ex.mode === 'hold' ? 's' : 'reps', top: top ? `${top.weightKg} kg × ${top.reps}` : `${s.length} session${s.length > 1 ? 's' : ''}` }];
  }).sort((a, b) => (a.last === b.last ? b.n - a.n : a.last < b.last ? 1 : -1));
}
export default function Bests({ openExercise }: { openExercise(id: string): void }) {
  const { logs } = useStore(), [all, setAll] = useState(false), list = bests(logs); if (!list.length) return null;
  return (
    <Card>
      <H2>Your bests</H2>
      <Sub style={{ marginBottom: 4 }}>For weights: the most you could probably lift once, estimated from your sets. Your heaviest set is under each name.</Sub>
      {(all ? list : list.slice(0, 5)).map((b, i) => {
        const ex = byId(b.id)!, hi = Math.max(...b.pts), lo = Math.min(...b.pts), up = b.now - b.first;
        return (
          <Tap key={b.id} to={0.985} accessibilityLabel={`${ex.name}, best ${Math.round(b.now)} ${b.unit}`} onPress={() => openExercise(b.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <ExercisePic id={b.id} size={54} />
            <View style={{ flex: 1 }}><Text style={{ color: C.text, fontSize: 16, fontWeight: '700' }}>{ex.name}</Text><Sub>{b.top}</Sub></View>
            {b.pts.length > 1 ? <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 34, width: 42 }}>{b.pts.map((v, k) => <View key={k} style={{ flex: 1, height: 8 + 26 * (hi === lo ? 1 : (v - lo) / (hi - lo)) }}><Grow up value={1} color={k === b.pts.length - 1 ? C.accent : C.low} /></View>)}</View> : null}
            <View style={{ alignItems: 'flex-end', minWidth: 62 }}><Text style={{ color: C.text, fontSize: 18, fontWeight: '800' }}>{Math.round(b.now)} {b.unit}</Text>{up >= 1 ? <Text style={{ color: C.good, fontSize: 13.5, fontWeight: '700' }}>+{Math.round(up)}</Text> : null}</View>
          </Tap>
        );
      })}
      {list.length > 5 ? <View style={{ marginTop: 8 }}><Btn title={all ? 'Show fewer' : `Show all ${list.length}`} kind="ghost" small onPress={() => setAll(!all)} /></View> : null}
    </Card>
  );
}
