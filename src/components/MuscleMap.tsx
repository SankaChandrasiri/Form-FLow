// The muscles an exercise works, shown on the app's own anatomical figure from the front and the back.
// The pictures are made from the 3D figure by scripts/figure_images.py, so both always agree.
import React from 'react';
import { Image, Text, View } from 'react-native';
import { byId, MUSCLE_NAMES, type MuscleId } from '../data/exercises';
import { CHART, PINS, POSE } from '../data/figures.generated';
import { useStore } from '../store';
import { C } from '../theme';

type Pin = { m: MuscleId; n: number; main: boolean };
const Dot = ({ n, main, size = 20 }: { n: number; main: boolean; size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: main ? '#8f2208' : '#ffffff', borderWidth: 1.5, borderColor: main ? '#ffffff' : '#8f2208' }}>
    <Text style={{ color: main ? '#ffffff' : '#8f2208', fontSize: size * .58, lineHeight: size * .8, fontWeight: '800' }}>{n}</Text>
  </View>
);
const Group = ({ title, color, list }: { title: string; color: string; list: Pin[] }) => (
  <View style={{ flex: 1, minWidth: 140 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
      <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: color }} />
      <Text style={{ color: C.text, fontSize: 14, fontWeight: '700' }}>{title}</Text>
    </View>
    {list.map(p => <View key={p.m} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 27 }}><Dot n={p.n} main={p.main} /><Text style={{ color: C.text, fontSize: 14, flex: 1 }}>{MUSCLE_NAMES[p.m]}</Text></View>)}
  </View>
);

/** numbers sit on the muscle: main muscles on the right side of the body, helping muscles on the left */
export default function MuscleMap({ exerciseId }: { exerciseId: string }) {
  const ex = byId(exerciseId)!, sex = useStore().profile.figure ?? 'male', at = PINS[sex], [one, shape] = at._;
  const pins: Pin[] = [...ex.primary, ...ex.secondary].map((m, i) => ({ m, n: i + 1, main: i < ex.primary.length }));
  // places as fractions of the picture's width; pins that would overlap are pushed apart
  const spots = pins.filter(p => at[p.m]).map(p => { const q = at[p.m], x = p.main ? q[1] : 1 - q[1]; return { ...p, x: q[0] ? 1 - one + x * one : x * one, y: q[2] / shape }; });
  for (let k = 0; k < 8; k++) spots.forEach((a, i) => spots.slice(i + 1).forEach(b => {
    const dx = b.x - a.x || .001, dy = b.y - a.y, d = Math.hypot(dx, dy), need = .068; if (d >= need) return;
    const f = (need - d) / 2 / d; a.x -= dx * f; b.x += dx * f; a.y -= dy * f; b.y += dy * f;
  }));
  const names = (l: MuscleId[]) => l.map(m => MUSCLE_NAMES[m]).join(', ');
  return (
    <View>
      <View style={{ width: '100%', maxWidth: 460, alignSelf: 'center', aspectRatio: shape }}>
        {['body', ...ex.secondary.map(m => m + '2'), ...ex.primary.map(m => m + '1')].map((k, i) => (
          <Image key={k} source={CHART[sex][k]} resizeMode="contain" style={{ position: 'absolute', width: '100%', height: '100%' }} accessible={!i}
            accessibilityLabel={i ? undefined : `Body from the front and the back. Main muscles: ${names(ex.primary)}. Helping: ${names(ex.secondary) || 'none'}.`} />
        ))}
        {spots.map(p => <View key={p.m} pointerEvents="none" style={{ position: 'absolute', left: `${100 * p.x}%`, top: `${100 * p.y * shape}%`, marginLeft: -10, marginTop: -10 }}><Dot n={p.n} main={p.main} /></View>)}
      </View>
      <View style={{ flexDirection: 'row', maxWidth: 460, width: '100%', alignSelf: 'center', marginTop: 4, marginBottom: 14 }}>
        {['Front', 'Back'].map(t => <Text key={t} style={{ flex: 1, textAlign: 'center', color: C.faint, fontSize: 13, fontWeight: '700' }}>{t}</Text>)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {ex.primary.length > 0 ? <Group title="Main muscles" color={C.prime} list={pins.filter(p => p.main)} /> : <Text style={{ color: C.sub, fontSize: 14 }}>A resting pose: let every muscle relax.</Text>}
        {ex.secondary.length > 0 && <Group title="Helping muscles" color={C.help} list={pins.filter(p => !p.main)} />}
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
