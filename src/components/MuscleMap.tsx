// The muscles an exercise works. Tap a name, or the body, to see one muscle on its own.
import React, { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { byId, MUSCLE_NAMES, type MuscleId } from '../data/exercises';
import { POSE } from '../data/figures.generated';
import { Tap } from '../motion';
import { useStore } from '../store';
import { C } from '../theme';
import BodyMap, { heatColor } from './BodyMap';

export default function MuscleMap({ exerciseId }: { exerciseId: string }) {
  const ex = byId(exerciseId)!, [one, setOne] = useState<MuscleId | null>(null);
  const names = (l: MuscleId[]) => l.map(m => MUSCLE_NAMES[m]).join(', '), all = [...ex.primary, ...ex.secondary];
  const levels = Object.fromEntries([...ex.secondary.map(m => [m, 0.5]), ...ex.primary.map(m => [m, 1])]);
  const group = (title: string, list: MuscleId[], v: number) => (
    <View style={{ marginTop: 14 }}>
      <Text style={{ color: C.sub, fontSize: 14, fontWeight: '600', marginBottom: 8 }}>{title}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {list.map(m => { const on = one === m; return (
          <Tap key={m} accessibilityState={{ selected: on }} onPress={() => setOne(on ? null : m)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 14, borderRadius: 22, backgroundColor: on ? C.sel : C.card2 }}>
            <View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: heatColor(v) }} />
            <Text style={{ color: on ? C.onSel : C.text, fontSize: 15, fontWeight: '700' }}>{MUSCLE_NAMES[m].replace(/ \(.*/, "")}</Text>
          </Tap>); })}
      </View>
    </View>
  );
  return (
    <View>
      <BodyMap levels={levels} picked={one} onPick={m => setOne(m && all.includes(m) ? m : null)} label={`Body from the front and the back. Main muscles: ${names(ex.primary)}. Helping: ${names(ex.secondary) || 'none'}.`} />
      {ex.primary.length ? group('Main muscles', ex.primary, 1) : <Text style={{ color: C.sub, fontSize: 15, marginTop: 14 }}>A resting pose: let every muscle relax.</Text>}
      {ex.secondary.length ? group('Helping muscles', ex.secondary, 0.5) : null}
    </View>
  );
}

/** a small picture of the figure doing the exercise */
export function ExercisePic({ id, size = 72, plain }: { id: string; size?: number; /** no tile behind it */ plain?: boolean }) {
  const sex = useStore().profile.figure ?? 'male';
  return (
    <View style={{ width: size, height: size, borderRadius: size > 50 ? 14 : 9, backgroundColor: plain ? 'transparent' : C.tile, overflow: 'hidden' }}>
      <Image source={POSE[sex][id]} resizeMode="contain" style={{ width: size, height: size }} accessible={false} />
    </View>
  );
}
