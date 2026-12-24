// "Plan my week": three short pages of questions, then a week the person can change before using it.
import React, { useMemo, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { byId, MUSCLE_NAMES, type MuscleId } from '../data/exercises';
import { DEFAULT_PREFS, FOCUS, GEAR, GOALS, makePlan, PLACE_GEAR, swap, toItems, warmupFor, type Gear, type Plan } from '../logic/planner';
import type { Level, Prefs, Profile } from '../logic/types';
import { ExercisePic } from '../components/MuscleMap';
import { Btn, Card, Chip, H2, NumField, Row, Sub } from '../components/ui';
import { Enter, Grow, Tap } from '../motion';
import { notify } from '../notify';
import { useStore } from '../store';
import { C, DAYS, uid } from '../theme';

const PLACES: [Prefs['place'], string, string][] = [['gym', 'Gym', 'Machines, bars and weights'], ['home', 'Home', 'What you have at home'], ['outdoor', 'Park', 'Bars outdoors, or just space'], ['anywhere', 'Anywhere', 'No equipment at all']];
const STYLES: [string, string][] = [['gym', 'Weights'], ['calisthenics', 'Bodyweight'], ['yoga', 'Yoga'], ['stretch', 'Stretching']];
const SORE: [string, string][] = [['knees', 'Knees'], ['back', 'Lower back'], ['shoulders', 'Shoulders'], ['wrists', 'Wrists']];
const flip = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter(y => y !== x) : [...l, x]);

const Q = ({ t, sub, children }: { t: string; sub?: string; children: React.ReactNode }) => (
  <View style={{ marginBottom: 24 }}>
    <Text style={{ color: C.text, fontSize: 19, fontWeight: '800', letterSpacing: -0.3 }}>{t}</Text>
    {sub ? <Sub style={{ marginTop: 2 }}>{sub}</Sub> : null}
    <View style={{ marginTop: 10 }}>{children}</View>
  </View>
);
const Wrap = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
const Pick = ({ on, t, sub, onPress, half }: { on: boolean; t: string; sub: string; onPress(): void; half?: boolean }) => (
  <Tap onPress={onPress} accessibilityState={{ selected: on }} style={{ width: half ? '48.5%' : '100%', minHeight: 64, borderRadius: 14, padding: 12, justifyContent: 'center', borderWidth: 2, borderColor: on ? C.accent : C.line, backgroundColor: on ? C.card2 : C.card }}>
    <Text style={{ color: C.text, fontSize: 16, fontWeight: '800' }}>{t}</Text><Sub>{sub}</Sub>
  </Tap>
);

export default function PlanMaker({ onExit, openExercise }: { onExit(day?: number): void; openExercise(id: string): void }) {
  const store = useStore();
  const [prof, setProf] = useState<Profile>(store.profile);
  const [p, setP] = useState<Prefs>({ ...DEFAULT_PREFS, ...store.profile.prefs });
  const [step, setStep] = useState(0);
  const [plan, setPlan] = useState<Plan | null>(null);
  const seed = useRef(1); const seen = useRef<Record<string, string[]>>({}); const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const top = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const set = (x: Partial<Prefs>) => setP(o => ({ ...o, ...x }));
  const goPlace = (place: Prefs['place']) => set({ place, gear: PLACE_GEAR[place], maxKg: place === 'gym' ? undefined : p.maxKg, styles: place === 'gym' ? [...new Set(['gym', ...p.styles])] : place === 'home' ? p.styles : [...new Set(['calisthenics', ...p.styles.filter(s => s !== 'gym')])] });
  const build = () => { seen.current = {}; setPlan(makePlan(prof, p, store.logs, seed.current)); setStep(3); top(); };
  const change = (d: number, m: number) => {
    if (!plan) return; const key = `${d}.${m}`, old = plan.days[d].moves[m].exerciseId; const skip = (seen.current[key] ??= []); skip.push(old);
    let next = swap(plan, d, m, prof, p, store.logs, skip);
    if (!next) { seen.current[key] = [old]; next = swap(plan, d, m, prof, p, store.logs, [old]); }
    if (!next) { notify('Nothing else fits', 'No other exercise matches this place in the plan and your equipment.'); return; }
    setPlan({ ...plan, days: plan.days.map((x, i) => (i === d ? { ...x, moves: x.moves.map((y, k) => (k === m ? next! : y)) } : x)) });
  };
  const remove = (d: number, m: number) => plan && setPlan({ ...plan, days: plan.days.map((x, i) => (i === d ? { ...x, moves: x.moves.filter((_, k) => k !== m) } : x)) });
  const use = () => {
    if (!plan) return; const items = toItems(plan, uid), done = (replace: boolean) => { store.applyPlan({ ...prof, prefs: p }, items, replace); onExit(plan.days[0].day); };
    if (!store.plan.length) { done(true); return; }
    notify('You already have a schedule', 'Replace it with this plan, or keep it and add this one?', [{ text: 'Cancel' }, { text: 'Add to it', onPress: () => done(false) }, { text: 'Replace', danger: true, onPress: () => done(true) }]);
  };
  const free = p.gear.includes('dumbbell') || p.gear.includes('kettlebell');
  const ok = step === 0 || (step === 1 ? p.days.length > 0 && p.styles.length > 0 : prof.bodyweightKg > 0);
  const muscles = useMemo(() => plan && (['chest', 'lats', 'frontDelt', 'biceps', 'triceps', 'abs', 'glutes', 'quads', 'hamstrings', 'calves'] as MuscleId[]).map(m => [m, Math.round((plan.sets[m] ?? 0) * 2) / 2] as const), [plan]);
  const titles = ['Where do you train?', 'What do you want?', 'About your body', 'Your week'];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ backgroundColor: C.head, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Tap onPress={() => { if (step) { setStep(step - 1); top(); } else onExit(); }} style={{ minHeight: 44, minWidth: 64, justifyContent: 'center' }}><Text style={{ color: C.onHead, fontSize: 16, fontWeight: '700' }}>‹ {step === 3 ? 'Answers' : 'Back'}</Text></Tap>
          <Tap onPress={() => onExit()} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: C.onHead, fontSize: 16, fontWeight: '700' }}>Close</Text></Tap>
        </Row>
        <Text accessibilityRole="header" style={{ color: C.onHead, fontSize: 28, fontWeight: '800', letterSpacing: -0.6 }}>{titles[step]}</Text>
        <View style={{ height: 6, borderRadius: 3, marginTop: 10, backgroundColor: C.head === C.bg ? C.card2 : '#ffffff33', overflow: 'hidden' }}><Grow value={(step + 1) / 4} color={C.head === C.bg ? C.accent : C.onHead} radius={3} /></View>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 130 }} keyboardShouldPersistTaps="handled">
        <Enter key={step} x={20} y={0}>
          {step === 0 && <>
            <Q t="Place"><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{PLACES.map(([k, t, s]) => <Pick key={k} half on={p.place === k} t={t} sub={s} onPress={() => goPlace(k)} />)}</View></Q>
            <Q t="Equipment you can use" sub="Tap everything you have. Only exercises you can do will be chosen.">
              <Wrap>{(Object.keys(GEAR) as Gear[]).map(g => <Chip key={g} label={GEAR[g]} on={p.gear.includes(g)} onPress={() => set({ gear: flip(p.gear, g) })} />)}</Wrap>
              {!p.gear.length ? <Sub style={{ marginTop: 10 }}>Nothing chosen: the plan uses only your body weight.</Sub> : null}
            </Q>
            {free && p.place !== 'gym' ? <Q t="Heaviest dumbbell or kettlebell" sub="The weight of one. Leave it empty if there is no limit."><Row><NumField label="kg" value={p.maxKg} onChange={v => set({ maxKg: v || undefined })} max={100} decimals={1} /></Row></Q> : null}
            <Q t="Noise"><Wrap><Chip label="Jumping is fine" on={!p.quiet} onPress={() => set({ quiet: false })} /><Chip label="No jumping" on={!!p.quiet} onPress={() => set({ quiet: true })} /></Wrap></Q>
          </>}
          {step === 1 && <>
            <Q t="Main goal"><View style={{ gap: 8 }}>{(Object.keys(GOALS) as Prefs['goal'][]).map(g => <Pick key={g} on={p.goal === g} t={GOALS[g][0]} sub={GOALS[g][1]} onPress={() => set({ goal: g })} />)}</View></Q>
            <Q t="Training days" sub="Two or more days work better than one."><View style={{ flexDirection: 'row', gap: 6 }}>{DAYS.map((d, i) => { const on = p.days.includes(i); return <Tap key={d} accessibilityState={{ selected: on }} onPress={() => set({ days: on || p.days.length < 6 ? flip(p.days, i) : p.days })} style={{ flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.sel : C.card2 }}><Text style={{ color: on ? C.onSel : C.sub, fontSize: 13, fontWeight: '700' }}>{d}</Text></Tap>; })}</View></Q>
            <Q t="Time for one session"><Wrap>{[20, 30, 45, 60].map(m => <Chip key={m} label={`${m} min`} on={p.minutes === m} onPress={() => set({ minutes: m })} />)}</Wrap></Q>
            <Q t="What you enjoy" sub="Pick one or more."><Wrap>{STYLES.map(([k, t]) => <Chip key={k} label={t} on={p.styles.includes(k)} onPress={() => set({ styles: flip(p.styles, k) })} />)}</Wrap></Q>
            <Q t="Train more (optional)" sub="Up to two areas."><Wrap>{Object.keys(FOCUS).map(f => <Chip key={f} label={f} on={p.focus.includes(f)} onPress={() => set({ focus: p.focus.includes(f) ? flip(p.focus, f) : [...p.focus, f].slice(-2) })} />)}</Wrap></Q>
          </>}
          {step === 2 && <>
            <Q t="Weight and age" sub="Used for safe starting weights."><Row style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}><NumField label="Body weight" unit="kg" value={prof.bodyweightKg || undefined} onChange={v => setProf({ ...prof, bodyweightKg: v ?? 0 })} max={300} decimals={1} /><NumField label="Age" value={prof.age ?? undefined} onChange={v => setProf({ ...prof, age: v ?? null })} max={110} /></Row></Q>
            <Q t="Training experience" sub="Beginner means under about 6 months of regular training."><Wrap>{(['beginner', 'intermediate', 'advanced'] as Level[]).map(l => <Chip key={l} label={l[0].toUpperCase() + l.slice(1)} on={prof.level === l} onPress={() => setProf({ ...prof, level: l })} />)}</Wrap></Q>
            <Q t="Sex (optional)" sub="Only used to start a little lighter for women."><Wrap><Chip label="Female" on={prof.sex === 'female'} onPress={() => setProf({ ...prof, sex: 'female' })} /><Chip label="Male" on={prof.sex === 'male'} onPress={() => setProf({ ...prof, sex: 'male' })} /><Chip label="Rather not say" on={!prof.sex} onPress={() => setProf({ ...prof, sex: undefined })} /></Wrap></Q>
            <Q t="Sore or sensitive areas" sub="Exercises that load these hard are left out."><Wrap>{SORE.map(([k, t]) => <Chip key={k} label={t} on={p.sore.includes(k)} onPress={() => set({ sore: flip(p.sore, k) })} />)}</Wrap></Q>
            <Sub>Ask a doctor first if you are pregnant, have a heart condition, high blood pressure or an injury, or had surgery recently.</Sub>
          </>}
          {step === 3 && plan && <>
            <Text style={{ color: C.text, fontSize: 16, lineHeight: 23, marginBottom: 14 }}>{GOALS[p.goal][0]}, {plan.days.length} {plan.days.length === 1 ? 'day' : 'days'} a week. Tap an exercise to see it in 3D, or swap what you do not like.</Text>
            {plan.notes.map(n => <View key={n} style={{ borderRadius: 14, backgroundColor: C.card2, padding: 12, marginBottom: 10 }}><Text style={{ color: C.text, fontSize: 14.5, lineHeight: 20 }}>{n}</Text></View>)}
            {plan.days.map((d, di) => {
              const warm = warmupFor(d.moves.map(m => m.exerciseId), prof, p.sore, p.quiet, p.minutes);
              return (
                <Card key={di}>
                  <Text style={{ color: C.accent, fontSize: 14, fontWeight: '800' }}>{DAYS[d.day]} · about {d.minutes} min</Text>
                  <H2>{d.title}</H2>
                  {warm.length ? <Sub style={{ marginBottom: 4 }}>Warm-up: {warm.map(w => byId(w.exerciseId)!.name.toLowerCase()).join(', ')}</Sub> : null}
                  {d.moves.map((m, mi) => {
                    const ex = byId(m.exerciseId)!;
                    return (
                      <View key={m.exerciseId} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line }}>
                        <Tap to={0.985} accessibilityLabel={`${ex.name}, open 3D demo`} onPress={() => openExercise(ex.id)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                          <ExercisePic id={ex.id} size={64} />
                          <View style={{ flex: 1 }}>
                            <Text style={{ color: C.text, fontSize: 16, fontWeight: '700' }}>{ex.name}</Text>
                            <Text style={{ color: C.text, fontSize: 14 }}>{m.sets} × {ex.mode === 'hold' ? `${m.holdSec} s` : m.reps}{m.weightKg ? ` at ${m.weightKg} kg` : ''}{ex.perSide ? ' per side' : ''}</Text>
                            <Sub>{m.why}</Sub>
                          </View>
                        </Tap>
                        <View style={{ gap: 2 }}>
                          <Tap accessibilityLabel={`Swap ${ex.name}`} onPress={() => change(di, mi)} style={{ minHeight: 44, minWidth: 60, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card2 }}><Text style={{ color: C.accent, fontWeight: '800', fontSize: 14 }}>Swap</Text></Tap>
                          {d.moves.length > 1 ? <Tap accessibilityLabel={`Remove ${ex.name}`} onPress={() => remove(di, mi)} style={{ minHeight: 32, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.sub, fontWeight: '600', fontSize: 13 }}>Remove</Text></Tap> : null}
                        </View>
                      </View>
                    );
                  })}
                </Card>
              );
            })}
            {p.goal !== 'mobility' && muscles ? <Card>
              <H2>Sets per muscle each week</H2>
              <Sub style={{ marginBottom: 8 }}>{p.goal === 'muscle' ? 'About 10 a week is a good aim for growth. ' : ''}Helping muscles count as half a set.</Sub>
              {muscles.map(([m, n]) => <Row key={m} style={{ minHeight: 26 }}><Text style={{ color: C.text, fontSize: 14, width: 120 }}>{MUSCLE_NAMES[m].replace(/ \(.*/, '')}</Text><View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: C.card2, overflow: 'hidden' }}><Grow value={Math.min(1, n / 20)} color={C.accent} /></View><Text style={{ color: C.text, fontSize: 14, fontWeight: '700', width: 36, textAlign: 'right' }}>{n}</Text></Row>)}
            </Card> : null}
            <Btn title="Shuffle: show me another week" kind="ghost" onPress={() => { seed.current++; build(); }} />
            <Sub style={{ marginTop: 14 }}>The plan is made on your phone from your answers and published training guidelines. It works without internet and sends nothing anywhere. First weights are cautious estimates: change them if they feel wrong.</Sub>
          </>}
        </Enter>
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line }}>
        <Btn title={step === 3 ? 'Use this plan' : step === 2 ? 'Build my week' : 'Next'} disabled={!ok} onPress={() => { if (step === 3) use(); else if (step === 2) build(); else { setStep(step + 1); top(); } }} />
      </View>
    </View>
  );
}
