// Search and filter the whole library. Used by the Exercises screen and the schedule's "add" sheet.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { CATEGORY_LABEL, EXERCISES, MUSCLE_NAMES, type Category, type Exercise, type MuscleId } from '../data/exercises';
import { EQUIP_LABEL, LEVEL_LABEL, search, type Equip } from '../logic/search';
import { C } from '../theme';
import { ExercisePic } from './MuscleMap';
import { Btn, Chip, Row, Sub } from './ui';

/** short names for the filter row */
const AREAS: [string, MuscleId[]][] = [
  ['Chest', ['chest']], ['Back', ['lats', 'upperBack', 'traps', 'lowerBack']], ['Shoulders', ['frontDelt', 'sideDelt', 'rearDelt']],
  ['Arms', ['biceps', 'triceps', 'forearms']], ['Core', ['abs', 'obliques']], ['Glutes', ['glutes', 'hipFlexors', 'adductors']], ['Legs', ['quads', 'hamstrings', 'adductors', 'calves']],
];

const Line = ({ children }: { children: React.ReactNode }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>{children}</ScrollView>
);

const Item = React.memo(function Item({ e, onPick, go }: { e: Exercise; onPick(id: string): void; go: string }) {
  return (
    <Pressable onPress={() => onPick(e.id)} accessibilityRole="button" accessibilityLabel={`${e.name}. ${e.equipment}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, marginBottom: 8, borderRadius: 14, backgroundColor: pressed ? C.card2 : C.card, borderWidth: 1, borderColor: C.line })}>
      <ExercisePic id={e.id} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.text, fontWeight: '800', fontSize: 16.5 }}>{e.name}</Text>
        <Sub>{e.primary.map(m => MUSCLE_NAMES[m]).join(', ') || 'Rest and recovery'}</Sub>
        <Text style={{ color: C.faint, fontSize: 13.5, marginTop: 1 }}>{e.equipment}{e.level ? ` · ${LEVEL_LABEL[e.level]}` : ''}</Text>
      </View>
      <Text style={{ color: C.accent, fontWeight: '800', fontSize: 13 }}>{go}</Text>
    </Pressable>
  );
});

/** filters and scroll position, kept while an exercise is open so going back returns to the same place */
const FRESH = { q: '', cat: 'all' as Category | 'all', area: '', equip: '' as Equip | '', y: 0 };
let last = { ...FRESH };

export default function ExerciseList({ onPick, header, go = '3D ›', remember }: { onPick(id: string): void; header?: React.ReactElement; go?: string; remember?: boolean }) {
  const from = useRef(remember ? last : FRESH).current, ref = useRef<FlatList<Exercise>>(null), back = useRef(from.y);
  const [q, setQ] = useState(from.q);
  const [cat, setCat] = useState(from.cat);
  const [area, setArea] = useState(from.area);
  const [equip, setEquip] = useState(from.equip);
  useEffect(() => { if (remember) last = { ...last, q, cat, area, equip }; }, [q, cat, area, equip, remember]);
  const list = useMemo(() => search(EXERCISES, { q, cat, equip, muscles: AREAS.find(a => a[0] === area)?.[1] }), [q, cat, area, equip]);
  const clear = () => { setQ(''); setCat('all'); setArea(''); setEquip(''); };
  const more = (area ? 1 : 0) + (equip ? 1 : 0), [wide, setWide] = useState(more > 0);
  const any = q || cat !== 'all' || area || equip;
  return (
    <FlatList ref={ref} data={list} keyExtractor={e => e.id} renderItem={({ item }) => <Item e={item} onPick={onPick} go={go} />}
      initialNumToRender={10 + Math.ceil(from.y / 100)} scrollEventThrottle={64}
      onScroll={e => { if (remember) last.y = e.nativeEvent.contentOffset.y; }}
      onContentSizeChange={(_, h) => { if (back.current > 0 && h > back.current) { const y = back.current; back.current = 0; ref.current?.scrollToOffset({ offset: y, animated: false }); } }}
      windowSize={7} maxToRenderPerBatch={12} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
      ListHeaderComponent={
        <View style={{ gap: 10, marginBottom: 12 }}>
          {header}
          <TextInput placeholder={`Search ${EXERCISES.length} exercises`} accessibilityLabel="Search exercises" placeholderTextColor={C.faint} value={q} onChangeText={setQ}
            style={{ backgroundColor: C.card, color: C.text, borderRadius: 12, padding: 12, fontSize: 16, borderWidth: 1, borderColor: C.edge }} />
          <Line>
            <Chip label="All" on={cat === 'all'} onPress={() => setCat('all')} />
            {(Object.keys(CATEGORY_LABEL) as Category[]).map(c => <Chip key={c} label={CATEGORY_LABEL[c]} on={cat === c} onPress={() => setCat(cat === c ? 'all' : c)} />)}
          </Line>
          {wide ? <><Text style={{ color: C.sub, fontSize: 14, fontWeight: '700', marginBottom: -4 }}>Body part</Text>
          <Line>{AREAS.map(([a]) => <Chip key={a} label={a} on={area === a} onPress={() => setArea(area === a ? '' : a)} />)}</Line>
          <Text style={{ color: C.sub, fontSize: 14, fontWeight: '700', marginBottom: -4 }}>Equipment</Text>
          <Line>{(Object.keys(EQUIP_LABEL) as Equip[]).map(k => <Chip key={k} label={EQUIP_LABEL[k]} on={equip === k} onPress={() => setEquip(equip === k ? '' : k)} />)}</Line></> : null}
          <Row style={{ justifyContent: 'space-between', minHeight: 44, alignItems: 'center' }}>
            <Text accessibilityLiveRegion="polite" style={{ color: C.sub, fontSize: 14, fontWeight: '700' }}>{list.length} {list.length === 1 ? 'exercise' : 'exercises'}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>{any ? <Pressable onPress={clear} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}><Text style={{ color: C.accent, fontWeight: '800', fontSize: 14 }}>Clear</Text></Pressable> : null}<Btn title={wide ? 'Hide filters' : more ? `Filters (${more})` : 'Filters'} kind="ghost" small onPress={() => setWide(!wide)} /></View>
          </Row>
        </View>}
      ListEmptyComponent={<Sub style={{ textAlign: 'center', marginTop: 24 }}>Nothing matches. Try fewer filters or another word.</Sub>} />
  );
}
