// App state. src/storage.ts keeps it on the phone and in the person's account; src/storage.web.ts does the same for the web page.
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT, type State } from './logic/sync';
import type { ExerciseLog, PlanItem, Profile } from './logic/types';
import type { Session } from './logic/workout';
import { storage } from './storage';
import type { AccountState, Where } from './storageTypes';

const SESSION = 'formflow:session', SEEN = 'formflow:seen';
/** what this phone has already shown: the how-to slides, and the choice to go on without an account */
export interface Seen { intro?: boolean; guest?: boolean }

interface Ctx extends State {
  ready: boolean;
  slow: boolean;
  where: Where;
  saved: boolean;
  account: AccountState;
  seen: Seen;
  setSeen(x: Seen): void;
  /** the workout in progress, if any */
  session: Session | null;
  setSession: React.Dispatch<React.SetStateAction<Session | null>>;
  setProfile(p: Profile): void;
  upsertPlan(item: PlanItem): void;
  removePlan(id: string): void;
  /** saves a plan from the plan maker, instead of or next to what is there */
  applyPlan(p: Profile, items: PlanItem[], replace: boolean): void;
  addLogs(logs: ExerciseLog[]): void;
  removeLog(id: string): void;
  updateLog(log: ExerciseLog): void;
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
  const [account, setAccount] = useState<AccountState>({ on: false, state: 'saved' });
  const [seen, putSeen] = useState<Seen | null>(null);
  useEffect(() => { AsyncStorage.getItem(SEEN).then(r => putSeen(r ? JSON.parse(r) : {})).catch(() => putSeen({})); }, []);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => storage.start({
    onState: (next, w) => { setS(next); setWhere(w); setReady(true); },
    onSlow: () => setSlow(true),
    onSaved: setSaved,
    onAccount: setAccount,
  }), []);
  useEffect(() => { if (ready) storage.save(s); }, [s, ready]);

  // the workout in progress survives opening a demo, switching tab or closing the app, also past midnight
  const [sessionReady, setSessionReady] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(SESSION).then(raw => {
      const x = raw ? JSON.parse(raw) : null;
      if (x?.started && Date.now() - x.started < 24 * 3600e3) setSession(x);
    }).catch(() => {}).finally(() => setSessionReady(true));
  }, []);
  useEffect(() => {
    if (sessionReady) AsyncStorage.setItem(SESSION, JSON.stringify(session)).catch(() => {});
  }, [session, sessionReady]);

  const value = useMemo<Ctx>(() => ({
    ...s, ready: ready && !!seen, slow, where, saved, session, setSession, account, seen: seen ?? {},
    setSeen: x => putSeen(o => { const n = { ...o, ...x }; AsyncStorage.setItem(SEEN, JSON.stringify(n)).catch(() => {}); return n; }),
    setProfile: profile => setS(x => ({ ...x, profile })),
    upsertPlan: item => setS(x => ({ ...x, plan: x.plan.some(p => p.id === item.id) ? x.plan.map(p => (p.id === item.id ? item : p)) : [...x.plan, item] })),
    removePlan: id => setS(x => ({ ...x, plan: x.plan.filter(p => p.id !== id) })),
    applyPlan: (profile, items, replace) => setS(x => ({ ...x, profile, plan: replace ? items : [...x.plan, ...items] })),
    addLogs: logs => setS(x => ({ ...x, logs: [...logs, ...x.logs] })),
    removeLog: id => setS(x => ({ ...x, logs: x.logs.filter(l => l.id !== id) })),
    updateLog: log => setS(x => ({ ...x, logs: x.logs.map(l => (l.id === log.id ? log : l)) })),
    history: exerciseId => s.logs.filter(l => l.exerciseId === exerciseId).sort((a, b) => (a.date < b.date ? 1 : -1)),
    finishOnboarding: profile => setS(x => ({ ...x, profile, onboarded: true })),
    resetAll: () => { setS(x => ({ ...DEFAULT, owner: x.owner })); setSession(null); },
  }), [s, ready, slow, where, saved, session, account, seen]);

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside provider');
  return c;
};
