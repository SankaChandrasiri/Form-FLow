// Training days in a month. A tap on a day opens what was done, where it can be corrected or deleted.
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { byId } from '../data/exercises';
import type { ExerciseLog, SetLog } from '../logic/types';
import { setText } from '../logic/workout';
import { Tap } from '../motion';
import { notify } from '../notify';
import { useStore } from '../store';
import { C, DAYS, isoDate } from '../theme';
import { ExercisePic } from './MuscleMap';
import Sheet from './Sheet';
import { Btn, Card, H2, NumField, Row, Sub } from './ui';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nice = (s: string) => new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

export default function Calendar() {
  const { logs } = useStore(), today = isoDate(), [off, setOff] = useState(0), [day, setDay] = useState<string | null>(null);
  const now = new Date(today + 'T12:00:00'), first = new Date(now.getFullYear(), now.getMonth() + off, 1, 12), n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
  const on = new Set(logs.map(l => l.date)), cells = [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => iso(new Date(first.getFullYear(), first.getMonth(), i + 1, 12)))]; while (cells.length % 7) cells.push(null);
  const count = cells.filter(c => c && on.has(c)).length, arrow = (t: string, l: string, d: number, dis = false) => <Tap disabled={dis} accessibilityLabel={l} onPress={() => setOff(off + d)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: dis ? 0.3 : 1 }}><Text style={{ color: C.accent, fontSize: 24, fontWeight: '700' }}>{t}</Text></Tap>;
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between', marginTop: -4 }}>
        <View style={{ flex: 1 }}><H2>{first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</H2><Sub style={{ marginTop: -4 }}>{count === 0 ? 'No training days yet' : `${count} training day${count > 1 ? 's' : ''}. Tap one to see or correct it.`}</Sub></View>
        {arrow('‹', 'Month before', -1)}{arrow('›', 'Next month', 1, off >= 0)}
      </Row>
      <View style={{ flexDirection: 'row', marginTop: 8 }}>{DAYS.map(d => <Text key={d} style={{ flex: 1, textAlign: 'center', color: C.sub, fontSize: 12.5, fontWeight: '600' }}>{d}</Text>)}</View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {cells.slice(r * 7, r * 7 + 7).map((c: string | null, i) => { const t = !!c && on.has(c); return (
            <View key={i} style={{ flex: 1, alignItems: 'center', paddingVertical: 2 }}>
              {c ? <Tap disabled={!t} accessibilityLabel={`${nice(c)}${t ? ', trained' : ''}`} onPress={() => setDay(c)} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: t ? C.accent : 'transparent', borderWidth: c === today && !t ? 2 : 0, borderColor: C.accent }}><Text style={{ color: t ? C.onAccent : c > today ? C.faint : C.text, fontSize: 15.5, fontWeight: t ? '800' : '500' }}>{+c.slice(8)}</Text></Tap> : <View style={{ height: 44 }} />}
            </View>); })}
        </View>
      ))}
      {day ? <DaySheet day={day} onClose={() => setDay(null)} /> : null}
    </Card>
  );
}

function DaySheet({ day, onClose }: { day: string; onClose(): void }) {
  const store = useStore(), list = store.logs.filter(l => l.date === day), [edit, setEdit] = useState<ExerciseLog | null>(null);
  const set = (i: number, p: Partial<SetLog>) => setEdit(e => e && { ...e, sets: e.sets.map((s, k) => (k === i ? { ...s, ...p } : s)) });
  const drop = (l: ExerciseLog) => notify(`Delete ${byId(l.exerciseId)?.name ?? 'this exercise'}?`, 'It is removed from this day, your progress and the heat map.', [{ text: 'Keep it' }, { text: 'Delete', danger: true, onPress: () => { store.removeLog(l.id); if (list.length === 1) onClose(); } }]);
  return (
    <Sheet title={nice(day)} sub={`${list.length} exercise${list.length === 1 ? '' : 's'}, ${list.reduce((n, l) => n + l.sets.length, 0)} sets`} onClose={onClose}>
      {list.map((l, i) => {
        const ex = byId(l.exerciseId); if (!ex) return null; const on = edit?.id === l.id;
        return (
          <View key={l.id} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <Row style={{ gap: 14 }}><ExercisePic id={ex.id} size={60} /><View style={{ flex: 1 }}><Text style={{ color: C.text, fontSize: 16.5, fontWeight: '700' }}>{ex.name}</Text>{on ? null : <Sub>{l.sets.map(s => setText(s, ex.mode === 'hold')).join('   ')}</Sub>}</View></Row>
            {on && edit ? <View style={{ gap: 12, marginTop: 12 }}>
              {edit.sets.map((s, k) => <View key={k}><Text style={{ color: C.text, fontSize: 15, fontWeight: '700', marginBottom: 4 }}>Set {k + 1}</Text><Row style={{ alignItems: 'flex-start' }}>
                {ex.mode === 'weighted' ? <NumField label="kg" value={s.weightKg} onChange={v => set(k, { weightKg: v })} step={ex.region === 'lower' ? 2.5 : 1} decimals={1} /> : null}
                {s.holdSec && !s.reps ? <NumField label="seconds" value={s.holdSec} step={5} min={1} onChange={v => set(k, { holdSec: v })} /> : <NumField label="reps" value={s.reps} min={1} onChange={v => set(k, { reps: v })} />}</Row></View>)}
              <Row><View style={{ flex: 1 }}><Btn title="Cancel" kind="ghost" onPress={() => setEdit(null)} /></View><View style={{ flex: 1 }}><Btn title="Save" disabled={edit.sets.some(s => !s.reps && !s.holdSec)} onPress={() => { store.updateLog(edit); setEdit(null); }} /></View></Row>
            </View> : <Row style={{ marginTop: 8 }}><Btn title="Correct" kind="ghost" small onPress={() => setEdit(l)} /><Btn title="Delete" kind="ghost" small onPress={() => drop(l)} /></Row>}
          </View>
        );
      })}
    </Sheet>
  );
}
