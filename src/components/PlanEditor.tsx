// Add or edit a scheduled exercise: weight, sets, reps / hold, effort and weekdays — entered manually,
// with a one-tap suggestion from the user's own history.
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { byId, CATEGORY_LABEL, EXERCISES, type Category } from '../data/exercises';
import { sanityWarning, suggest } from '../logic/suggest';
import type { PlanItem } from '../logic/types';
import { useStore } from '../store';
import { C, DAYS, uid } from '../theme';
import { ExercisePic } from './MuscleMap';
import { Btn, Chip, H2, NumField, Row, Sub } from './ui';

export default function PlanEditor({ visible, onClose, initial, presetExercise, presetDay }: {
  visible: boolean; onClose(): void; initial?: PlanItem; presetExercise?: string; presetDay?: number;
}) {
  const store = useStore();
  const [exerciseId, setEx] = useState(initial?.exerciseId ?? presetExercise ?? '');
  const [days, setDays] = useState<number[]>(initial ? [initial.day] : [presetDay ?? 0]);
  const ex = byId(exerciseId);
  const [sets, setSets] = useState<number | undefined>(initial?.sets ?? ex?.defaultSets ?? 3);
  const [reps, setReps] = useState<number | undefined>(initial?.reps ?? ex?.defaultReps);
  const [hold, setHold] = useState<number | undefined>(initial?.holdSec ?? ex?.defaultHold);
  const [weight, setWeight] = useState<number | undefined>(initial?.weightKg);
  const [rpe, setRpe] = useState<number | undefined>(initial?.targetRpe);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [reason, setReason] = useState('');

  const pick = (id: string) => {
    const e = byId(id)!; setEx(id); setSets(e.defaultSets); setReps(e.defaultReps); setHold(e.defaultHold); setWeight(undefined); setReason('');
  };
  const list = useMemo(() => EXERCISES.filter(e => (cat === 'all' || e.category === cat) && e.name.toLowerCase().includes(q.toLowerCase())), [q, cat]);
  const warning = ex ? sanityWarning(ex, weight, store.profile) : undefined;

  const autofill = () => {
    if (!ex) return;
    const sg = suggest(ex, store.profile, store.history(ex.id), { sets, reps, holdSec: hold, targetRpe: rpe });
    setSets(sg.sets); setReps(sg.reps ?? reps); setHold(sg.holdSec ?? hold); if (sg.weightKg !== undefined) setWeight(sg.weightKg); setRpe(sg.targetRpe ?? rpe);
    setReason(sg.reason);
  };

  const save = () => {
    if (!ex || !sets || days.length === 0) return;
    days.forEach((d, i) => store.upsertPlan({
      id: initial && i === 0 ? initial.id : uid(), exerciseId: ex.id, day: d, sets,
      reps: ex.mode === 'hold' ? undefined : reps, holdSec: ex.mode === 'hold' ? hold : undefined,
      weightKg: weight, targetRpe: rpe,
    }));
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <Row style={{ justifyContent: 'space-between', padding: 16, paddingTop: 22 }}>
          <H2>{initial ? 'Edit exercise' : 'Add to schedule'}</H2>
          <Pressable onPress={onClose}><Text style={{ color: C.sub, fontSize: 16 }}>Cancel</Text></Pressable>
        </Row>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 14 }} keyboardShouldPersistTaps="handled">
          {!ex ? (
            <>
              <TextInput placeholder="Search exercises" placeholderTextColor={C.faint} value={q} onChangeText={setQ}
                style={{ backgroundColor: C.card2, color: C.text, borderRadius: 12, padding: 12, fontSize: 16, borderWidth: 1, borderColor: C.line }} />
              <Row style={{ flexWrap: 'wrap' }}>
                <Chip label="All" on={cat === 'all'} onPress={() => setCat('all')} />
                {(Object.keys(CATEGORY_LABEL) as Category[]).map(c => <Chip key={c} label={CATEGORY_LABEL[c]} on={cat === c} onPress={() => setCat(c)} />)}
              </Row>
              {list.map(e => (
                <Pressable key={e.id} onPress={() => pick(e.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line }}>
                  <ExercisePic id={e.id} size={64} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.text, fontWeight: '700', fontSize: 15 }}>{e.name}</Text>
                    <Sub>{CATEGORY_LABEL[e.category]} · {e.equipment}</Sub>
                  </View>
                </Pressable>
              ))}
            </>
          ) : (
            <>
              <Pressable onPress={() => !initial && !presetExercise && setEx('')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <ExercisePic id={ex.id} size={88} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.text, fontSize: 20, fontWeight: '800' }}>{ex.name}</Text>
                  <Sub>{CATEGORY_LABEL[ex.category]} · {ex.equipment}{!initial && !presetExercise ? '  ·  change' : ''}</Sub>
                </View>
              </Pressable>

              <View>
                <Text style={{ color: C.sub, fontSize: 12, fontWeight: '600', marginBottom: 6 }}>DAYS {initial ? '' : '(pick one or more)'}</Text>
                <Row style={{ flexWrap: 'wrap' }}>
                  {DAYS.map((d, i) => (
                    <Chip key={d} label={d} on={days.includes(i)} onPress={() => setDays(initial ? [i] : days.includes(i) ? days.filter(x => x !== i) : [...days, i])} />
                  ))}
                </Row>
              </View>

              <Row style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
                {ex.mode !== 'hold' && <NumField label={ex.mode === 'weighted' ? 'Weight' : 'Added weight'} unit="kg" value={weight} onChange={setWeight} step={ex.region === 'lower' ? 2.5 : 1} max={500} decimals={1} />}
                <NumField label="Sets" value={sets} onChange={setSets} min={1} max={20} />
              </Row>
              <Row style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
                {ex.mode === 'hold'
                  ? <NumField label={`Hold${ex.perSide ? ' per side' : ''}`} unit="s" value={hold} onChange={setHold} step={5} min={5} max={600} />
                  : <NumField label={`Reps${ex.perSide ? ' per side' : ''}`} value={reps} onChange={setReps} min={1} max={100} />}
                <NumField label="Effort (RPE 1–10)" value={rpe} onChange={setRpe} min={1} max={10} step={0.5} decimals={1} />
              </Row>
              <Sub>Sets = how many times you repeat the exercise (e.g. 3 sets of 10 reps). Effort: 10 = nothing left, 8 = 2 reps left, 7 = 3 left.</Sub>

              {warning ? <Text style={{ color: C.amber, fontSize: 13.5 }}>⚠ {warning}</Text> : null}
              <Btn title="✦ Suggest weight & intensity for me" kind="ghost" onPress={autofill} />
              {reason ? <Text style={{ color: C.accent, fontSize: 13.5, lineHeight: 19 }}>{reason}</Text> : null}
              <Btn title={initial ? 'Save changes' : `Add to ${days.length} day${days.length === 1 ? '' : 's'}`} onPress={save} disabled={!sets || days.length === 0} />
              {initial ? <Btn title="Remove from schedule" kind="danger" onPress={() => { store.removePlan(initial.id); onClose(); }} /> : null}
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
