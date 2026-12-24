// The body from the front and the back on a dark stage. Each muscle glows from pale (little) through orange to red (a lot).
// One grey body picture with see-through layers on top, rendered from the app's own figure (tools/figure/chart_render.py).
import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { MuscleId } from '../data/exercises';
import { CHART, PINS } from '../data/figures.generated';
import { useStore } from '../store';

export const STAGE = { bg: '#0f1b3a', edge: '#0a1229', text: '#ffffff', sub: '#a9b7dc', line: '#26365f', chip: '#1c2b54' };
const LOW = '#f0a47c', HIGH = '#e2402f', NONE = '#cfd6e4';
const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const blend = (a: string, b: string, t: number) => '#' + hex(a).map((x, i) => Math.round(x + (hex(b)[i] - x) * t).toString(16).padStart(2, '0')).join('');
/** the colour a muscle gets for a level from 0 to 1 */
export const heatColor = (v: number) => (v <= 0 ? NONE : v < 0.5 ? blend(NONE, LOW, 0.35 + v * 1.3) : blend(LOW, HIGH, (v - 0.5) * 2));

export default function BodyMap({ levels, picked, onPick, label, height, plain }: {
  levels: Partial<Record<MuscleId, number>>; picked?: MuscleId | null; onPick?(m: MuscleId | null): void; label: string; height?: number; /** no dark card around it */ plain?: boolean;
}) {
  const sex = useStore().profile.figure ?? 'male', at = PINS[sex], [one, shape] = at._, pics = CHART[sex];
  const [w, setW] = useState(0);
  const ids = (Object.keys(levels) as MuscleId[]).filter(m => levels[m]! > 0 && pics[m + '1']);
  const tap = (x: number, y: number) => {
    let best: MuscleId | null = null, d0 = 0.085;
    for (const m in at) { if (m === '_') continue; const [back, px, py] = at[m]; for (const q of [px, 1 - px]) { const d = Math.hypot((back ? 1 - one + q * one : q * one) - x / w, (py - (y * shape) / w) / shape); if (d < d0) { d0 = d; best = m as MuscleId; } } }
    onPick?.(best === picked ? null : best);
  };
  const full = { position: 'absolute' as const, width: '100%' as const, height: '100%' as const };
  const body = (
    <Pressable disabled={!onPick} accessibilityRole="image" accessibilityLabel={label} onLayout={e => setW(e.nativeEvent.layout.width)} onPress={e => tap(e.nativeEvent.locationX, e.nativeEvent.locationY)}
      style={height ? { height, aspectRatio: shape, alignSelf: 'center' } : { width: '100%', maxWidth: 400, alignSelf: 'center', aspectRatio: shape }}>
      <View pointerEvents="none" style={full}>
        <Image source={pics.body} resizeMode="contain" style={[full, picked ? { opacity: 0.55 } : null]} />
        {ids.map(m => { const v = Math.min(1, levels[m]!), dim = picked && picked !== m ? 0.25 : 1; return (
          <React.Fragment key={m}>
            <Image source={pics[m + '2']} resizeMode="contain" style={[full, { opacity: Math.min(1, 0.35 + v * 1.3) * dim }]} />
            {v > 0.5 ? <Image source={pics[m + '1']} resizeMode="contain" style={[full, { opacity: (v - 0.5) * 2 * dim }]} /> : null}
          </React.Fragment>); })}
        {picked && !levels[picked] && pics[picked + '2'] ? <Image source={pics[picked + '2']} resizeMode="contain" style={[full, { opacity: 0.35 }]} /> : null}
      </View>
    </Pressable>
  );
  if (plain) return body;
  return (
    <View style={{ backgroundColor: STAGE.bg, borderRadius: 20, overflow: 'hidden', paddingTop: 18, paddingBottom: 12, paddingHorizontal: 12 }}>
      <Svg style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs><RadialGradient id="g" cx="50%" cy="40%" rx="75%" ry="62%"><Stop offset="0" stopColor="#2b4688" /><Stop offset="0.55" stopColor="#172750" /><Stop offset="1" stopColor={STAGE.edge} /></RadialGradient>
          <RadialGradient id="f" cx="50%" cy="50%" rx="50%" ry="50%"><Stop offset="0" stopColor="#000" stopOpacity="0.45" /><Stop offset="1" stopColor="#000" stopOpacity="0" /></RadialGradient></Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#g)" /><Ellipse cx="27" cy="91" rx="19" ry="2.4" fill="url(#f)" /><Ellipse cx="73" cy="91" rx="19" ry="2.4" fill="url(#f)" />
      </Svg>
      {body}
      <View style={{ flexDirection: 'row', maxWidth: 400, width: '100%', alignSelf: 'center', marginTop: 6 }}>
        {['Front', 'Back'].map(t => <Text key={t} style={{ flex: 1, textAlign: 'center', color: STAGE.sub, fontSize: 13, fontWeight: '600' }}>{t}</Text>)}
      </View>
    </View>
  );
}
