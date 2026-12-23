// Today's workout: each scheduled exercise with its suggestion, and set-by-set logging.
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { byId } from '../data/exercises';
import { suggest } from '../logic/suggest';
import type { ExerciseLog, PlanItem, SetLog, Suggestion } from '../logic/types';
import { notify } from '../notify';
import { useStore } from '../store';
import { C, DAYS, isoDate, todayIdx, uid } from '../theme';
import { Btn, Card, H1, H2, NumField, Row, Sub } from '../components/ui';

const ACTION_COLOR: Record<Suggestion['action'], string> = { start: C.blue, increase: C.accent, hold: C.sub, decrease: C.amber, deload: C.amber, harder: C.accent };
const ACTION_LABEL: Record<Suggestion['action'], string> = { start: 'START', increase: '▲ PROGRESS', hold: '● REPEAT', decrease: '▼ LIGHTER', deload: '▼ DELOAD', harder: '★ LEVEL UP' };

export default function TodayScreen({ openExercise, goSchedule }: { openExercise(id: string): void; goSchedule(): void }) {
  const store = useStore();
  const [day, setDay] = useState(todayIdx());
  const items = store.plan.filter(p => p.day === day);
  const { session: sessions, setSession: setSessions } = store;
  const date = isoDate();
  const doneToday = new Set(store.logs.filter(l => l.date === date).map(l => l.exerciseId));

  const sugg = useMemo(() => Object.fromEntries(items.map(it => {
    const ex = byId(it.exerciseId)!;
    return [it.id, suggest(ex, store.profile, store.history(ex.id), it, date)];
  })), [items, store.logs, store.profile]);

  const startSets = (it: PlanItem) => {
    const sg = sugg[it.id];
    // the user's own plan values take priority; the suggestion fills gaps
    const w = it.weightKg ?? sg.weightKg; const r = it.reps ?? sg.reps; const h = it.holdSec ?? sg.holdSec;
    setSessions(s => ({ ...s, [it.id]: Array.from({ length: it.sets }, () => ({ weightKg: w, reps: r, holdSec: h, done: false })) }));
  };
  const useSuggestion = (it: PlanItem) => {
    const sg = sugg[it.id];
    setSessions(s => ({ ...s, [it.id]: Array.from({ length: sg.sets }, () => ({ weightKg: sg.weightKg, reps: sg.reps, holdSec: sg.holdSec, done: false })) }));
  };
  const updSet = (id: string, i: number, patch: Partial<SetLog>) => setSessions(s => ({ ...s, [id]: s[id].map((x, j) => (j === i ? { ...x, ...patch } : x)) }));

  const finish = () => {
    const logs: ExerciseLog[] = items.filter(it => sessions[it.id]?.some(x => x.done)).map(it => ({
      id: uid(), exerciseId: it.exerciseId, date, sets: sessions[it.id].filter(x => x.done),
      target: { reps: sessions[it.id][0]?.reps, holdSec: sessions[it.id][0]?.holdSec, weightKg: sessions[it.id][0]?.weightKg },
    }));
    if (!logs.length) { notify('Nothing to save', 'Tick off at least one set first.'); return; }
    store.addLogs(logs); setSessions({});
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    notify('Workout saved', `${logs.length} exercise${logs.length > 1 ? 's' : ''} logged. Next suggestions are updated.`);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
      <H1>{day === todayIdx() ? 'Today' : DAYS[day]}</H1>
      <Row style={{ marginBottom: 14, flexWrap: 'wrap' }}>
        {DAYS.map((d, i) => (
          <Pressable key={d} onPress={() => setDay(i)} style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, backgroundColor: i === day ? C.accentDark : C.card2 }}>
            <Text style={{ color: i === day ? '#fff' : C.sub, fontWeight: '700', fontSize: 13 }}>{d}{store.plan.some(p => p.day === i) ? ' •' : ''}</Text>
          </Pressable>
        ))}
      </Row>

      {items.length === 0 && (
        <Card>
          <H2>Rest day</H2>
          <Sub>Nothing scheduled for {DAYS[day]}. Add exercises with your own weight, sets and reps in Schedule.</Sub>
          <View style={{ height: 10 }} /><Btn title="Open schedule" onPress={goSchedule} kind="ghost" />
        </Card>
      )}

      {items.map(it => {
        const ex = byId(it.exerciseId)!; const sg = sugg[it.id]; const sess = sessions[it.id];
        const plannedTxt = ex.mode === 'hold' ? `${it.sets} × ${it.holdSec ?? sg.holdSec} s` : `${it.sets} × ${it.reps ?? sg.reps}${it.weightKg ? ` @ ${it.weightKg} kg` : ''}`;
        return (
          <Card key={it.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Pressable onPress={() => openExercise(ex.id)} style={{ flex: 1 }}>
                <Text style={{ color: C.text, fontSize: 17, fontWeight: '800' }}>{ex.name} {doneToday.has(ex.id) ? '✓' : ''}</Text>
                <Sub>Your plan: {plannedTxt}{ex.perSide ? ' per side' : ''} · tap for 3D demo ▸</Sub>
              </Pressable>
            </Row>
            <View style={{ marginTop: 10, padding: 10, borderRadius: 12, backgroundColor: C.card2 }}>
              <Text style={{ color: ACTION_COLOR[sg.action], fontWeight: '800', fontSize: 12, letterSpacing: 0.6 }}>{ACTION_LABEL[sg.action]} · SUGGESTED</Text>
              <Text style={{ color: C.text, fontSize: 16, fontWeight: '700', marginTop: 2 }}>
                {sg.sets} × {ex.mode === 'hold' ? `${sg.holdSec} s` : `${sg.reps} reps`}{sg.weightKg ? ` @ ${sg.weightKg} kg` : ''}{sg.targetRpe ? `  · RPE ${sg.targetRpe}` : ''}
              </Text>
              <Sub>{sg.reason}</Sub>
              {sg.e1rm ? <Sub style={{ marginTop: 2 }}>Estimated 1-rep max: {Math.round(sg.e1rm)} kg</Sub> : null}
              {sg.warning ? <Text style={{ color: C.amber, marginTop: 4, fontSize: 13 }}>⚠ {sg.warning}</Text> : null}
            </View>

            {!sess ? (
              <Row style={{ marginTop: 10 }}>
                <View style={{ flex: 1 }}><Btn title="Log my plan" kind="ghost" small onPress={() => startSets(it)} /></View>
                <View style={{ flex: 1 }}><Btn title="Use suggestion" small onPress={() => useSuggestion(it)} /></View>
              </Row>
            ) : (
              <View style={{ marginTop: 10, gap: 8 }}>
                {sess.map((st, i) => (
                  <View key={i} style={{ padding: 10, borderRadius: 12, borderWidth: 1, borderColor: st.done ? C.accent : C.line, backgroundColor: st.done ? '#173029' : 'transparent' }}>
                    <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                      <Text style={{ color: C.text, fontWeight: '800' }}>Set {i + 1}</Text>
                      <Pressable onPress={() => { updSet(it.id, i, { done: !st.done }); Haptics.selectionAsync().catch(() => {}); }}
                        style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, backgroundColor: st.done ? C.accent : C.card2 }}>
                        <Text style={{ color: st.done ? '#06221c' : C.text, fontWeight: '800' }}>{st.done ? '✓ Done' : 'Mark done'}</Text>
                      </Pressable>
                    </Row>
                    <Row style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
                      {ex.mode === 'weighted' && <NumField label="kg" value={st.weightKg} onChange={v => updSet(it.id, i, { weightKg: v })} step={ex.region === 'lower' ? 2.5 : 1} decimals={1} />}
                      {ex.mode === 'hold'
                        ? <NumField label="seconds" value={st.holdSec} onChange={v => updSet(it.id, i, { holdSec: v })} step={5} />
                        : <NumField label="reps" value={st.reps} onChange={v => updSet(it.id, i, { reps: v })} />}
                      <NumField label="RPE felt" value={st.rpe} onChange={v => updSet(it.id, i, { rpe: v })} step={0.5} min={1} max={10} decimals={1} />
                    </Row>
                  </View>
                ))}
                <Row>
                  <View style={{ flex: 1 }}><Btn title="+ Set" kind="ghost" small onPress={() => setSessions(s => ({ ...s, [it.id]: [...s[it.id], { ...s[it.id][s[it.id].length - 1], done: false }] }))} /></View>
                  <View style={{ flex: 1 }}><Btn title="Cancel" kind="ghost" small onPress={() => setSessions(s => { const c = { ...s }; delete c[it.id]; return c; })} /></View>
                </Row>
              </View>
            )}
          </Card>
        );
      })}
      {Object.keys(sessions).length > 0 && <Btn title="Finish & save workout" onPress={finish} />}
    </ScrollView>
  );
}
