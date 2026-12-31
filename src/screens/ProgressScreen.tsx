// Progress: the muscle heat map, training days and personal bests.
import React from 'react';
import { ScrollView } from 'react-native';
import Bests from '../components/Bests';
import Calendar from '../components/Calendar';
import HeatMap from '../components/HeatMap';
import { Top } from '../components/ui';
import { useStore } from '../store';

export default function ProgressScreen({ openExercise }: { openExercise(id: string): void }) {
  const { logs } = useStore(), days = new Set(logs.map(l => l.date)).size, sets = logs.reduce((n, l) => n + l.sets.length, 0);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 140 }}>
      <Top title="Progress" sub={days ? `${days} training day${days === 1 ? '' : 's'} and ${sets.toLocaleString('en')} sets so far` : 'Finish a workout and it shows up here.'} />
      <HeatMap openExercise={openExercise} />
      <Calendar />
      <Bests openExercise={openExercise} />
    </ScrollView>
  );
}
