// "Swap": other exercises for the same muscles that fit the person's level, equipment and sore areas.
import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { byId, MUSCLE_NAMES } from '../data/exercises';
import type { PlanItem } from '../logic/types';
import { swapOptions } from '../logic/swap';
import { Enter, Tap } from '../motion';
import { useStore } from '../store';
import { C } from '../theme';
import { ExercisePic } from './MuscleMap';
import Sheet from './Sheet';
import { Chip, Row, Sub } from './ui';

export default function SwapSheet({ item, inDay, ask, onPick, onClose }: { item: PlanItem; inDay: string[]; /** ask whether it is for today or for good */ ask?: boolean; onPick(id: string, always: boolean): void; onClose(): void }) {
  const { profile, logs } = useStore(), [always, setAlways] = useState(false), ex = byId(item.exerciseId)!;
  const list = useMemo(() => swapOptions(ex.id, profile, logs, inDay), [ex.id]);
  return (
    <Sheet title={`Swap ${ex.name}`} sub="These train the same muscles and fit your profile." onClose={onClose}>
      {ask ? <Row style={{ marginBottom: 14 }}><Chip label="Only today" on={!always} onPress={() => setAlways(false)} /><Chip label="Every week" on={always} onPress={() => setAlways(true)} /></Row> : null}
      {list.map((e, i) => (
        <Enter key={e.id} delay={i * 30}>
          <Tap to={0.985} accessibilityLabel={`Use ${e.name}`} onPress={() => onPick(e.id, always || !ask)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 9, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <ExercisePic id={e.id} size={66} />
            <View style={{ flex: 1 }}><Text style={{ color: C.text, fontSize: 16.5, fontWeight: '700' }}>{e.name}</Text><Sub>{e.primary.slice(0, 2).map(m => MUSCLE_NAMES[m].replace(/ \(.*/, '')).join(', ')} · {e.equipment}</Sub></View>
            <Text style={{ color: C.accent, fontWeight: '800', fontSize: 15 }}>Use</Text>
          </Tap>
        </Enter>
      ))}
      {!list.length ? <Sub>Nothing else fits your equipment, level and sore areas. You can change those in Schedule, Make a new plan.</Sub> : null}
    </Sheet>
  );
}
