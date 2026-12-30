// Ready-made programs: a list with filters, then one program with its days, sizes and what was changed for this person.
import React, { useMemo, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import BodyMap from '../components/BodyMap';
import { ExercisePic } from '../components/MuscleMap';
import { Btn, Card, Chip, H2, Row, Sub } from '../components/ui';
import { byId, type MuscleId } from '../data/exercises';
import { PROGRAMS, type Program, type Size } from '../data/programs';
import { build, firstSize, gearOf, programById, recommend, SIZES, sizesOf, toPlan } from '../logic/programs';
import { amount } from '../logic/workout';
import { Enter, Tap } from '../motion';
import { notify } from '../notify';
import { useStore } from '../store';
import { C, DAYS, uid } from '../theme';

const LEVEL = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
const FILTERS: [string, (p: Program) => boolean][] = [['All', () => true], ['Film style', p => p.group === 'film'], ['Gym', p => p.place === 'gym'], ['Dumbbells', p => p.place === 'dumbbells'], ['No equipment', p => p.place === 'none'], ['Bodyweight', p => p.place === 'none' || p.place === 'bar'], ['Short', p => p.group === 'short' || p.group === 'focus'], ['Gentle', p => p.group === 'gentle'], ['Beginner', p => p.level === 'beginner']];
const covers = (p: Program) => [...new Set(p.days.flatMap(d => d.blocks.flatMap(b => ('circuit' in b ? b.circuit : [b]).map(m => m.id))))];

const Head = ({ title, sub, back, onBack, onClose }: { title: string; sub: string; back: string; onBack(): void; onClose?(): void }) => (
  <View style={{ backgroundColor: C.head, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14 }}>
    <Row style={{ justifyContent: 'space-between' }}>
      <Tap onPress={onBack} style={{ minHeight: 44, minWidth: 64, justifyContent: 'center' }}><Text style={{ color: C.onHead, fontSize: 16, fontWeight: '700' }}>‹ {back}</Text></Tap>
      {onClose ? <Tap onPress={onClose} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: C.onHead, fontSize: 16, fontWeight: '700' }}>Close</Text></Tap> : null}
    </Row>
    <Text accessibilityRole="header" style={{ color: C.onHead, fontSize: 28, fontWeight: '800', letterSpacing: -0.6 }}>{title}</Text>
    <Text style={{ color: C.headSub, fontSize: 15, marginTop: 2 }}>{sub}</Text>
  </View>
);

export default function ProgramsScreen({ open, setOpen, onExit, openExercise }: { open: string | null; setOpen(id: string | null): void; onExit(day?: number): void; openExercise(id: string): void }) {
  const { profile } = useStore(), [f, setF] = useState(0), p = programById(open ?? undefined);
  const best = useMemo(() => recommend(profile), [profile]);
  const rows = best.filter(FILTERS[f][1]);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1, display: p ? 'none' : 'flex' }}>
        <Head title="Programs" sub={`${best.length} ready-made plans, best matches first`} back="Back" onBack={() => onExit()} />
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>{FILTERS.map(([t], i) => <Chip key={t} label={t} on={i === f} onPress={() => setF(i)} />)}</View>
          {rows.map((x, i) => (
            <Enter key={f + x.id} delay={Math.min(i, 6) * 35}>
              <Tap to={0.985} accessibilityLabel={`${x.name}, ${LEVEL[x.level]}, ${x.week.length} days a week`} onPress={() => setOpen(x.id)} style={{ backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 14, marginBottom: 12 }}>
                {i === 0 && f === 0 ? <Text style={{ color: C.accent, fontSize: 13.5, fontWeight: '800', marginBottom: 4 }}>Suggested for you</Text> : null}
                <Text style={{ color: C.text, fontSize: 19, fontWeight: '800', letterSpacing: -0.3 }}>{x.name}</Text>
                <Text style={{ color: C.text, fontSize: 15, lineHeight: 21, marginTop: 1 }}>{x.line}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginVertical: 10 }}>{covers(x).slice(0, 4).map(id => <ExercisePic key={id} id={id} size={66} />)}</View>
                <Sub>{[LEVEL[x.level], `${x.week.length} days a week`, x.place === 'gym' ? 'gym' : gearOf(x).slice(0, 2).join(', ') || 'no equipment'].join('  ·  ')}</Sub>
              </Tap>
            </Enter>
          ))}
          <Sub style={{ marginTop: 6 }}>Programs are general fitness information, not medical advice. Ask a doctor first if you have a heart, metabolic or kidney condition, are pregnant, or get chest pain or fainting.</Sub>
        </ScrollView>
      </View>
      {p ? <Detail key={p.id} p={p} onBack={() => setOpen(null)} onExit={onExit} openExercise={openExercise} /> : null}
    </View>
  );
}

function Detail({ p, onBack, onExit, openExercise }: { p: Program; onBack(): void; onExit(day?: number): void; openExercise(id: string): void }) {
  const store = useStore(), [size, setSize] = useState<Size>(firstSize(p, store.profile)), [fit, setFit] = useState(true), [week, setWeek] = useState(p.week);
  const tag = useRef('-' + uid().slice(-6)).current;
  const b = useMemo(() => build(p, size, store.profile, store.logs, week, fit, tag), [p, size, store.profile, store.logs, week, fit]);
  const work: Partial<Record<MuscleId, number>> = {}; b.days.forEach(d => d.items.forEach(it => { const e = byId(it.exerciseId)!; e.primary.forEach(m => { work[m] = (work[m] ?? 0) + it.sets / 8; }); e.secondary.forEach(m => { work[m] = (work[m] ?? 0) + it.sets / 16; }); }));
  const need = p.week.length, n = week.length, same = p.days.every(d => d === p.days[0]);
  const flip = (d: number) => setWeek(w => (w.includes(d) ? w.filter(x => x !== d) : [...w, d]).sort((x, y) => x - y));
  const add = () => {
    const items = toPlan(b, uid), save = (replace: boolean) => { store.applyPlan(store.profile, items, replace); onExit(b.days[0].day); };
    const ask = () => (store.plan.length ? notify('You already have a schedule', 'Replace it with this program, or keep it and add this one?', [{ text: 'Cancel' }, { text: 'Add to it', onPress: () => save(false) }, { text: 'Replace', danger: true, onPress: () => save(true) }]) : save(true));
    // asked every time and not stored
    const check = () => notify('Before a hard program', 'Does any of this fit you?\n\n• No regular exercise in the last three months\n• A heart, metabolic or kidney disease\n• Chest pain, fainting or unusual breathlessness\n• Pregnancy', [{ text: 'No, none' , onPress: ask }, { text: 'Yes, or not sure', onPress: () => notify('Start with something easier', 'Please ask a doctor before hard training if you have a condition or symptoms. If you are only out of practice, begin with Get moving or Full body for a few weeks.') }]);
    if (size !== 'full' && p.hard) check(); else if (p.hard) notify('This is the hardest version', `About ${b.reps.toLocaleString('en')} repetitions in one session. Too much too soon can seriously damage muscles. Choose it only if you already finish Standard well.`, [{ text: 'Go back' }, { text: 'I am ready', onPress: check }]); else ask();
  };
  return (
    <View style={{ flex: 1 }}>
      <Head title={p.name} sub={`${LEVEL[p.level]}, ${need} days a week, about ${Math.max(...b.days.map(d => d.minutes), 5)} min`} back="Programs" onBack={onBack} onClose={() => onExit()} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <Row style={{ alignItems: 'center', gap: 14, marginBottom: 16 }}>
          <View style={{ flex: 1 }}><Text style={{ color: C.text, fontSize: 16, lineHeight: 23 }}>{p.about}</Text></View>
          <View style={{ backgroundColor: C.stageBg, borderRadius: 16, padding: 8 }}><BodyMap plain height={150} levels={work} label="Muscles this program trains" /></View>
        </Row>
        <Text style={{ color: C.text, fontSize: 15.5, lineHeight: 22 }}><Text style={{ fontWeight: '800' }}>For: </Text>{p.who}</Text>
        <Text style={{ color: C.text, fontSize: 15.5, lineHeight: 22, marginTop: 6 }}><Text style={{ fontWeight: '800' }}>You need: </Text>{gearOf(p).join(', ') || 'no equipment'}.</Text>
        <Text style={{ color: C.text, fontSize: 15.5, lineHeight: 22, marginTop: 6 }}><Text style={{ fontWeight: '800' }}>Getting better: </Text>{p.progress}</Text>

        <View style={{ marginTop: 20 }}><H2>Version</H2></View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {sizesOf(p).map(z => { const on = z === size, x = build(p, z, store.profile, store.logs, week.length ? week : p.week, fit); return (
            <Tap key={z} accessibilityState={{ selected: on }} onPress={() => setSize(z)} style={{ flex: 1, borderRadius: 14, padding: 10, minHeight: 62, borderWidth: 2, borderColor: on ? C.accent : C.line, backgroundColor: on ? C.card2 : C.card }}>
              <Text style={{ color: C.text, fontSize: 16, fontWeight: '800' }}>{SIZES[z]}</Text>
              <Sub>{p.peak ? `${x.reps.toLocaleString('en')} reps` : p.rounds && !p.days[0].blocks[1] ? `${p.rounds[z]} round${p.rounds[z] > 1 ? 's' : ''}` : `${x.days[0]?.items.reduce((a, it) => a + it.sets, 0) ?? 0} sets a day`}</Sub>
            </Tap>); })}
        </View>
        {p.hard ? <View style={{ borderRadius: 14, padding: 12, marginTop: 12, backgroundColor: C.badBg }}><Text style={{ color: C.text, fontSize: 14.5, lineHeight: 21 }}>Hard program. Begin with Starter, even if you are fit, and leave two days between sessions. Severe pain, swelling, weakness or dark urine afterwards is not normal soreness: get medical care the same day.</Text></View> : null}
        {p.group === 'film' ? <Sub style={{ marginTop: 10 }}>Film roles come with full-time coaching and months of preparation, so do not expect the same look. FormFlow is not connected with any actor, film or trainer.</Sub> : null}

        <View style={{ marginTop: 20 }}><H2>Your days</H2></View>
        <View style={{ flexDirection: 'row', gap: 6 }}>{DAYS.map((d, i) => { const on = week.includes(i); return <Tap key={d} accessibilityState={{ selected: on }} onPress={() => flip(i)} style={{ flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.sel : C.card2 }}><Text style={{ color: on ? C.onSel : C.sub, fontSize: 13, fontWeight: '700' }}>{d}</Text></Tap>; })}</View>
        {n !== need ? <Sub style={{ marginTop: 8 }}>{n === 0 ? 'Choose at least one day.' : n < need && !same ? `This program has ${need} different sessions. With ${n} day${n > 1 ? 's' : ''}, only the first ${n} ${n > 1 ? 'are' : 'is'} used.` : `The program was planned for ${need} days a week.`}</Sub> : null}

        <View style={{ marginTop: 20 }}><H2>Fit it to me</H2></View>
        <View style={{ flexDirection: 'row', gap: 8 }}><Chip label="Change what does not fit" on={fit} onPress={() => setFit(true)} /><Chip label="Keep the original" on={!fit} onPress={() => setFit(false)} /></View>
        {b.changes.length ? <View style={{ borderRadius: 14, padding: 12, marginTop: 10, backgroundColor: C.card2 }}>
          <Text style={{ color: C.text, fontSize: 15, fontWeight: '700', marginBottom: 2 }}>{size === 'starter' ? 'Changed for Starter, your level or your equipment' : 'Changed for your level, equipment or sore areas'}</Text>
          {b.changes.map(x => <Text key={x.from} style={{ color: C.text, fontSize: 14.5, lineHeight: 22 }}>{byId(x.from)!.name} → {x.to ? byId(x.to)!.name : 'left out'}</Text>)}
        </View> : null}

        <View style={{ height: 20 }} />
        {b.days.map((d, di) => (same && di ? null : (
          <Card key={di}>
            <Text style={{ color: C.accent, fontSize: 14, fontWeight: '800' }}>{(same ? b.days.map(x => DAYS[x.day]).join(', ') : DAYS[d.day])} · about {d.minutes} min</Text>
            <H2>{d.title}</H2>
            {d.items.map((it, i) => {
              const ex = byId(it.exerciseId)!, first = it.circuit && d.items[i - 1]?.circuit !== it.circuit;
              return (
                <View key={i}>
                  {first ? <Text style={{ color: C.text, fontSize: 14.5, fontWeight: '800', marginTop: i ? 12 : 4 }}>{it.sets} round{it.sets > 1 ? 's' : ''}, one set of each{it.roundRest ? `, then rest ${it.roundRest} s` : ''}</Text> : null}
                  <Tap to={0.985} accessibilityLabel={`${ex.name}, open 3D demo`} onPress={() => openExercise(ex.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderTopWidth: i && !first ? 1 : 0, borderTopColor: C.line }}>
                    <ExercisePic id={ex.id} size={58} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: C.text, fontSize: 16, fontWeight: '700' }}>{ex.name}</Text>
                      <Sub>{it.circuit && !it.repsList ? (it.holdSec ? `${it.holdSec} s` : `${it.reps} reps`) : amount(it, ex)}{it.weightKg ? ` at ${it.weightKg} kg` : ''}{ex.perSide ? ' per side' : ''}</Sub>
                    </View>
                    <Text style={{ color: C.accent, fontWeight: '800', fontSize: 14 }}>3D ›</Text>
                  </Tap>
                </View>
              );
            })}
          </Card>)))}
        <Sub>A warm-up is added when you start. First weights are cautious guesses: change them if they feel wrong.</Sub>
      </ScrollView>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line }}><Btn kind="hero" title="Add to my schedule" disabled={!n} onPress={add} /></View>
    </View>
  );
}
