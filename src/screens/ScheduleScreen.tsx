// Weekly schedule: manually add each exercise with weight, sets, reps/hold and effort per weekday.
import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { byId, MUSCLE_NAMES } from '../data/exercises';
import type { PlanItem } from '../logic/types';
import SwapSheet from '../components/SwapSheet';
import { swapItem } from '../logic/swap';
import { amount as say, timed } from '../logic/workout';
import { useStore } from '../store';
import { C, DAYS } from '../theme';
import { Btn, Card, DayRow, H2, Row, Sub, Top } from '../components/ui';
import { ExercisePic } from '../components/MuscleMap';
import PlanEditor from '../components/PlanEditor';

const detail = (it: PlanItem) => {
  const ex = byId(it.exerciseId)!;
  const amount = it.repsList || timed(ex, it) ? say(it, ex) : `${it.sets} sets × ${it.reps ?? '–'} reps`;
  return `${amount}${it.weightKg ? ` · ${it.weightKg} kg` : ''}${it.targetRpe ? ` · RPE ${it.targetRpe}` : ''}`;
};

export default function ScheduleScreen({ openExercise, makePlan, programs, day, setDay }: { openExercise(id: string): void; makePlan(): void; programs(): void; day: number; setDay(d: number): void }) {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const store = useStore();
  const [editing, setEditing] = useState<{ item?: PlanItem; n: number } | null>(null);
  const [swap, setSwap] = useState<PlanItem | null>(null);
  const items = store.plan.filter(p => p.day === day);

  const maker = store.plan.length ? (
    <Card style={{ marginTop: 16 }}>
      <H2>Change the whole plan</H2>
      <View style={{ gap: 8, marginTop: 4 }}><Btn title="Ready-made programs" kind="ghost" onPress={programs} /><Btn title="Make a new plan" kind="ghost" onPress={makePlan} /></View>
    </Card>
  ) : (
    <Card style={{ borderColor: C.accent }}>
      <H2>Plan my week</H2>
      <Sub style={{ marginBottom: 12 }}>Tell the app where you train, what equipment you have and what you want. It builds the week for you.</Sub>
      <View style={{ gap: 8 }}><Btn title="Build my plan" onPress={makePlan} /><Btn title="Choose a ready-made program" kind="ghost" onPress={programs} /></View>
    </Card>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <Top title="Schedule" sub={`${DAYS[day]}: ${items.length ? `${items.length} exercise${items.length > 1 ? 's' : ''}` : 'rest day'}`}>
          <DayRow labels={DAYS} counts={DAYS.map((_, i) => store.plan.filter(p => p.day === i).length)} day={day} onPick={setDay} />
        </Top>
        {store.plan.length ? null : maker}
        {items.length === 0 && <Card><Sub>No exercises on {DAYS[day]} yet.</Sub></Card>}
        {items.map(it => {
          const ex = byId(it.exerciseId)!;
          return (
            <Card key={it.id}>
              {it.circuit ? <Text style={{ color: C.accent, fontSize: 13, fontWeight: '800', marginBottom: 6 }}>Circuit, {it.sets} rounds</Text> : null}
              <Row style={{ gap: 12 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={`${ex.name}, open 3D demo`} onPress={() => openExercise(ex.id)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <ExercisePic id={ex.id} size={88} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.text, fontSize: 16, fontWeight: '800' }}>{ex.name}</Text>
                    <Text style={{ color: C.text, fontSize: 14, marginTop: 1 }}>{detail(it)}</Text>
                    <Sub>{ex.primary.map(m => MUSCLE_NAMES[m]).join(', ')}</Sub>
                  </View>
                </Pressable>
                </Row>
              <Row style={{ marginTop: 10 }}><Btn title="Edit" kind="ghost" small onPress={() => setEditing({ item: it, n: Date.now() })} /><Btn title="Swap" kind="ghost" small onPress={() => setSwap(it)} /></Row>
            </Card>
          );
        })}
        <Btn title={`+ Add exercise to ${DAYS[day]}`} onPress={() => setEditing({ n: Date.now() })} />
        {store.plan.length ? maker : null}
        {store.plan.length > 0 && (
          <Card style={{ marginTop: 16 }}>
            <H2>Whole week</H2>
            {DAYS.map((d, i) => {
              const list = store.plan.filter(p => p.day === i);
              return (
                <Pressable key={d} accessibilityRole="button" onPress={() => { setDay(i); scroll.current?.scrollTo({ y: 0, animated: true }); }}
                  style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, minHeight: 44, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                  <Text style={{ width: 38, color: i === day ? C.accent : C.text, fontWeight: '800', fontSize: 14, lineHeight: 22 }}>{d}</Text>
                  <View style={{ flex: 1, gap: 8 }}>
                    {list.length === 0 && <Sub style={{ lineHeight: 22 }}>Rest</Sub>}
                    {list.map(it => (
                      <View key={it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <ExercisePic id={it.exerciseId} size={40} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: C.text, fontSize: 14, fontWeight: '600' }}>{byId(it.exerciseId)!.name}</Text>
                          <Sub>{detail(it)}</Sub>
                        </View>
                      </View>
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </Card>
        )}
      </ScrollView>
      {swap ? <SwapSheet item={swap} inDay={items.map(o => o.exerciseId)} onClose={() => setSwap(null)} onPick={id => { store.upsertPlan(swapItem(swap, byId(id)!, store.profile, store.logs)); setSwap(null); }} /> : null}
      {editing && <PlanEditor key={editing.n} visible onClose={() => setEditing(null)} initial={editing.item} presetDay={day} />}
    </View>
  );
}
