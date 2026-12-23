import React, { useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from './src/store';
import { C } from './src/theme';
import { Btn, H1, Sub } from './src/components/ui';
import { NoticeHost } from './src/notify';
import { storage } from './src/storage';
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

  if (!store.ready) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', padding: 24 }}>
        {store.slow ? (
          <>
            <Text style={{ color: C.text, fontSize: 18, fontWeight: '700', marginBottom: 8 }}>Your saved data is slow to load</Text>
            <Sub style={{ marginBottom: 16 }}>Still trying. You can also start without it; what you enter then stays in this browser only.</Sub>
            <Btn title="Use this browser only" kind="ghost" onPress={() => storage.useLocal()} />
          </>
        ) : Platform.OS === 'web' ? <Sub style={{ textAlign: 'center' }}>Loading your training…</Sub> : null}
      </View>
    );
  }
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
      {store.saved ? null : <Text accessibilityRole="alert" style={{ backgroundColor: C.amber, color: '#16213a', fontWeight: '700', paddingVertical: 8, paddingHorizontal: 16 }}>Not saved yet. Keep this open; it keeps trying.</Text>}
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
          <View style={{ flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' }}><Main /></View>
          <NoticeHost />
        </SafeAreaView>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
