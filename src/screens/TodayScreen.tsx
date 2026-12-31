// Today: what to do, how the week is going, and one clear button to start.
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { byId, MUSCLE_NAMES, type MuscleId } from '../data/exercises';
import { amount as say, minutes, restAfter, weekDone } from '../logic/workout';
import BodyMap from '../components/BodyMap';
import { ExercisePic } from '../components/MuscleMap';
import { Btn, Card, DayRow, H2, Row, Sub, Top } from '../components/ui';
import { Enter, Grow, Tap } from '../motion';
import { useStore } from '../store';
import { C, DAYS, isoDate, todayIdx } from '../theme';

export default function TodayScreen({ openExercise, makePlan, programs, goSchedule, startWorkout, day, setDay }: {
  openExercise(id: string): void; makePlan(): void; programs(): void; goSchedule(): void; startWorkout(day: number): void; day: number; setDay(d: number): void;
}) {
  const store = useStore();
  const items = store.plan.filter(p => p.day === day);
  const today = isoDate();
  const week = weekDone(store.plan, store.logs, today);
  const running = store.session?.day === day;
  const doneToday = new Set(store.logs.filter(l => l.date === today).flatMap(l => (l.planned ? [l.exerciseId, l.planned] : [l.exerciseId])));
  const isToday = day === todayIdx();
  const allDone = isToday && items.length > 0 && items.every(it => doneToday.has(it.exerciseId));
  const list = items.map((it, i) => { const ex = byId(it.exerciseId)!; return { ex, sets: it.sets, item: it, rest: restAfter(items, i, ex, store.profile.prefs) }; });

  const work: Partial<Record<MuscleId, number>> = {}; list.forEach(({ ex, sets }) => { ex.primary.forEach(m => { work[m] = (work[m] ?? 0) + sets / 4; }); ex.secondary.forEach(m => { work[m] = (work[m] ?? 0) + sets / 8; }); });

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
      <Top title={isToday ? 'Today' : DAYS[day]}>
        <DayRow labels={DAYS} counts={DAYS.map((_, i) => store.plan.filter(p => p.day === i).length)} done={week.days} day={day} onPick={setDay} />
        {week.goal > 0 && (
          <View style={{ marginTop: 14 }}>
            <Text style={{ color: C.onHead, fontSize: 14, fontWeight: '600', marginBottom: 6 }}>
              {week.done >= week.goal ? 'This week is complete' : `${week.done} of ${week.goal} workouts done this week`}
            </Text>
            <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: week.goal, now: Math.min(week.done, week.goal) }} style={{ height: 8, borderRadius: 4, backgroundColor: C.headTrack, overflow: 'hidden' }}>
              <Grow value={Math.min(1, week.done / week.goal)} color={C.headBar} />
            </View>
          </View>
        )}
      </Top>

      {items.length === 0 ? (
        <Enter key={'rest' + day}>
          <Card>
            <H2>{store.plan.length ? 'Rest day' : 'Start with a plan'}</H2>
            <Sub style={{ marginBottom: 14 }}>{store.plan.length ? `Nothing planned for ${DAYS[day]}. Rest is when muscles recover.` : 'Answer a few questions about your equipment, body and goals, and get a full week with warm-ups.'}</Sub>
            {store.plan.length ? null : <View style={{ marginBottom: 10, gap: 10 }}><Btn title="Build my plan" kind="hero" onPress={makePlan} /><Btn title="Choose a ready-made program" onPress={programs} /></View>}
            <Btn title={store.plan.length ? 'Plan a workout' : 'Choose exercises myself'} onPress={goSchedule} kind="ghost" />
          </Card>
        </Enter>
      ) : (
        <Enter key={'w' + day}>
          <View style={{ backgroundColor: C.stageBg, borderRadius: 20, padding: 18, marginBottom: 12 }}>
            <Row style={{ gap: 14 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.stageText, fontSize: 24, lineHeight: 28, fontWeight: '800', letterSpacing: -0.5 }}>{allDone ? 'Workout done' : `${items.length} exercise${items.length > 1 ? 's' : ''}`}</Text>
                <Text style={{ color: C.stageSub, fontSize: 15, marginTop: 2 }}>About {minutes(list, store.profile.prefs)} min</Text>
                <Text style={{ color: C.stageText, fontSize: 15, lineHeight: 22, marginTop: 10 }}>{[...new Set(list.flatMap(l => l.ex.primary))].slice(0, 4).map(m => MUSCLE_NAMES[m].replace(/ \(.*/, '')).join('\n')}</Text>
              </View>
              <BodyMap plain height={186} levels={work} label="Muscles in this workout" />
            </Row>
            <View style={{ height: 14 }} />
            <Btn title={running ? 'Continue workout' : allDone ? 'Do it again' : 'Start workout'} kind={allDone && !running ? 'ghost' : 'hero'} onPress={() => startWorkout(day)} />
          </View>
        </Enter>
      )}

      {items.map((it, i) => {
        const ex = byId(it.exerciseId)!; const amount = say(it, ex);
        return (
          <Enter key={it.id} delay={Math.min(i + 1, 6) * 40}>
            {it.circuit && items[i - 1]?.circuit !== it.circuit ? <Text style={{ color: C.accent, fontSize: 15, fontWeight: '800', marginTop: 14 }}>Circuit: {it.sets} rounds, one set of each</Text> : null}
            <Tap to={0.985} accessibilityLabel={`${ex.name}, open 3D demo`} onPress={() => openExercise(ex.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
              <ExercisePic id={ex.id} size={76} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>{ex.name}</Text>
                <Text style={{ color: C.sub, fontSize: 15, marginTop: 1 }}>{amount}{it.weightKg ? ` at ${it.weightKg} kg` : ''}{ex.perSide ? ' per side' : ''}</Text>
              </View>
              {isToday && doneToday.has(ex.id)
                ? <Row style={{ gap: 4 }}><Text style={{ color: C.good, fontWeight: '800', fontSize: 15 }}>✓ Done</Text></Row>
                : <Text style={{ color: C.accent, fontWeight: '800', fontSize: 14 }}>3D ›</Text>}
            </Tap>
          </Enter>
        );
      })}
    </ScrollView>
  );
}
