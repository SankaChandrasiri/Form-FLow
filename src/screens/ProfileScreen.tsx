import React, { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import type { Level, Profile } from '../logic/types';
import { exportText, notify } from '../notify';
import { useStore } from '../store';
import { C, THEME_LABEL, themeName, THEMES, type ThemeName } from '../theme';
import { Tap } from '../motion';
import AccountCard from '../components/AccountCard';
import { Btn, Card, Chip, H2, NumField, Row, Sub, Top } from '../components/ui';

const WHERE = {
  device: 'Stays on this phone.',
  cloud: 'Saved in your FormFlow account.',
  account: 'Saved privately to your Claude account, so it follows you to any device.',
  browser: 'Saved in this browser only.',
};

const PRIVACY = {
  device: 'Your name, age, body weight, plan answers (such as equipment, goal and sore areas), schedule and workouts are stored on this phone. They are not sent to the developer. If your phone backs up apps, your own backup may include them.',
  cloud: 'Your email, name, age, body weight, plan answers (such as equipment, goal and sore areas), schedule and workouts are saved on this phone and in FormFlow\'s database at Google Firebase, under your login. Other users cannot see them. Delete your account, above, to remove all of it.',
  account: 'Your name, age, body weight, plan answers (such as equipment, goal and sore areas), schedule and workouts are saved in your private space on claude.ai. The developer does not receive them.',
  browser: 'Your name, age, body weight, plan answers (such as equipment, goal and sore areas), schedule and workouts stay in this browser. The developer never receives them.',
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
          <NumField label="Age" value={p.age ?? undefined} onChange={v => setP({ ...p, age: v ?? null })} min={13} max={110} />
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

export default function ProfileScreen({ openIntro, signIn }: { openIntro(): void; signIn(): void }) {
  const store = useStore();
  const exportData = () => exportText('formflow-data.json', JSON.stringify({ profile: store.profile, plan: store.plan, logs: store.logs }, null, 1));
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
      <Top title="Profile" />
      <AccountCard signIn={signIn} />
      <ProfileForm initial={store.profile} cta="Save profile" onSave={p => { store.setProfile({ ...p, theme: store.profile.theme }); notify('Saved'); }} />
      <View style={{ height: 16 }} />
      <Card>
        <H2>How to use FormFlow</H2>
        <Sub style={{ marginBottom: 12 }}>Six short animated slides about planning, 3D demos, workouts and progress.</Sub>
        <Btn title="Show me how" kind="ghost" onPress={openIntro} />
      </Card>
      <Card>
        <H2>Colour theme</H2>
        {(Object.keys(THEMES) as ThemeName[]).map(k => { const t = THEMES[k], on = k === themeName; return (
          <Tap key={k} to={0.985} accessibilityState={{ selected: on }} onPress={() => store.setProfile({ ...store.profile, theme: k })}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderRadius: 14, paddingHorizontal: 10, marginTop: 6, borderWidth: 2, borderColor: on ? C.accent : 'transparent', backgroundColor: on ? C.card2 : 'transparent' }}>
            <View style={{ width: 62, height: 40, borderRadius: 10, overflow: 'hidden', flexDirection: 'row', borderWidth: 1, borderColor: C.line }}>{[t.head, t.bg, t.accent, t.fill].map((c, i) => <View key={i} style={{ flex: 1, backgroundColor: c }} />)}</View>
            <View style={{ flex: 1 }}><Text style={{ color: C.text, fontSize: 16, fontWeight: '700' }}>{THEME_LABEL[k][0]}</Text><Sub>{THEME_LABEL[k][1]}</Sub></View>
            {on ? <Text style={{ color: C.accent, fontSize: 18, fontWeight: '800' }}>✓</Text> : null}
          </Tap>); })}
      </Card>
      <Card>
        <H2>Your data</H2>
        <Sub>{WHERE[store.where]} Export a copy any time.</Sub>
        <Row style={{ marginTop: 10 }}>
          <Btn title="Export (JSON)" kind="ghost" small onPress={exportData} />
          <Btn title="Erase all" kind="danger" small onPress={() => notify('Erase everything?', 'Schedule, history and profile will be deleted.', [{ text: 'Cancel' }, { text: 'Erase', danger: true, onPress: store.resetAll }])} />
        </Row>
      </Card>
      <Card>
        <H2>Privacy</H2>
        <Sub>{PRIVACY[store.where]} FormFlow has no ads and no tracking, and never sells or shares your data. Erase all, above, deletes everything you entered.</Sub>
      </Card>
      <Card>
        <H2>Health notice</H2>
        <Sub>FormFlow is not a medical device and does not diagnose, treat, cure or prevent any medical condition. Its suggestions are general guidance based on published training research. Ask a doctor or other health professional for medical advice, and before you start if you have a medical condition, an injury or high blood pressure. Stop if you feel pain, dizziness or chest discomfort.</Sub>
      </Card>
      <Sub style={{ fontSize: 11.5, marginBottom: 8 }}>3D anatomy: BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. Changed for this app: simplified, posed, reproportioned and recoloured.</Sub>
    </ScrollView>
  );
}
