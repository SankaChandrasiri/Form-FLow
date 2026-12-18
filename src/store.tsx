// App state with offline persistence (AsyncStorage). Everything stays on the device.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ExerciseLog, PlanItem, Profile } from './logic/types';

interface State { profile: Profile; plan: PlanItem[]; logs: ExerciseLog[]; onboarded: boolean }
const DEFAULT: State = {
  profile: { name: '', bodyweightKg: 70, level: 'beginner', age: null },
  plan: [], logs: [], onboarded: false,
};
const KEY = 'formflow:v1';

interface Ctx extends State {
  ready: boolean;
  setProfile(p: Profile): void;
  upsertPlan(item: PlanItem): void;
  removePlan(id: string): void;
  addLogs(logs: ExerciseLog[]): void;
  removeLog(id: string): void;
  history(exerciseId: string): ExerciseLog[];
  finishOnboarding(p: Profile): void;
  resetAll(): void;
}
const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<State>(DEFAULT);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(raw => {
      if (raw) { try { setS({ ...DEFAULT, ...JSON.parse(raw) }); } catch { /* corrupt: start fresh */ } }
      setReady(true);
    });
  }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem(KEY, JSON.stringify(s)); }, [s, ready]);

  const value = useMemo<Ctx>(() => ({
    ...s, ready,
    setProfile: profile => setS(x => ({ ...x, profile })),
    upsertPlan: item => setS(x => ({ ...x, plan: x.plan.some(p => p.id === item.id) ? x.plan.map(p => (p.id === item.id ? item : p)) : [...x.plan, item] })),
    removePlan: id => setS(x => ({ ...x, plan: x.plan.filter(p => p.id !== id) })),
    addLogs: logs => setS(x => ({ ...x, logs: [...logs, ...x.logs] })),
    removeLog: id => setS(x => ({ ...x, logs: x.logs.filter(l => l.id !== id) })),
    history: exerciseId => s.logs.filter(l => l.exerciseId === exerciseId).sort((a, b) => (a.date < b.date ? 1 : -1)),
    finishOnboarding: profile => setS(x => ({ ...x, profile, onboarded: true })),
    resetAll: () => setS(DEFAULT),
  }), [s, ready]);

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside provider');
  return c;
};
