import React, { useState } from 'react';
import { ScrollView, Text, TextInput } from 'react-native';
import type { Level, Profile } from '../logic/types';
import { exportText, notify } from '../notify';
import { useStore } from '../store';
import { C } from '../theme';
import { Btn, Card, Chip, H2, NumField, Row, Sub, Top } from '../components/ui';

const WHERE = {
  device: 'Stays on this phone.',
  account: 'Saved privately to your Claude account, so it follows you to any device.',
  browser: 'Saved in this browser only.',
};

export function ProfileForm({ initial, onSave, cta }: { initial: Profile; onSave(p: Profile): void; cta: string }) {
  const [p, setP] = useState(initial);
  return (
    <>
      <Card>
        <H2>About you</H2>
        <Sub style={{ marginBottom: 10 }}>{WHERE[useStore().where]} Used to size starting weights and progressions.</Sub>
        <TextInput placeholder="Name (optional)" placeholderTextColor={C.faint} value={p.name} onChangeText={name => setP({ ...p, name })}
          style={{ backgroundColor: C.card2, color: C.text, borderRadius: 10, padding: 10, fontSize: 16, borderWidth: 1, borderColor: C.line, marginBottom: 10 }} />
        <Row style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <NumField label="Body weight" unit="kg" value={p.bodyweightKg} onChange={v => setP({ ...p, bodyweightKg: v ?? 0 })} min={25} max={300} decimals={1} />
          <NumField label="Age" value={p.age ?? undefined} onChange={v => setP({ ...p, age: v ?? null })} min={10} max={110} />
        </Row>
        <Text style={{ color: C.sub, fontSize: 12, fontWeight: '600', marginTop: 12, marginBottom: 6 }}>TRAINING EXPERIENCE</Text>
        <Row style={{ flexWrap: 'wrap' }}>
          {(['beginner', 'intermediate', 'advanced'] as Level[]).map(l => <Chip key={l} label={l[0].toUpperCase() + l.slice(1)} on={p.level === l} onPress={() => setP({ ...p, level: l })} />)}
        </Row>
        <Text style={{ color: C.sub, fontSize: 12, fontWeight: '600', marginTop: 12, marginBottom: 6 }}>3D DEMO FIGURE</Text>
        <Row>
          <Chip label="♂ Male model" on={(p.figure ?? 'male') === 'male'} onPress={() => setP({ ...p, figure: 'male' })} />
          <Chip label="♀ Female model" on={p.figure === 'female'} onPress={() => setP({ ...p, figure: 'female' })} />
        </Row>
        <Sub style={{ marginTop: 8, fontSize: 12 }}>Beginner: under ~6 months of regular training. Effort (RPE) only adjusts loads from intermediate up, because new lifters tend to misjudge it.</Sub>
      </Card>
      <Btn title={cta} onPress={() => onSave(p)} disabled={!p.bodyweightKg} />
    </>
  );
}

export default function ProfileScreen() {
  const store = useStore();
  const exportData = () => exportText('formflow-data.json', JSON.stringify({ profile: store.profile, plan: store.plan, logs: store.logs }, null, 1));
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
      <Top title="Profile" />
      <ProfileForm initial={store.profile} cta="Save profile" onSave={p => { store.setProfile(p); notify('Saved'); }} />
      <Card style={{ marginTop: 16 }}>
        <H2>Your data</H2>
        <Sub>{WHERE[store.where]} Export a copy any time.</Sub>
        <Row style={{ marginTop: 10 }}>
          <Btn title="Export (JSON)" kind="ghost" small onPress={exportData} />
          <Btn title="Erase all" kind="danger" small onPress={() => notify('Erase everything?', 'Schedule, history and profile will be deleted.', [{ text: 'Cancel' }, { text: 'Erase', danger: true, onPress: store.resetAll }])} />
        </Row>
      </Card>
      <Sub style={{ fontSize: 11.5, marginBottom: 8 }}>3D anatomy: BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. Changed for this app: simplified, posed, reproportioned and recoloured.</Sub>
      <Sub style={{ fontSize: 11.5 }}>Suggestions are general guidance based on published training research, not medical advice. Check with a health professional before starting if you have a medical condition, injury or high blood pressure.</Sub>
    </ScrollView>
  );
}
