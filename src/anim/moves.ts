// Short ways to write a movement. Same coordinates as motions.ts.
import type { Cable, FK, IK, Key, Motion, Pair, Part, V3 } from './types';

/** arm or leg by joint angles: forward, out to the side, bend, turn */
export const a = (flex: number, out = 6, bend = 8, turn = 0): FK => ({ fk: [flex, out, turn], bend });
/** hand or foot at a point; pole = where the elbow or knee points */
export const at = (ik: V3, pole?: V3, end?: V3): IK => ({ ik, pole, end });
export const on = (b: 'chest' | 'hips', ik: V3, pole?: V3): IK => ({ ik, pole, on: b });
/** hands resting on the hips */
export const onHips = on('hips', [0.2, 0.05, 0.02], [1, 0.1, -0.7]);
/** forearms crossed on the chest */
export const crossed = on('chest', [-0.1, 0.12, 0.17], [1, -0.6, 0.2]);
export const lr = (l: any, r: any): Pair => ({ l, r });
export const feet = (x = 0.11, z = 0, yaw = 5, pole: V3 = [0.15, 0, 1]): IK => ({ ik: [x, 0.07, z], pole, end: [0, yaw, 0] });
export type Pose = Partial<Omit<Key, 'd' | 'cue' | 'work'>>;
export const root = (y: number, z = 0, pitch = 0, x = 0, yaw = 0, roll = 0) => ({ p: [x, y, z] as V3, r: [pitch, yaw, roll] as V3 });
type Opt = Partial<Omit<Motion, 'keys' | 'camera'>> & { /** a pose passed on the way there and back, to go around the body */ via?: Pose; t?: number[]; el?: number; down?: boolean };
const make = (az: number, o: Opt, keys: Key[]): Motion => {
  const { t, el, down, ...m } = o; void t; void down;
  return { ...m, camera: { az, el: el ?? 9, dist: 3 }, keys };
};
/** A → B → A. The muscles work on the way to B, or on the way back when `down` is set */
export function rep(az: number, A: Pose, B: Pose, c: [string, string, string, string], o: Opt = {}): Motion {
  const t = o.t ?? (o.down ? [0.4, 1.8, 0.3, 1.1] : [0.4, 1.1, 0.4, 1.7]);
  return make(az, o, [{ d: t[0], cue: c[0], ...A }, { d: t[1], cue: c[1], work: !o.down }, { d: t[2], cue: c[2], work: !o.down, ...B }, { d: t[3], cue: c[3], work: !!o.down }]);
}
/** settle into B and stay there */
export function hold(az: number, A: Pose, B: Pose, c: [string, string, string, string], o: Opt = {}): Motion {
  const t = o.t ?? [0.8, 1.5, 4.5, 1.3];
  if (o.via) return make(az, o, [{ d: t[0], cue: c[0], ...A }, { d: t[1] * 0.55, cue: c[1] }, { d: t[1] * 0.55, cue: c[1], ...o.via }, { d: t[2], cue: c[2], work: true, ...B }, { d: t[3] * 0.6, cue: c[3] }, { d: t[3] * 0.6, cue: c[3], ...o.via }]);
  return make(az, o, [{ d: t[0], cue: c[0], ...A }, { d: t[1], cue: c[1] }, { d: t[2], cue: c[2], work: true, ...B }, { d: t[3], cue: c[3] }]);
}
/** middle → left → middle → right */
export function alt(az: number, M0: Pose, L: Pose, R: Pose, c: [string, string, string, string], o: Opt = {}): Motion {
  const M: Pose = { spine: [0, 0, 0], neck: [0, 0, 0], ...M0 }; // the middle always returns to a straight back and neck
  const t = o.t ?? [0.6, 0.7, 0.6, 0.7];
  return make(az, o, [{ d: t[0], cue: c[0], ...M }, { d: t[1], cue: c[1], work: true, ...L }, { d: t[2], cue: c[2], ...M }, { d: t[3], cue: c[3], work: true, ...R }]);
}
/** any number of steps: [seconds, caption, pose, working?] */
export function flow(az: number, steps: [number, string, Pose, boolean?][], o: Opt = {}): Motion {
  return make(az, o, steps.map(([d, cue, p, work]) => ({ d, cue, work, ...p })));
}

// ── equipment ──
const pad = (b: V3, p: V3, rx = 0, col: Part['col'] = 'pad'): Part => ({ b, at: p, rx, col });
export const box = pad;
export const flatBench: Part[] = [pad([0.3, 0.07, 1.25], [0, 0.415, 0.05]), pad([0.22, 0.38, 0.06], [0, 0.19, -0.45], 0, 'frame'), pad([0.22, 0.38, 0.06], [0, 0.19, 0.55], 0, 'frame')];
/** 35° incline bench, figure lying back */
export const inclineBench: Part[] = [pad([0.3, 0.06, 0.9], [0, 0.625, -0.2], 35), pad([0.3, 0.06, 0.36], [0, 0.41, 0.2]), pad([0.07, 0.4, 0.07], [0, 0.2, 0.2], 0, 'frame'), pad([0.07, 0.62, 0.07], [0, 0.31, -0.3], 0, 'frame'), pad([0.3, 0.05, 0.75], [0, 0.03, -0.08], 0, 'frame')];
/** seat with an upright back */
export const seatBack: Part[] = [pad([0.36, 0.07, 0.4], [0, 0.415, 0.03]), pad([0.3, 0.72, 0.06], [0, 0.82, -0.19], -4), pad([0.07, 0.38, 0.07], [0, 0.19, 0.02], 0, 'frame'), pad([0.36, 0.05, 0.5], [0, 0.03, 0], 0, 'frame')];
export const seat: Part[] = [pad([0.36, 0.07, 0.4], [0, 0.415, 0]), pad([0.24, 0.38, 0.28], [0, 0.19, 0], 0, 'frame')];
/** bench standing crosswise, centre at z */
export const crossBench = (z: number, h = 0.45): Part[] => [pad([1.1, 0.07, 0.32], [0, h - 0.035, z]), pad([0.06, h - 0.07, 0.24], [0.42, (h - 0.07) / 2, z], 0, 'frame'), pad([0.06, h - 0.07, 0.24], [-0.42, (h - 0.07) / 2, z], 0, 'frame')];
export const plyo = (z: number, h: number, d = 0.5, w = 0.6): Part => pad([w, h, d], [0, h / 2, z], 0, 'box');
export const wallBack = (z: number): Part => pad([1.5, 2.2, 0.06], [0, 1.1, z], 0, 'wall');
export const cable = (x: number, y: number, z: number, to: Cable['to']): Cable => ({ from: [x, y, z], to });
