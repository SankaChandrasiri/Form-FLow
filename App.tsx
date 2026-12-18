import React, { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from './src/store';
import { C } from './src/theme';
import { H1, Sub } from './src/components/ui';
import TodayScreen from './src/screens/TodayScreen';
import ScheduleScreen from './src/screens/ScheduleScreen';
import LibraryScreen from './src/screens/LibraryScreen';
import ExerciseScreen from './src/screens/ExerciseScreen';
import ProgressScreen from './src/screens/ProgressScreen';
import ProfileScreen, { ProfileForm } from './src/screens/ProfileScreen';

type Tab = 'today' | 'schedule' | 'library' | 'progress' | 'profile';
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'today', label: 'Today', icon: '◉' },
  { key: 'schedule', label: 'Schedule', icon: '▦' },
  { key: 'library', label: 'Exercises', icon: '◈' },
  { key: 'progress', label: 'Progress', icon: '▲' },
  { key: 'profile', label: 'Profile', icon: '●' },
];

function Main() {
  const store = useStore();
  const [tab, setTab] = useState<Tab>('today');
  const [exercise, setExercise] = useState<string | null>(null);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (exercise) { setExercise(null); return true; }
      return false;
    });
    return () => sub.remove();
  }, [exercise]);

  if (!store.ready) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (!store.onboarded) {
    return (
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 30 }}>
        <H1>Welcome to FormFlow</H1>
        <Sub style={{ marginBottom: 16 }}>Plan gym, calisthenics, yoga and stretching sessions, learn each move from a 3D animation, and get weight and intensity suggestions that adapt to what you log.</Sub>
        <ProfileForm initial={store.profile} cta="Get started" onSave={store.finishOnboarding} />
      </ScrollView>
    );
  }

  const open = (id: string) => setExercise(id);
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        {exercise ? <ExerciseScreen id={exercise} onBack={() => setExercise(null)} />
          : tab === 'today' ? <TodayScreen openExercise={open} goSchedule={() => setTab('schedule')} />
          : tab === 'schedule' ? <ScheduleScreen />
          : tab === 'library' ? <LibraryScreen openExercise={open} />
          : tab === 'progress' ? <ProgressScreen />
          : <ProfileScreen />}
      </View>
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line, backgroundColor: '#121924', paddingTop: 6, paddingBottom: 4 }}>
        {TABS.map(t => {
          const on = tab === t.key && !exercise;
          return (
            <Pressable key={t.key} onPress={() => { setExercise(null); setTab(t.key); }} style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
              <Text style={{ color: on ? C.accent : C.faint, fontSize: 18 }}>{t.icon}</Text>
              <Text style={{ color: on ? C.accent : C.faint, fontSize: 11, fontWeight: '700' }}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
          <StatusBar style="light" />
          <Main />
        </SafeAreaView>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
