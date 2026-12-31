// A workout in progress: one exercise at a time, one big button per set, rest timer, then a summary.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { byId, MUSCLE_NAMES } from '../data/exercises';
import { rampSets, warmupFor } from '../logic/planner';
import { suggest } from '../logic/suggest';
import { swapItem } from '../logic/swap';
import type { ExerciseLog, SetLog } from '../logic/types';
import { lastSet, nextInCircuit, record, restAfter, setText, startSets, timed, type Session } from '../logic/workout';
import { ExercisePic } from '../components/MuscleMap';
import WarmUp from '../components/WarmUp';
import SwapSheet from '../components/SwapSheet';
import SetClock from '../components/SetClock';
import RestTimer from '../components/RestTimer';
import { Btn, NumField, Row, Sub } from '../components/ui';
import { Enter, Grow, Pop, Tap } from '../motion';
import { notify } from '../notify';
import { useStore } from '../store';
import { C, uid } from '../theme';

const FEEL = [{ t: 'Easy', v: 6 }, { t: 'Good', v: 8 }, { t: 'Hard', v: 9 }, { t: 'All out', v: 10 }];
interface Done { logs: ExerciseLog[]; mins: number; records: { name: string; now: number; before: number }[] }

export default function WorkoutScreen({ onExit, openExercise }: { onExit(): void; openExercise(id: string): void }) {
  const store = useStore(); const { session, setSession } = store;
  const [open, setOpen] = useState<number | null>(null);
  const [why, setWhy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const items = useMemo(() => store.plan.filter(p => p.day === session?.day).map(p => session?.swaps?.[p.id] ?? p), [store.plan, session?.day, session?.swaps]);
  const [swap, setSwap] = useState(false);
  // the screen stays on during a workout
  useEffect(() => { activateKeepAwakeAsync('workout').catch(() => {}); return () => { try { Promise.resolve(deactivateKeepAwake('workout')).catch(() => {}); } catch { /* not available */ } }; }, []);
  const index = Math.min(session?.index ?? 0, Math.max(0, items.length - 1));
  const it = items[index]; const ex = it && byId(it.exerciseId)!;
  const hist = useMemo(() => (ex ? store.logs.filter(l => l.exerciseId === ex.id).sort((a, b) => (a.date < b.date ? 1 : -1)) : []), [store.logs, ex]);
  const sg = useMemo(() => (ex ? suggest(ex, store.profile, hist, it, session?.date) : null), [ex, store.profile, hist, it, session?.date]);
  const flow = useRef(false); // in a timed circuit the next clock starts by itself
  const stopRest = useCallback(() => setSession(s => s && { ...s, restEnd: undefined }), [setSession]);

  if (done) return <Summary done={done} onExit={onExit} />;
  if (!session || !it || !ex || !sg) return <View style={{ flex: 1, padding: 24, justifyContent: 'center' }}><Sub style={{ marginBottom: 14 }}>This workout has no exercises any more.</Sub><Btn title="Back to Today" onPress={() => { setSession(null); onExit(); }} /></View>;

  const anyDone = Object.values(session.sets).some(x => x.some(y => y.done)), pf = store.profile.prefs;
  const steps = session.warmed || anyDone ? [] : warmupFor(items.map(o => o.exerciseId), store.profile, pf?.sore, pf?.quiet, pf?.minutes);
  if (steps.length) return <WarmUp steps={steps} onBack={onExit} onDone={() => setSession(s => s && { ...s, warmed: true })} />;

  const hold = timed(ex, it), fixed = !!it.repsList || (hold && ex.mode !== 'hold'), word = it.circuit ? 'Round' : 'Set';
  const loop = it.circuit ? items.filter(o => o.circuit === it.circuit) : [];
  const sets = session.sets[it.id] ?? startSets(it, sg);
  const current = open ?? sets.findIndex(s => !s.done);
  const finished = sets.every(s => s.done);
  const patch = (next: SetLog[], more: Partial<Session> = {}) => setSession(s => s && { ...s, ...more, sets: { ...s.sets, [it.id]: next } });
  const upd = (i: number, p: Partial<SetLog>) => patch(sets.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const tick = (i: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const s0done = sets[i].done; const next = sets.map((x, k) => (k === i ? { ...x, done: true } : !x.done && k > i ? { ...x, weightKg: sets[i].weightKg } : x));
    const left = items.some((o, n) => (n === index ? next : session.sets[o.id])?.some(s => !s.done) ?? true);
    const total = restAfter(items, index, ex, pf), to = s0done ? index : nextInCircuit(items, index, { ...session.sets, [it.id]: next });
    flow.current = !!it.circuit; patch(next, { ...(left && total ? { restEnd: Date.now() + total * 1000, restTotal: total } : { restEnd: undefined }), index: to }); setOpen(null); setWhy(false);
  };
  const go = (n: number) => { flow.current = false; setOpen(null); setWhy(false); setSession(s => s && { ...s, index: n }); };
  const untick = (i: number) => { patch(sets.map((x, k) => (k === i ? { ...x, done: false } : x)), { restEnd: undefined }); setOpen(i); };
  const change = (id: string, always: boolean) => {
    const next = swapItem(it, byId(id)!, store.profile, store.logs), planned = store.plan.find(p => p.id === it.id)!;
    if (always) store.upsertPlan(next);
    setSession(s => { if (!s) return s; const { [it.id]: _a, ...keep } = s.sets, { [it.id]: _b, ...other } = s.swaps ?? {}; return { ...s, sets: keep, swaps: always || planned.exerciseId === id ? other : { ...other, [it.id]: next } }; });
    setSwap(false); setOpen(null); setWhy(false);
  };
  const left = items.reduce((n, o, k) => n + (k === index ? sets : session.sets[o.id] ?? Array(o.sets).fill({ done: false })).filter(s => !s.done).length, 0);
  const askFinish = () => (anyDone && left ? notify('Finish now?', `${left} set${left > 1 ? 's are' : ' is'} not done. Only the sets you ticked are saved.`, [{ text: 'Keep going' }, { text: 'Finish and save', onPress: finish }]) : finish());
  const finish = () => {
    const logs: ExerciseLog[] = items.filter(o => session.sets[o.id]?.some(x => x.done)).map(o => {
      const all = session.sets[o.id]; return { id: uid(), exerciseId: o.exerciseId, date: session.date, ...(session.swaps?.[o.id] ? { planned: store.plan.find(p => p.id === o.id)?.exerciseId } : {}), sets: all.filter(x => x.done), ...(o.repsList ? { special: 'ladder' as const } : timed(byId(o.exerciseId)!, o) && byId(o.exerciseId)!.mode !== 'hold' ? { special: 'timed' as const } : {}), target: { reps: all[0].reps, holdSec: all[0].holdSec, weightKg: all[0].weightKg } };
    });
    if (!logs.length) { notify('No sets done yet', 'Finish at least one set to save this workout.', [{ text: 'Keep going' }, { text: 'Leave workout', danger: true, onPress: () => { setSession(null); onExit(); } }]); return; }
    const records = logs.flatMap(l => { const r = record(l.sets, store.history(l.exerciseId)); return r ? [{ name: byId(l.exerciseId)!.name, ...r }] : []; });
    store.addLogs(logs); setSession(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setDone({ logs, mins: Math.max(1, Math.round((Date.now() - session.started) / 60000)), records });
  };
  const suggested = `${sg.sets} × ${hold ? `${sg.holdSec} s` : sg.reps}${sg.weightKg ? ` at ${sg.weightKg} kg` : ''}`;
  const same = sets.every(s => s.done || (s.weightKg === sg.weightKg && (hold ? s.holdSec === sg.holdSec : s.reps === sg.reps)));
  const ramp = index < 2 && !sets.some(s => s.done) ? rampSets(sets[0]?.weightKg, ex) : [];
  const last = index === items.length - 1;
  const lastDone = sets[sets.length - 1];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ backgroundColor: C.head, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Tap onPress={onExit} accessibilityLabel="Close, keep my progress" style={{ minHeight: 48, minWidth: 64, justifyContent: 'center' }}><Text style={{ color: C.onHead, fontSize: 16, fontWeight: '700' }}>‹ Today</Text></Tap>
          <Text style={{ color: C.headSub, fontSize: 15, fontWeight: '600' }}>Exercise {index + 1} of {items.length}</Text>
          <Tap onPress={askFinish} style={{ minHeight: 48, minWidth: 64, justifyContent: 'center', alignItems: 'flex-end' }}><Text style={{ color: C.onHead, fontSize: 16, fontWeight: '700' }}>Finish</Text></Tap>
        </Row>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
          {items.map((o, n) => {
            const s = n === index ? sets : session.sets[o.id] ?? [];
            return <View key={o.id} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: C.headTrack, overflow: 'hidden' }}><Grow value={s.length ? s.filter(x => x.done).length / s.length : 0} color={C.headBar} radius={3} /></View>;
          })}
        </View>
      </View>

      <ScrollView key={it.id} contentContainerStyle={{ padding: 16, paddingBottom: session.restEnd ? 250 : 130 }} keyboardShouldPersistTaps="handled">
        <Enter x={24} y={0} ms={300}>
          <Tap to={0.985} onPress={() => openExercise(ex.id)} accessibilityLabel={`${ex.name}, open 3D demo`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <ExercisePic id={ex.id} size={124} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontSize: 24, fontWeight: '800', letterSpacing: -0.5, lineHeight: 28 }}>{ex.name}</Text>
              <Sub style={{ marginTop: 4, fontSize: 15 }}>{ex.primary.slice(0, 2).map(m => MUSCLE_NAMES[m].replace(/ \(.*/, '')).join(', ')}</Sub>
            </View>
          </Tap>

          <Row style={{ marginTop: 12 }}><Btn title="3D demo" kind="ghost" small onPress={() => openExercise(ex.id)} />{sets.some(s => s.done) ? null : <Btn title="Swap exercise" kind="ghost" small onPress={() => setSwap(true)} />}</Row>
          {loop.length ? <View style={{ marginTop: 14, borderRadius: 14, padding: 12, backgroundColor: C.card2 }}><Text style={{ color: C.text, fontSize: 15, fontWeight: '700' }}>Circuit: {it.sets} rounds of {loop.length} exercises</Text><Sub>One set here, then the app moves you to the next exercise.{it.roundRest ? ` Rest after each round.` : ''}</Sub></View> : null}
          {fixed ? <View style={{ height: 4 }} /> : <View style={{ marginTop: 16, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line }}>
            <Row>
              <Tap onPress={() => setWhy(!why)} accessibilityState={{ expanded: why }} style={{ flex: 1, minHeight: 48, justifyContent: 'center' }}>
                <Text style={{ color: C.sub, fontSize: 14, fontWeight: '600' }}>Suggested today · <Text style={{ textDecorationLine: 'underline' }}>{why ? 'hide' : 'why?'}</Text></Text>
                <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>{suggested}</Text>
              </Tap>
              {!same && !finished && <Btn title="Use this" small kind="ghost" onPress={() => patch(sets.map(s => (s.done ? s : { ...s, weightKg: sg.weightKg, reps: sg.reps, holdSec: sg.holdSec })))} />}
            </Row>
            {why ? <Enter y={-6} ms={200}><Sub style={{ marginTop: 6 }}>{sg.reason}</Sub></Enter> : null}
            {sg.warning ? <Text style={{ color: C.amber, marginTop: 6, fontSize: 14, lineHeight: 20 }}>⚠ {sg.warning}</Text> : null}
          </View>}

          {ramp.length ? <View style={{ marginTop: 14, borderRadius: 14, padding: 12, backgroundColor: C.card2 }}><Text style={{ color: C.text, fontSize: 15, fontWeight: '700' }}>Lighter sets first</Text><Sub>{ramp.map(r => `${r.kg} kg × ${r.reps}`).join(', then ')}. They prepare you for the real sets and are not counted.</Sub></View> : null}
          <View style={{ marginTop: 14, gap: 8 }}>
            {sets.map((s, i) => {
              const prev = lastSet(hist, i);
              if (i === current) {
                return (
                  <Enter key={'o' + i} y={6} ms={200}>
                    <View style={{ borderRadius: 18, borderWidth: 2, borderColor: C.accent, padding: 14, gap: 12, backgroundColor: C.card }}>
                      <Row style={{ justifyContent: 'space-between' }}>
                        <Text style={{ color: C.text, fontSize: 18, fontWeight: '800' }}>{word} {i + 1}</Text>
                        <Text style={{ color: C.sub, fontSize: 16, fontWeight: '600' }}>{prev ? `Last time ${setText(prev, hold)}` : 'First time'}</Text>
                      </Row>
                      <Row style={{ alignItems: 'flex-start' }}>
                        {ex.mode === 'weighted' && <NumField big label="kg" value={s.weightKg} onChange={v => upd(i, { weightKg: v })} step={ex.region === 'lower' ? 2.5 : 1} decimals={1} />}
                        {hold ? <NumField big label="seconds" value={s.holdSec} onChange={v => upd(i, { holdSec: v })} step={5} /> : <NumField big label={ex.perSide ? 'reps per side' : 'reps'} value={s.reps} onChange={v => upd(i, { reps: v })} />}
                      </Row>
                      {hold && !s.done && s.holdSec ? <SetClock key={it.id + i} seconds={s.holdSec} sides={ex.perSide ? 2 : 1} auto={flow.current && !session.restEnd} wait={!!session.restEnd} onDone={() => tick(i)} />
                        : s.done ? <Row><View style={{ flex: 1 }}><Btn title="Not done" kind="ghost" onPress={() => untick(i)} /></View><View style={{ flex: 1 }}><Btn title="Save" onPress={() => setOpen(null)} /></View></Row>
                        : <Btn tall title={`${word} ${i + 1} done`} kind="hero" onPress={() => tick(i)} />}
                    </View>
                  </Enter>
                );
              }
              return (
                <Tap key={'c' + i} to={0.985} onPress={() => setOpen(i)} accessibilityLabel={`${word} ${i + 1}, ${setText(s, hold)}, ${s.done ? 'done, change it' : 'not done yet'}`}
                  style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, borderRadius: 14, backgroundColor: s.done ? C.goodBg : C.card2 }}>
                  <Text style={{ color: s.done ? C.good : C.sub, fontSize: 15, fontWeight: '700', width: word === 'Set' ? 46 : 66 }}>{word} {i + 1}</Text>
                  <Text style={{ color: C.text, fontSize: 17, fontWeight: '700', flex: 1 }}>{setText(s, hold)}</Text>
                  {s.done
                    ? <Pop><View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.good, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.card, fontWeight: '900', fontSize: 16 }}>✓</Text></View></Pop>
                    : prev ? <Text style={{ color: C.sub, fontSize: 13 }}>last {setText(prev, hold)}</Text> : null}
                </Tap>
              );
            })}
          </View>

          <Row style={{ marginTop: 10 }}>
            <Btn title="+ Add set" small kind="ghost" onPress={() => patch([...sets, { ...sets[sets.length - 1], rpe: undefined, done: false }])} />
            {sets.length > 1 && !sets[sets.length - 1].done && <Btn title="Remove last" small kind="ghost" onPress={() => patch(sets.slice(0, -1))} />}
          </Row>

          {finished && (
            <Enter style={{ marginTop: 20 }}>
              <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>How did the last set feel?</Text>
              <Sub style={{ marginBottom: 10 }}>Optional. It helps set your next weight.</Sub>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {FEEL.map(f => {
                  const on = lastDone.rpe === f.v;
                  return <Tap key={f.v} accessibilityState={{ selected: on }} onPress={() => upd(sets.length - 1, { rpe: on ? undefined : f.v })} style={{ flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.sel : C.card2 }}><Text style={{ color: on ? C.onSel : C.text, fontWeight: '700', fontSize: 15 }}>{f.t}</Text></Tap>;
                })}
              </View>
            </Enter>
          )}
        </Enter>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12, gap: 10, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line }}>
        {session.restEnd ? <RestTimer end={session.restEnd} total={session.restTotal ?? 90} quick={!!it.circuit && (session.restTotal ?? 90) <= 30} onStop={stopRest} onChange={(restEnd, restTotal) => setSession(s => s && { ...s, restEnd, restTotal })} /> : null}
        <Row>
          {index > 0 && <View style={{ flex: 1 }}><Btn title="Previous" kind="ghost" onPress={() => go(index - 1)} /></View>}
          <View style={{ flex: 2 }}><Btn title={last ? 'Finish workout' : `Next: ${byId(items[index + 1].exerciseId)!.name}`} kind={finished ? 'primary' : 'ghost'} onPress={() => (last ? askFinish() : go(index + 1))} /></View>
        </Row>
      </View>
      {swap ? <SwapSheet ask item={it} inDay={items.map(o => o.exerciseId)} onClose={() => setSwap(false)} onPick={change} /> : null}
    </View>
  );
}

function Summary({ done, onExit }: { done: Done; onExit(): void }) {
  const sets = done.logs.reduce((n, l) => n + l.sets.length, 0);
  const kg = Math.round(done.logs.reduce((n, l) => n + l.sets.reduce((m, s) => m + (s.weightKg ?? 0) * (s.reps ?? 0), 0), 0));
  const Fact = ({ n, t }: { n: string; t: string }) => <View style={{ flex: 1 }}><Text style={{ color: C.onHead, fontSize: 30, fontWeight: '800', letterSpacing: -0.8 }}>{n}</Text><Text style={{ color: C.headSub, fontSize: 14 }}>{t}</Text></View>;
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={{ backgroundColor: C.head, padding: 24, paddingTop: 44 }}>
        <Pop from={0.4}><View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: C.onHead, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.head, fontSize: 44, fontWeight: '900' }}>✓</Text></View></Pop>
        <Enter delay={120} y={24} ms={420}>
          <Text accessibilityRole="header" style={{ color: C.onHead, fontSize: 34, fontWeight: '800', letterSpacing: -0.9, marginTop: 18 }}>Workout saved</Text>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
            <Fact n={String(sets)} t={sets === 1 ? 'set' : 'sets'} /><Fact n={String(done.mins)} t={done.mins === 1 ? 'minute' : 'minutes'} />{kg ? <Fact n={kg.toLocaleString('en')} t="kg lifted" /> : null}
          </View>
        </Enter>
      </View>
      <View style={{ padding: 16 }}>
        {done.records.map((r, i) => (
          <Pop key={r.name} from={0.85} delay={350 + i * 90} style={{ marginBottom: 12 }}>
            <View style={{ borderRadius: 16, padding: 16, backgroundColor: C.accent }}>
              <Text style={{ color: C.onAccent, fontSize: 18, fontWeight: '800' }}>New best: {r.name}</Text>
              <Text style={{ color: C.onAccent, fontSize: 15, marginTop: 2 }}>Estimated one-rep max {Math.round(r.before)} → {Math.round(r.now)} kg</Text>
            </View>
          </Pop>
        ))}
        {done.logs.map((l, i) => {
          const ex = byId(l.exerciseId)!;
          return (
            <Enter key={l.id} delay={260 + i * 40} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 }}>
              <ExercisePic id={ex.id} size={60} />
              <View style={{ flex: 1 }}><Text style={{ color: C.text, fontSize: 16, fontWeight: '700' }}>{ex.name}</Text><Sub>{l.sets.map(s => setText(s, ex.mode === 'hold')).join('   ')}</Sub></View>
            </Enter>
          );
        })}
        <View style={{ height: 14 }} /><Btn title="Done" onPress={onExit} />
      </View>
    </ScrollView>
  );
}
