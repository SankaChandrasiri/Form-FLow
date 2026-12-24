// Turns the app state into small records (one per plan item and logged exercise) and back,
// so each change saves only what changed and two devices do not overwrite each other.
import type { ExerciseLog, PlanItem, Profile } from './types';

export interface State {
  profile: Profile; plan: PlanItem[]; logs: ExerciseLog[]; onboarded: boolean;
  /** id of the account these belong to; none without an account */
  owner?: string;
}
export const DEFAULT: State = {
  profile: { name: '', bodyweightKg: 70, level: 'beginner', age: null },
  plan: [], logs: [], onboarded: false,
};
export type Doc = Record<string, unknown>;
export type Docs = Record<string, Doc>;

const clean = (x: unknown): Doc => JSON.parse(JSON.stringify(x));
/** ids end in their creation time (base 36), see uid() */
const made = (id: string) => parseInt(id.slice(-8), 36) || 0;

export function toDocs(s: State): Docs {
  const d: Docs = {};
  if (s.onboarded) d.profile = clean({ profile: s.profile });
  for (const p of s.plan) d['plan-' + p.id] = clean(p);
  for (const l of s.logs) d['log-' + l.id] = clean(l);
  return d;
}

export function fromDocs(d: Docs): State {
  const pick = <T>(prefix: string) => Object.keys(d).filter(k => k.startsWith(prefix)).map(k => clean(d[k]) as unknown as T);
  return {
    profile: { ...DEFAULT.profile, ...((d.profile?.profile as Profile | undefined) ?? {}) },
    onboarded: !!d.profile,
    plan: pick<PlanItem>('plan-').sort((a, b) => made(a.id) - made(b.id)),
    logs: pick<ExerciseLog>('log-').sort((a, b) => (a.date === b.date ? made(b.id) - made(a.id) : a.date < b.date ? 1 : -1)),
  };
}

/** same text for the same content, whatever order the keys are in */
export function stable(x: unknown): string {
  if (Array.isArray(x)) return '[' + x.map(stable).join(',') + ']';
  if (x && typeof x === 'object') return '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + stable((x as Doc)[k])).join(',') + '}';
  return JSON.stringify(x) ?? 'null';
}

/** what to write to get from a to b; null means delete */
export function diff(a: Docs, b: Docs): Record<string, Doc | null> {
  const out: Record<string, Doc | null> = {};
  for (const k of Object.keys(b)) if (!a[k] || stable(a[k]) !== stable(b[k])) out[k] = b[k];
  for (const k of Object.keys(a)) if (!b[k]) out[k] = null;
  return out;
}

export function overlay(remote: Docs, ops: Iterable<[string, Doc | null]>): Docs {
  const d = { ...remote };
  for (const [k, v] of ops) { if (v) d[k] = v; else delete d[k]; }
  return d;
}
