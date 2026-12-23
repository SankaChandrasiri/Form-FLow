// App state. src/storage.ts keeps it on the phone; src/storage.web.ts keeps it in the viewer's account or browser.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT, type State } from './logic/sync';
import type { ExerciseLog, PlanItem, Profile, SetLog } from './logic/types';
import { storage } from './storage';
import type { Where } from './storageTypes';
import { isoDate } from './theme';

/** sets ticked off in a workout that is not finished yet */
export type Session = Record<string, SetLog[]>;
const SESSION = 'formflow:session';

interface Ctx extends State {
  ready: boolean;
  slow: boolean;
  where: Where;
  saved: boolean;
  session: Session;
  setSession: React.Dispatch<React.SetStateAction<Session>>;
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

  const [slow, setSlow] = useState(false);
  const [where, setWhere] = useState<Where>('device');
  const [saved, setSaved] = useState(true);
  const [session, setSession] = useState<Session>({});

  useEffect(() => storage.start({
    onState: (next, w) => { setS(next); setWhere(w); setReady(true); },
    onSlow: () => setSlow(true),
    onSaved: setSaved,
  }), []);
  useEffect(() => { if (ready) storage.save(s); }, [s, ready]);

  // the workout in progress survives opening a demo, switching tab or closing the app that day
  const [sessionReady, setSessionReady] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(SESSION).then(raw => {
      const x = raw ? JSON.parse(raw) : null;
      if (x?.date === isoDate()) setSession(x.sets);
    }).catch(() => {}).finally(() => setSessionReady(true));
  }, []);
  useEffect(() => {
    if (sessionReady) AsyncStorage.setItem(SESSION, JSON.stringify({ date: isoDate(), sets: session })).catch(() => {});
  }, [session, sessionReady]);

  const value = useMemo<Ctx>(() => ({
    ...s, ready, slow, where, saved, session, setSession,
    setProfile: profile => setS(x => ({ ...x, profile })),
    upsertPlan: item => setS(x => ({ ...x, plan: x.plan.some(p => p.id === item.id) ? x.plan.map(p => (p.id === item.id ? item : p)) : [...x.plan, item] })),
    removePlan: id => setS(x => ({ ...x, plan: x.plan.filter(p => p.id !== id) })),
    addLogs: logs => setS(x => ({ ...x, logs: [...logs, ...x.logs] })),
    removeLog: id => setS(x => ({ ...x, logs: x.logs.filter(l => l.id !== id) })),
    history: exerciseId => s.logs.filter(l => l.exerciseId === exerciseId).sort((a, b) => (a.date < b.date ? 1 : -1)),
    finishOnboarding: profile => setS(x => ({ ...x, profile, onboarded: true })),
    resetAll: () => { setS(DEFAULT); setSession({}); },
  }), [s, ready, slow, where, saved, session]);

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside provider');
  return c;
};
