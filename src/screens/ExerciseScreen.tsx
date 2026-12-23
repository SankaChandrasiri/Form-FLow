// One exercise: 3D animated explanation, muscles, technique cues, mistakes, suggestion and history.
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { byId, CATEGORY_LABEL } from '../data/exercises';
import { suggest } from '../logic/suggest';
import { useStore } from '../store';
import { C } from '../theme';
import { Btn, Card, H2, Row, Sub } from '../components/ui';
import Player3D from '../components/Player3D';
import PlanEditor from '../components/PlanEditor';
import MuscleMap from '../components/MuscleMap';

export default function ExerciseScreen({ id, onBack }: { id: string; onBack(): void }) {
  const ex = byId(id)!;
  const store = useStore();
  const [adding, setAdding] = useState(0);
  const hist = store.history(id);
  const sg = suggest(ex, store.profile, hist);
  const plan = store.plan.find(p => p.exerciseId === id);
  const rx = plan ?? sg;
  const amount = ex.mode === 'hold' ? `${rx.holdSec ?? sg.holdSec} s` : `${rx.reps ?? sg.reps} reps`;
  const Bullet = ({ t, ok = true }: { t: string; ok?: boolean }) => (
    <Row style={{ alignItems: 'flex-start', marginBottom: 8, backgroundColor: ok ? C.goodBg : C.badBg, borderRadius: 12, padding: 10 }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: ok ? C.good : C.red, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: C.card, fontWeight: '900', fontSize: 13 }}>{ok ? '✓' : '✕'}</Text>
      </View>
      <Text style={{ color: C.text, flex: 1, fontSize: 14.5, lineHeight: 20 }}>{t}</Text>
    </Row>
  );
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <View style={{ backgroundColor: C.head, marginHorizontal: -16, marginTop: -16, paddingHorizontal: 16, paddingBottom: 14 }}>
          <Pressable onPress={onBack} hitSlop={12} style={{ paddingVertical: 12, alignSelf: 'flex-start' }}><Text style={{ color: C.head === C.bg ? C.accent : C.onHead, fontSize: 16, fontWeight: '700' }}>‹ Back</Text></Pressable>
          <Text style={{ color: C.onHead, fontSize: 28, fontWeight: '800', letterSpacing: -0.6, lineHeight: 32 }}>{ex.name}</Text>
          <Text style={{ color: C.onHead, fontSize: 17, fontWeight: '700', marginTop: 4 }}>
            {rx.sets} sets × {amount}{ex.perSide ? ' per side' : ''}{rx.weightKg ? ` · ${rx.weightKg} kg` : ''}
          </Text>
          <Text style={{ color: C.headSub, fontSize: 13, marginTop: 2 }}>{plan ? 'From your schedule' : 'Suggested for you'} · {CATEGORY_LABEL[ex.category]} · {ex.equipment}</Text>
        </View>
        <View style={{ marginHorizontal: -16 }}><Player3D exerciseId={id} /></View>
        <Sub style={{ marginTop: 6, marginBottom: 12, fontSize: 12 }}>Drag to turn the figure, pinch to zoom · View changes the side · Start / End show the two key positions · Learn pauses at each phase · ♂/♀ changes the model</Sub>

        <Card>
          <H2>Muscles worked</H2>
          <MuscleMap primary={ex.primary} secondary={ex.secondary} height={190} />
          <Sub style={{ marginTop: 8, fontSize: 12 }}>Strong orange = main target · Pale orange = helping muscles</Sub>
        </Card>
        <Card>
          <H2>How to do it</H2>
          {ex.cues.map(c => <Bullet key={c} t={c} />)}
        </Card>
        <Card>
          <H2>Common mistakes</H2>
          {ex.mistakes.map(c => <Bullet key={c} t={c} ok={false} />)}
          {ex.safety ? <Text style={{ color: C.amber, marginTop: 6, fontSize: 13.5 }}>⚠ {ex.safety}</Text> : null}
          {(ex.easier || ex.harder) ? <Sub style={{ marginTop: 8 }}>{ex.easier ? `Easier: ${ex.easier}. ` : ''}{ex.harder ? `Harder: ${ex.harder}.` : ''}</Sub> : null}
          {!ex.verified ? <Sub style={{ marginTop: 8, fontSize: 11.5 }}>Cues follow standard coaching practice; have a qualified coach check your form if unsure.</Sub> : null}
        </Card>
        <Card>
          <H2>Suggested next session</H2>
          <Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>
            {sg.sets} × {ex.mode === 'hold' ? `${sg.holdSec} s` : `${sg.reps} reps`}{sg.weightKg ? ` @ ${sg.weightKg} kg` : ''}
          </Text>
          <Sub>{sg.reason}</Sub>
          {sg.warning ? <Text style={{ color: C.amber, marginTop: 4 }}>⚠ {sg.warning}</Text> : null}
        </Card>
        {hist.length > 0 && (
          <Card>
            <H2>History</H2>
            {hist.slice(0, 8).map(l => (
              <Row key={l.id} style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
                <Sub>{l.date}</Sub>
                <Text style={{ color: C.text, fontSize: 13.5 }}>
                  {l.sets.map(s => ex.mode === 'hold' ? `${s.holdSec}s` : `${s.weightKg ? s.weightKg + '×' : ''}${s.reps}`).join('  ')}
                </Text>
              </Row>
            ))}
          </Card>
        )}
        <Btn title="+ Add to my schedule" onPress={() => setAdding(Date.now())} />
      </ScrollView>
      {adding ? <PlanEditor key={adding} visible presetExercise={id} onClose={() => setAdding(0)} /> : null}
    </View>
  );
}
