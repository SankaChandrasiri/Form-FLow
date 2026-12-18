// Weekly schedule: manually add each exercise with weight, sets, reps/hold and effort per weekday.
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { byId } from '../data/exercises';
import type { PlanItem } from '../logic/types';
import { useStore } from '../store';
import { C, DAYS, todayIdx } from '../theme';
import { Btn, Card, H1, Row, Sub } from '../components/ui';
import PlanEditor from '../components/PlanEditor';

export default function ScheduleScreen() {
  const store = useStore();
  const [day, setDay] = useState(todayIdx());
  const [editing, setEditing] = useState<{ item?: PlanItem; n: number } | null>(null);
  const items = store.plan.filter(p => p.day === day);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <H1>Schedule</H1>
        <Sub>Your weekly plan. Enter your own weight, sets and reps; tap ✦ Suggest when adding for a recommendation.</Sub>
        <Row style={{ marginVertical: 14, justifyContent: 'space-between' }}>
          {DAYS.map((d, i) => {
            const n = store.plan.filter(p => p.day === i).length;
            return (
              <Pressable key={d} onPress={() => setDay(i)} style={{ alignItems: 'center', paddingVertical: 8, width: 44, borderRadius: 12, backgroundColor: i === day ? C.accentDark : C.card2 }}>
                <Text style={{ color: i === day ? '#fff' : C.sub, fontWeight: '800', fontSize: 13 }}>{d}</Text>
                <Text style={{ color: i === day ? '#cfeee6' : C.faint, fontSize: 11 }}>{n || '–'}</Text>
              </Pressable>
            );
          })}
        </Row>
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
