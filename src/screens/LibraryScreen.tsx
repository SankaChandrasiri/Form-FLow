import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { CATEGORY_LABEL, EXERCISES, MUSCLE_NAMES, type Category } from '../data/exercises';
import { C } from '../theme';
import { Chip, H1, Row, Sub } from '../components/ui';
import MuscleMap from '../components/MuscleMap';

const ICON: Record<Category, string> = { gym: '🏋️', calisthenics: '🤸', yoga: '🧘', stretch: '🙆' };

export default function LibraryScreen({ openExercise }: { openExercise(id: string): void }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | 'all'>('all');
  const list = useMemo(() => EXERCISES.filter(e =>
    (cat === 'all' || e.category === cat) &&
    (e.name.toLowerCase().includes(q.toLowerCase()) || e.primary.some(m => MUSCLE_NAMES[m].toLowerCase().includes(q.toLowerCase())))), [q, cat]);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
      <H1>Exercises</H1>
      <Sub>Every exercise has a 3D animated demo you can rotate, slow down and step through.</Sub>
      <TextInput placeholder="Search by name or muscle" placeholderTextColor={C.faint} value={q} onChangeText={setQ}
        style={{ backgroundColor: C.card2, color: C.text, borderRadius: 12, padding: 12, fontSize: 16, borderWidth: 1, borderColor: C.line, marginVertical: 12 }} />
      <Row style={{ flexWrap: 'wrap', marginBottom: 12 }}>
        <Chip label="All" on={cat === 'all'} onPress={() => setCat('all')} />
        {(Object.keys(CATEGORY_LABEL) as Category[]).map(c => <Chip key={c} label={`${ICON[c]} ${CATEGORY_LABEL[c]}`} on={cat === c} onPress={() => setCat(c)} />)}
      </Row>
      {list.map(e => (
        <Pressable key={e.id} onPress={() => openExercise(e.id)}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, marginBottom: 8, borderRadius: 14, backgroundColor: pressed ? C.card2 : C.card, borderWidth: 1, borderColor: C.line })}>
          <View style={{ width: 50, height: 62, borderRadius: 12, backgroundColor: '#eef1f5', alignItems: 'center', justifyContent: 'center' }}>
            <MuscleMap primary={e.primary} secondary={e.secondary} height={56} frontOnly />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.text, fontWeight: '800', fontSize: 15.5 }}>{e.name}</Text>
            <Sub>{ICON[e.category]} {e.primary.map(m => MUSCLE_NAMES[m]).join(', ')}</Sub>
          </View>
          <Text style={{ color: C.accent, fontWeight: '800', fontSize: 12 }}>3D ›</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
