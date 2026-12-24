// The muscles an exercise works, shown on the app's own anatomical figure from the front and the back.
// The pictures are made from the 3D figure by scripts/figure_images.py, so both always agree.
import React from 'react';
import { Image, Text, View } from 'react-native';
import { byId, MUSCLE_NAMES, type MuscleId } from '../data/exercises';
import { CHART, CHART_ASPECT, POSE } from '../data/figures.generated';
import { useStore } from '../store';
import { C } from '../theme';

const Group = ({ title, color, list }: { title: string; color: string; list: MuscleId[] }) => (
  <View style={{ flex: 1, minWidth: 130 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
      <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: color }} />
      <Text style={{ color: C.text, fontSize: 14, fontWeight: '700' }}>{title}</Text>
    </View>
    {list.map(m => <Text key={m} style={{ color: C.sub, fontSize: 14, lineHeight: 21 }}>{MUSCLE_NAMES[m]}</Text>)}
  </View>
);

export default function MuscleMap({ exerciseId }: { exerciseId: string }) {
  const ex = byId(exerciseId)!;
  const names = (l: MuscleId[]) => l.map(m => MUSCLE_NAMES[m]).join(', ');
  return (
    <View>
      <View style={{ width: '100%', maxWidth: 420, alignSelf: 'center', aspectRatio: CHART_ASPECT }}>
        <Image source={CHART[ex.id]} resizeMode="contain" style={{ width: '100%', height: '100%' }}
          accessibilityLabel={`Body from the front and the back. Main muscles: ${names(ex.primary)}. Helping: ${names(ex.secondary) || 'none'}.`} />
      </View>
      <View style={{ flexDirection: 'row', maxWidth: 420, width: '100%', alignSelf: 'center', marginTop: 4, marginBottom: 14 }}>
        {['Front', 'Back'].map(t => <Text key={t} style={{ flex: 1, textAlign: 'center', color: C.faint, fontSize: 13, fontWeight: '700' }}>{t}</Text>)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {ex.primary.length > 0 ? <Group title="Main muscles" color={C.prime} list={ex.primary} /> : <Text style={{ color: C.sub, fontSize: 14 }}>A resting pose: let every muscle relax.</Text>}
        {ex.secondary.length > 0 && <Group title="Helping muscles" color={C.help} list={ex.secondary} />}
      </View>
    </View>
  );
}

/** a small picture of the figure doing the exercise */
export function ExercisePic({ id, size = 72 }: { id: string; size?: number }) {
  const sex = useStore().profile.figure ?? 'male';
  return (
    <View style={{ width: size, height: size, borderRadius: size > 50 ? 14 : 9, backgroundColor: C.tile, overflow: 'hidden' }}>
      <Image source={POSE[sex][id]} resizeMode="contain" style={{ width: size, height: size }} accessible={false} />
    </View>
  );
}
