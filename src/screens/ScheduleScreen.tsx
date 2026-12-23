// Weekly schedule: manually add each exercise with weight, sets, reps/hold and effort per weekday.
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { byId } from '../data/exercises';
import type { PlanItem } from '../logic/types';
import { useStore } from '../store';
import { C, DAYS, todayIdx } from '../theme';
import { Btn, Card, DayRow, Row, Sub, Top } from '../components/ui';
import PlanEditor from '../components/PlanEditor';

export default function ScheduleScreen() {
  const store = useStore();
  const [day, setDay] = useState(todayIdx());
  const [editing, setEditing] = useState<{ item?: PlanItem; n: number } | null>(null);
  const items = store.plan.filter(p => p.day === day);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <Top title="Schedule" sub="Enter your own weight, sets and reps, or tap Suggest when adding.">
          <DayRow labels={DAYS} counts={DAYS.map((_, i) => store.plan.filter(p => p.day === i).length)} day={day} onPick={setDay} />
        </Top>
        {items.length === 0 && <Card><Sub>No exercises on {DAYS[day]} yet.</Sub></Card>}
        {items.map(it => {
          const ex = byId(it.exerciseId)!;
          const detail = ex.mode === 'hold' ? `${it.sets} × ${it.holdSec ?? '–'} s` : `${it.sets} sets × ${it.reps ?? '–'} reps`;
          return (
            <Pressable key={it.id} onPress={() => setEditing({ item: it, n: Date.now() })}>
              <Card>
                <Row style={{ justifyContent: 'space-between' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.text, fontSize: 16, fontWeight: '800' }}>{ex.name}</Text>
                    <Sub>{detail}{it.weightKg ? ` · ${it.weightKg} kg` : ''}{it.targetRpe ? ` · RPE ${it.targetRpe}` : ''}</Sub>
                  </View>
                  <Text style={{ color: C.faint, fontSize: 18 }}>›</Text>
                </Row>
              </Card>
            </Pressable>
          );
        })}
        <Btn title={`+ Add exercise to ${DAYS[day]}`} onPress={() => setEditing({ n: Date.now() })} />
      </ScrollView>
      {editing && <PlanEditor key={editing.n} visible onClose={() => setEditing(null)} initial={editing.item} presetDay={day} />}
    </View>
  );
}
