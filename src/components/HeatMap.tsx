// Muscle heat map: what was trained lately, what was missed, and what to do about it.
import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { byId, EXERCISES, MUSCLE_NAMES, type MuscleId } from '../data/exercises';
import { agoText, daysAgo, FULL, heatOf, loads, type Period } from '../logic/heat';
import { allowed, DEFAULT_PREFS } from '../logic/planner';
import { Enter, Grow, Tap } from '../motion';
import { useStore } from '../store';
import { C, isoDate } from '../theme';
import BodyMap, { heatColor } from './BodyMap';
import { ExercisePic } from './MuscleMap';
import { Sub } from './ui';

const TABS: [Period, string][] = [[3, '3 days'], [7, '7 days'], [30, '30 days']];
const short = (m: MuscleId) => MUSCLE_NAMES[m].replace(/ \(.*/, '');
const num = (n: number) => String(+n.toFixed(1));

export default function HeatMap({ openExercise }: { openExercise(id: string): void }) {
  const { logs, profile } = useStore(), [days, setDays] = useState<Period>(7), [one, setOne] = useState<MuscleId | null>(null), [all, setAll] = useState(false);
  const today = isoDate(), L = useMemo(() => loads(logs, today, days), [logs, today, days]);
  const ids = Object.keys(MUSCLE_NAMES) as MuscleId[], trained = ids.filter(m => L[m]?.sets).sort((a, b) => L[b]!.sets - L[a]!.sets), missed = ids.filter(m => !L[m]?.sets);
  const levels = Object.fromEntries(trained.map(m => [m, heatOf(L[m]!.sets, days)]));
  const ideas = useMemo(() => (one ? EXERCISES.filter(e => e.primary[0] === one && allowed(e, profile, profile.prefs ?? { ...DEFAULT_PREFS, gear: ['dumbbell'] })).slice(0, 3) : []), [one, profile]);
  const list = all ? [...trained, ...missed] : trained.slice(0, 6), sel = one ? L[one] : undefined;
  return (
    <View style={{ marginBottom: 16 }}>
      <View style={{ flexDirection: 'row', backgroundColor: C.card2, borderRadius: 14, padding: 4, marginBottom: 12 }}>
        {TABS.map(([d, t]) => { const on = d === days; return <Tap key={d} accessibilityState={{ selected: on }} onPress={() => setDays(d)} style={{ flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.card : 'transparent' }}><Text style={{ color: on ? C.text : C.sub, fontSize: 15, fontWeight: '700' }}>{t}</Text></Tap>; })}
      </View>
      <BodyMap levels={levels} picked={one} onPick={setOne} label={`Muscle heat map for the last ${days} days. Most trained: ${trained.slice(0, 3).map(short).join(', ') || 'nothing yet'}.`} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
        <Text style={{ color: C.sub, fontSize: 13 }}>Not trained</Text>
        <View style={{ flex: 1, height: 10, borderRadius: 5, overflow: 'hidden', flexDirection: 'row' }}>{Array.from({ length: 24 }, (_, i) => <View key={i} style={{ flex: 1, backgroundColor: heatColor(i / 23) }} />)}</View>
        <Text style={{ color: C.sub, fontSize: 13 }}>{FULL[days]}+ sets</Text>
      </View>

      {one ? (
        <Enter key={one} y={8} ms={220} style={{ marginTop: 14, borderRadius: 16, padding: 16, backgroundColor: C.stageBg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, color: C.stageText, fontSize: 20, fontWeight: '800' }}>{short(one)}</Text>
            <Tap accessibilityLabel="Close" onPress={() => setOne(null)} style={{ width: 44, height: 44, marginRight: -10, marginTop: -8, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.stageSub, fontSize: 22 }}>×</Text></Tap>
          </View>
          <Text style={{ color: C.stageSub, fontSize: 15, lineHeight: 21 }}>{sel?.sets ? `${num(sel.sets)} sets in ${days} days. ` : `Not trained in the last ${days} days. `}{sel?.last ? `Last trained ${agoText(daysAgo(sel.last, today))}.` : ''}</Text>
          {(sel?.from.length ? sel.from.slice(0, 3).map(f => byId(f.id)!) : ideas).map((e, i) => (
            <Tap key={e.id} onPress={() => openExercise(e.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: i ? 8 : 12 }}>
              <ExercisePic id={e.id} size={48} /><Text style={{ flex: 1, color: C.stageText, fontSize: 15, fontWeight: '700' }}>{e.name}</Text>
              <Text style={{ color: C.stageSub, fontSize: 14 }}>{sel?.from.length ? `${num(sel.from[i].sets)} sets` : 'Try it'}</Text>
            </Tap>
          ))}
        </Enter>
      ) : <Sub style={{ marginTop: 10 }}>{trained.length ? 'Tap a muscle to see what trained it.' : 'Finish a workout and the muscles you trained light up here.'}</Sub>}

      {trained.length ? (
        <View style={{ marginTop: 18 }}>
          <Text style={{ color: C.text, fontSize: 19, fontWeight: '800', letterSpacing: -0.3 }}>{trained.length} of {ids.length} muscles trained</Text>
          <Sub style={{ marginBottom: 8 }}>About 10 sets a week per muscle is a good aim for growth. Helping muscles count as half a set.</Sub>
          {list.map(m => { const s = L[m]?.sets ?? 0, v = heatOf(s, days); return (
            <Tap key={m} to={0.99} onPress={() => setOne(one === m ? null : m)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
              <Text style={{ width: 112, color: C.text, fontSize: 15, fontWeight: one === m ? '800' : '600' }}>{short(m)}</Text>
              <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: C.card2, overflow: 'hidden' }}><Grow value={v} color={heatColor(Math.max(0.3, v))} radius={5} /></View>
              <Text style={{ width: 34, textAlign: 'right', color: s ? C.text : C.faint, fontSize: 15, fontWeight: '700' }}>{num(s)}</Text>
            </Tap>); })}
          {trained.length + missed.length > 6 ? <Tap onPress={() => setAll(!all)} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ color: C.accent, fontSize: 15, fontWeight: '700' }}>{all ? 'Show fewer' : `Show all ${ids.length} muscles`}</Text></Tap> : null}
        </View>
      ) : null}
    </View>
  );
}
