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
  const amount = ex.mode === 'hold' ? `${rx.holdSec ?? sg.holdSec} s` : `${rx.reps ?? sg.reps} Reps`;
  const Bullet = ({ t, ok = true }: { t: string; ok?: boolean }) => (
    <Row style={{ alignItems: 'flex-start', marginBottom: 8, backgroundColor: ok ? '#15302a' : '#33191a', borderRadius: 12, padding: 10 }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: ok ? '#22b45a' : C.red, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '900', fontSize: 13 }}>{ok ? '✓' : '✕'}</Text>
      </View>
      <Text style={{ color: C.text, flex: 1, fontSize: 14.5, lineHeight: 20 }}>{t}</Text>
    </Row>
  );
  return (
    <View style={{ flex: 1 }}>
      <Row style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
        <Pressable onPress={onBack} hitSlop={12}><Text style={{ color: C.accent, fontSize: 16, fontWeight: '700' }}>‹ Back</Text></Pressable>
      </Row>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 120 }}>
        <View style={{ backgroundColor: '#1f4fbf', borderRadius: 18, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center', marginBottom: 10 }}>
          <Text style={{ color: '#fff', fontSize: 24, fontWeight: '900', textAlign: 'center' }}>{ex.name}</Text>
          <Text style={{ color: '#e6edff', fontSize: 16, fontWeight: '800' }}>
            {rx.sets} Sets × {amount}{ex.perSide ? ' per side' : ''}{rx.weightKg ? ` · ${rx.weightKg} kg` : ''}
          </Text>
          <Text style={{ color: '#b9c9f2', fontSize: 11.5, marginTop: 2 }}>{plan ? 'From your schedule' : 'Suggested for you'} · {CATEGORY_LABEL[ex.category]} · {ex.equipment}</Text>
        </View>
        <Player3D exerciseId={id} />
        <Sub style={{ marginTop: 6, marginBottom: 12, fontSize: 12 }}>Drag to turn the figure, pinch to zoom · View changes the side · Start / End show the two key positions · Learn pauses at each phase · ♂/♀ changes the model</Sub>

        <Card>
          <H2>Muscles worked</H2>
          <MuscleMap primary={ex.primary} secondary={ex.secondary} height={190} />
          <Sub style={{ marginTop: 8, fontSize: 12 }}>Red = main target · Orange = helping muscles</Sub>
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
