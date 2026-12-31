import React, { useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from './src/store';
import { Enter, Pop, useReduceMotion, Tap } from './src/motion';
import { applyTheme, C, isoDate, themeName, todayIdx } from './src/theme';
import { Btn, H1, Sub } from './src/components/ui';
import { Logo } from './src/components/Logo';
import { Icon } from './src/components/Icons';
import { NoticeHost, notify } from './src/notify';
import { storage } from './src/storage';
import TodayScreen from './src/screens/TodayScreen';
import WorkoutScreen from './src/screens/WorkoutScreen';
import ScheduleScreen from './src/screens/ScheduleScreen';
import LibraryScreen from './src/screens/LibraryScreen';
import ExerciseScreen from './src/screens/ExerciseScreen';
import IntroScreen from './src/screens/IntroScreen';
import SignInScreen from './src/screens/SignInScreen';
import ProgramsScreen from './src/screens/ProgramsScreen';
import PlanMaker from './src/screens/PlanMaker';
import ProgressScreen from './src/screens/ProgressScreen';
import ProfileScreen, { ProfileForm } from './src/screens/ProfileScreen';

type Tab = 'today' | 'schedule' | 'library' | 'progress' | 'profile';
const TABS: { key: Tab; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'schedule', label: 'Schedule' },
  { key: 'library', label: 'Exercises' },
  { key: 'progress', label: 'Progress' },
  { key: 'profile', label: 'Profile' },
];

let lastTab: Tab = 'today';
/** puts the chosen colours in place, then draws the app again with them */
function Themed() {
  applyTheme(useStore().profile.theme);
  return (
    <SafeAreaView key={themeName} style={{ flex: 1, backgroundColor: C.head }} edges={['top']}>
      <StatusBar style={C.bar} />
      <View style={{ flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center', backgroundColor: C.bg }}><Main /></View>
      <NoticeHost />
    </SafeAreaView>
  );
}

function Main() {
  const store = useStore();
  const [tab, pickTab] = useState<Tab>(lastTab);
  const setTab = (t: Tab) => { lastTab = t; pickTab(t); };
  const [today, setToday] = useState(todayIdx());
  const [working, setWorking] = useState(false);
  useReduceMotion(); // reads the phone's setting once, early
  const [making, setMaking] = useState(false);
  const [browsing, setBrowsing] = useState(false); const [program, setProgram] = useState<string | null>(null);
  const [over, setOver] = useState<'intro' | 'signin' | null>(null); // opened from Profile
  const [planDay, setPlanDay] = useState(todayIdx());
  const [exercise, setExercise] = useState<string | null>(null);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (over) { setOver(null); return true; }
      if (exercise) { setExercise(null); return true; }
      if (program) { setProgram(null); return true; }
      if (browsing) { setBrowsing(false); return true; }
      if (making) { setMaking(false); return true; }
      if (working) { setWorking(false); return true; }
      return false;
    });
    return () => sub.remove();
  }, [exercise, working, making, over, browsing, program]);

  if (!store.ready) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', padding: 24 }}>
        {store.slow && store.account.on ? (
          <>
            <Text style={{ color: C.text, fontSize: 18, fontWeight: '700', marginBottom: 8 }}>Getting your training…</Text>
            <Sub style={{ marginBottom: 16 }}>{store.account.state === 'sending' ? 'This takes a moment the first time.' : store.account.state === 'login' ? 'Your login has ended. Sign in again to get it.' : 'No answer yet. Check your internet; the app keeps trying.'}</Sub>
            {store.account.state === 'sending' ? null : <Btn title="Back to sign-in" kind="ghost" onPress={() => { storage.auth?.signOut(true); }} />}
          </>
        ) : store.slow ? (
          <>
            <Text style={{ color: C.text, fontSize: 18, fontWeight: '700', marginBottom: 8 }}>Your saved data is slow to load</Text>
            <Sub style={{ marginBottom: 16 }}>Still trying. You can also start without it; what you enter then stays in this browser only.</Sub>
            <Btn title="Use this browser only" kind="ghost" onPress={() => storage.useLocal()} />
          </>
        ) : Platform.OS === 'web' ? <Sub style={{ textAlign: 'center' }}>Loading your training…</Sub> : null}
      </View>
    );
  }
  if (!store.seen.intro) return <IntroScreen onDone={() => store.setSeen({ intro: true })} />;
  if (over === 'intro') return <IntroScreen again onDone={() => setOver(null)} />;
  if (over === 'signin') return <SignInScreen start="new" email={store.account.email} onBack={() => setOver(null)} onDone={() => { setOver(null); notify('Signed in', 'Your training is saved to your account.'); }} />;
  if (store.account.on && !store.account.email && !store.seen.guest && !store.onboarded) return <SignInScreen onGuest={() => store.setSeen({ guest: true })} />;
  if (!store.onboarded) {
    return (
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 30 }}>
        <Pop from={0.7} style={{ alignSelf: 'flex-start', marginBottom: 12, marginLeft: -6 }}><Logo size={84} /></Pop>
        <H1>Tell us about you</H1>
        <Sub style={{ marginBottom: 16 }}>A few answers, so your first weights fit you. You can change them later in Profile.</Sub>
        <ProfileForm initial={store.profile} cta="Get started" onSave={store.finishOnboarding} />
      </ScrollView>
    );
  }

  const open = (id: string) => setExercise(id);
  const start = (day: number) => {
    const s = store.session;
    if (s && s.day !== day && Object.values(s.sets).some(x => x.some(y => y.done))) {
      notify('You have an unfinished workout', 'Continue it, or start this one and lose those sets.', [
        { text: 'Continue it', onPress: () => { setToday(s.day); setWorking(true); } },
        { text: 'Start new', danger: true, onPress: () => begin(day) }]);
    } else if (s && s.day === day) setWorking(true); else begin(day);
  };
  const begin = (day: number) => { store.setSession({ day, date: isoDate(), started: Date.now(), index: 0, sets: {} }); setWorking(true); };
  if (working && !exercise) return <Enter y={24} ms={300} style={{ flex: 1 }}><WorkoutScreen openExercise={open} onExit={() => setWorking(false)} /></Enter>;
  if (making) return <View style={{ flex: 1 }}><View style={{ flex: 1, display: exercise ? 'none' : 'flex' }}><PlanMaker openExercise={open} onExit={d => { setMaking(false); if (d !== undefined) { setPlanDay(d); setTab('schedule'); } }} /></View>{exercise ? <View style={{ flex: 1 }}><ExerciseScreen id={exercise} onBack={() => setExercise(null)} backLabel="My plan" /></View> : null}</View>;
  if (browsing) return <View style={{ flex: 1 }}><View style={{ flex: 1, display: exercise ? 'none' : 'flex' }}><ProgramsScreen open={program} setOpen={setProgram} openExercise={open} onExit={d => { setBrowsing(false); setProgram(null); if (d !== undefined) { setPlanDay(d); setTab('schedule'); } }} /></View>{exercise ? <View style={{ flex: 1 }}><ExerciseScreen id={exercise} onBack={() => setExercise(null)} backLabel="Program" /></View> : null}</View>;
  return (
    <View style={{ flex: 1 }}>
      {store.saved ? null : <Text accessibilityRole="alert" style={{ backgroundColor: C.amber, color: C.bg, fontWeight: '700', paddingVertical: 8, paddingHorizontal: 16 }}>Not saved yet. Keep this open; it keeps trying.</Text>}
      <View style={{ flex: 1 }}>
        {exercise ? <Enter key={exercise} x={24} y={0} ms={300} style={{ flex: 1 }}><ExerciseScreen id={exercise} onBack={() => setExercise(null)} backLabel={working ? 'Workout' : 'Back'} /></Enter>
          : <Enter key={tab} y={0} ms={200} style={{ flex: 1 }}>{tab === 'today' ? <TodayScreen openExercise={open} makePlan={() => setMaking(true)} programs={() => setBrowsing(true)} goSchedule={() => { setPlanDay(today); setTab('schedule'); }} startWorkout={start} day={today} setDay={setToday} />
          : tab === 'schedule' ? <ScheduleScreen openExercise={open} makePlan={() => setMaking(true)} programs={() => setBrowsing(true)} day={planDay} setDay={setPlanDay} />
          : tab === 'library' ? <LibraryScreen openExercise={open} />
          : tab === 'progress' ? <ProgressScreen openExercise={open} />
          : <ProfileScreen openIntro={() => setOver('intro')} signIn={() => setOver('signin')} />}</Enter>}
      </View>
      {store.session && (exercise || tab !== 'today') ? (
        <Tap to={0.99} accessibilityLabel="Continue workout" onPress={() => { setExercise(null); setToday(store.session!.day); setWorking(true); }} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 16, backgroundColor: C.fill }}>
          <Text style={{ color: C.onFill, fontSize: 16, fontWeight: '800', flex: 1 }}>Workout in progress</Text><Text style={{ color: C.onFill, fontSize: 16, fontWeight: '800' }}>Continue ›</Text>
        </Tap>) : null}
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.nav, paddingTop: 6, paddingBottom: 4 }}>
        {TABS.map(t => {
          const on = tab === t.key && !exercise;
          return (
            <Pressable key={t.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { setExercise(null); setWorking(false); setTab(t.key); }} style={{ flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={t.key} color={on ? C.navOn : C.faint} />
              <Text style={{ color: on ? C.navOn : C.faint, fontSize: 12.5, fontWeight: '700', marginTop: 2 }}>{t.label}</Text>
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
        <Themed />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
