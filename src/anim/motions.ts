// Keyframed motions for every exercise in the library.
// Each motion loops. Positions are metres, angles degrees (see types.ts).
// Standing pelvis height is 0.99 m; shoulder joints sit 0.49 m above the pelvis.
import type { Key, Limb, Motion, V3 } from './types';
import { GYM } from './motions.gym';
import { MORE } from './motions.more';
import { BODY, STRETCH, YOGA } from './motions.body';

const feet = (x = 0.11, z = 0, yaw = 0, pole: V3 = [0.15, 0, 1]): Limb => ({ ik: [x, 0.07, z], pole, end: [0, yaw, 0] });
const handsDown: Limb = { fk: [0, 6, 0], bend: 8 };
const cam = (az: number, el: number, dist: number, target: V3 = [0, 0.95, 0]) => ({ az, el, dist, target });

// Prone body line helpers -------------------------------------------------
// For a straight body from the ankle (y=ay, z=az) to the shoulders, at height sy,
// return pelvis position and root pitch.
function plankLine(ay: number, az: number, sy: number): { p: V3; r: V3 } {
  const L = 1.41; // ankle → shoulder joint
  const s = Math.asin((sy - ay) / L);
  const pitch = 90 - (s * 180) / Math.PI;
  const k = 0.92; // ankle → pelvis
  return { p: [0, ay + k * Math.sin(s), az + k * Math.cos(s)], r: [pitch, 0, 0] };
}
const plankTop = plankLine(0.17, -0.95, 0.6);
const plankBottom = plankLine(0.17, -0.95, 0.22);
const toesFeet: Limb = { ik: [0.1, 0.17, -0.95], pole: [0, -1, 0.2], end: [100, 0, 0] };

export const MOTIONS: Record<string, Motion> = {
  // ───────────────────────────── GYM ─────────────────────────────
  barbell_squat: {
    // depth and joint angles fitted to published squat data (hip ~120°, knee ~123°), see docs/SOURCES.md
    props: ['barbell'], barAttach: 'back', camera: cam(35, 8, 5.2, [0, 0.9, 0]),
    keys: [
      { d: 0.6, cue: 'Brace: breathe in, chest up', root: { p: [0, 0.975, 0.136], r: [5.4, 0, 0] }, spine: [-2.3, 0, 0], neck: [-2.2, 0, 0], legs: feet(0.153, 0, 20, [0.5, 0, 1]), arms: { grip: 0.41, pole: [0.55, -1, -0.35] } },
      { d: 2.0, cue: 'Sit hips back and down (2 s)' },
      { d: 0.3, cue: 'Hip crease at or below the knee', root: { p: [0, 0.461, -0.148], r: [29.2, 0, 0] }, spine: [4, 0, 0], neck: [-24, 0, 0], arms: { grip: 0.41, pole: [0.55, -0.82, -0.75] } },
      { d: 1.2, cue: 'Drive up: hips and chest rise together', work: true },
    ],
  },
  deadlift: {
    props: ['barbell'], camera: cam(32, 8, 3.3, [0, 0.7, 0]),
    keys: [
      { d: 0.6, cue: 'Bar over mid-foot, shoulders over the bar', root: { p: [0, 0.6, -0.3], r: [65, 0, 0] }, spine: [0, 0, 0], neck: [-35, 0, 0], legs: feet(0.13, 0, 8), arms: { grip: 0.23, gy: 0.04, pole: [0, 0, -1] }, bar: [0, 0.225, 0.075] },
      { d: 1.4, cue: 'Push the floor away, bar close', work: true },
      { d: 0.5, cue: 'Lock out hips and knees (no leaning back)', root: { p: [0, 0.99, 0], r: [0, 0, 0] }, neck: [0, 0, 0], bar: [0, 0.825, 0.12] },
      { d: 1.8, cue: 'Hinge back down under control', root: { p: [0, 0.99, 0], r: [0, 0, 0] }, spine: [0, 0, 0], neck: [0, 0, 0], bar: [0, 0.825, 0.12] },
    ],
  },
  bench_press: {
    props: ['barbell', 'bench'], camera: cam(55, 25, 3.0, [0, 0.6, 0]),
    keys: [
      { d: 0.5, cue: 'Shoulder blades back and down, feet flat', root: { p: [0, 0.57, 0.3], r: [-90, 0, 0] }, legs: { ik: [0.26, 0.07, 0.78], pole: [0.3, 1, 0.2] }, arms: { grip: 0.3, gy: 0.03, pole: [0.5, -1, 0.4] }, bar: [0, 1.225, -0.2] },
      { d: 1.8, cue: 'Lower to mid-chest, elbows ~45–75°' },
      { d: 0.25, cue: 'Touch, no bounce', bar: [0, 0.765, -0.09] },
      { d: 1.2, cue: 'Press up and slightly back', work: true, bar: [0, 0.765, -0.09] },
    ],
  },
  overhead_press: {
    props: ['barbell'], camera: cam(70, 5, 3.4, [0, 1.2, 0]),
    keys: [
      { d: 0.5, cue: 'Bar on collarbones, glutes and abs tight', legs: feet(0.12, 0, 5), arms: { grip: 0.25, gy: -0.01, pole: [0.25, -1, 1] }, bar: [0, 1.49, 0.16], neck: [-6, 0, 0] },
      { d: 1.2, cue: 'Press up; move the head back out of the way', work: true },
      { d: 0.4, cue: 'Finish over mid-foot, arms locked', bar: [0, 2.25, 0.02], neck: [0, 0, 0] },
      { d: 1.6, cue: 'Lower under control', bar: [0, 2.25, 0.02] },
    ],
  },
  bent_over_row: {
    props: ['barbell'], camera: cam(35, 8, 3.1, [0, 0.8, 0]),
    keys: [
      { d: 0.4, cue: 'Hinge to ~50°, back flat, arms long', root: { p: [0, 0.88, -0.12], r: [50, 0, 0] }, neck: [-25, 0, 0], legs: feet(0.13, 0, 8), arms: { grip: 0.24, gy: 0.04, pole: [0.3, 1, -0.5] }, bar: [0, 0.56, 0.3] },
      { d: 1.0, cue: 'Pull to lower chest; elbows past the torso', work: true },
      { d: 0.4, cue: 'Squeeze shoulder blades', bar: [0, 0.95, 0.2] },
      { d: 1.5, cue: 'Lower slowly, torso still', bar: [0, 0.95, 0.2] },
    ],
  },
  biceps_curl: {
    hand: { kind: 'free', pron: 0, curl: 1 }, props: ['dumbbells'], camera: cam(55, 5, 2.8, [0, 1.1, 0]),
    keys: [
      { d: 0.3, cue: 'Elbows pinned to your sides', arms: { fk: [0, 8, 0], bend: 5 }, legs: { fk: [0, 3, 0], bend: 3 } },
      { d: 1.0, cue: 'Curl up, no swinging', work: true },
      { d: 0.4, cue: 'Squeeze at the top', arms: { fk: [12, 8, 0], bend: 140 } },
      { d: 2.0, cue: 'Lower slowly to full extension (2 s)', arms: { fk: [12, 8, 0], bend: 140 } },
    ],
  },
  triceps_extension: {
    hand: { kind: 'free', pron: 90, curl: 1 }, props: ['dumbbells'], camera: cam(70, 5, 2.9, [0, 1.3, 0]),
    keys: [
      { d: 0.3, cue: 'Upper arms by the ears, ribs down', arms: { fk: [172, 4, 0], bend: 10 }, legs: { fk: [0, 3, 0], bend: 3 } },
      { d: 1.8, cue: 'Lower behind the head; only the elbows move' },
      { d: 0.3, cue: 'Stretch at the bottom', arms: { fk: [168, 4, 0], bend: 145 } },
      { d: 1.0, cue: 'Extend to straight arms', work: true, arms: { fk: [168, 4, 0], bend: 145 } },
    ],
  },
  lateral_raise: {
    hand: { kind: 'free', pron: 90, curl: 1 }, props: ['dumbbells'], camera: cam(20, 5, 3.8, [0, 1.15, 0]),
    keys: [
      { d: 0.3, cue: 'Soft elbows, shoulders down', arms: { fk: [6, 10, 0], bend: 12 }, legs: { fk: [0, 3, 0], bend: 3 } },
      { d: 1.1, cue: 'Lead with the elbows out to the side', work: true },
      { d: 0.3, cue: 'Stop at shoulder height', arms: { fk: [8, 85, 0], bend: 15 } },
      { d: 1.8, cue: 'Lower under control', arms: { fk: [8, 85, 0], bend: 15 } },
    ],
  },
  lunge: {
    hand: { kind: 'free', pron: 90, curl: 1 }, props: ['dumbbells'], camera: cam(85, 5, 3.2, [0, 0.8, 0]),
    keys: [
      { d: 0.4, cue: 'Long stance, torso tall', root: { p: [0, 0.9, -0.05] }, arms: handsDown, legs: { l: { ik: [0.11, 0.07, 0.36], pole: [0, 0, 1] }, r: { ik: [-0.11, 0.17, -0.46], pole: [0, -0.4, 1], end: [40, 0, 0] } } },
      { d: 1.5, cue: 'Drop the back knee toward the floor' },
      { d: 0.3, cue: 'Front knee tracks over the toes', root: { p: [0, 0.53, -0.05] } },
      { d: 1.1, cue: 'Push through the front heel to rise', work: true, root: { p: [0, 0.53, -0.05] } },
    ],
  },
  leg_press: {
    props: ['legPress'], camera: cam(65, 12, 3.6, [0, 0.7, -0.1]),
    keys: [
      { d: 0.4, cue: 'Back and hips flat on the pad', root: { p: [0, 0.56, -0.3], r: [-45, 0, 0] }, arms: { fk: [20, 18, 0], bend: 25 }, legs: { ik: [0.15, 1.02, 0.33], pole: [0.2, 1, -0.1], end: [-127, 0, 0] }, bar: [0, 1.06, 0.39] },
      { d: 1.8, cue: 'Lower until knees are about 90°' },
      { d: 0.3, cue: 'Keep the pelvis on the pad', legs: { ik: [0.15, 0.82, 0.06], pole: [0.2, 1, -0.1], end: [-127, 0, 0] }, bar: [0, 0.86, 0.12] },
      { d: 1.2, cue: 'Press through the whole foot; do not lock the knees', work: true, legs: { ik: [0.15, 0.82, 0.06], pole: [0.2, 1, -0.1], end: [-127, 0, 0] }, bar: [0, 0.86, 0.12] },
    ],
  },
  lat_pulldown: { view2d: 'back',
    props: ['latMachine'], camera: cam(50, 10, 3.2, [0, 1.1, 0]),
    keys: [
      { d: 0.4, cue: 'Thighs under the pad, slight lean back', root: { p: [0, 0.56, 0], r: [-10, 0, 0] }, legs: { ik: [0.15, 0.07, 0.45], pole: [0, 0.3, 1] }, arms: { grip: 0.4, gy: -0.02, pole: [0.5, -1, -0.5] }, bar: [0, 1.79, 0.12] },
      { d: 1.1, cue: 'Drive elbows down and back', work: true },
      { d: 0.3, cue: 'Bar to the upper chest', bar: [0, 1.1, 0.2] },
      { d: 1.8, cue: 'Let the bar rise slowly', bar: [0, 1.1, 0.2] },
    ],
  },

  // ───────────────────────── CALISTHENICS ─────────────────────────
  push_up: {
    props: ['mat'], camera: cam(70, 12, 3.0, [0, 0.35, -0.2]),
    keys: [
      { d: 0.3, cue: 'Plank line from head to heels', root: plankTop, legs: toesFeet, arms: { ik: [0.22, 0.07, 0.42], pole: [0.7, 1, -0.5] } },
      { d: 1.5, cue: 'Lower with elbows at ~45°' },
      { d: 0.2, cue: 'Chest close to the floor', root: plankBottom },
      { d: 1.0, cue: 'Push the floor away', work: true, root: plankBottom },
    ],
  },
  pull_up: { view2d: 'back',
    props: ['pullupBar'], camera: cam(45, 10, 3.6, [0, 1.6, 0]),
    keys: [
      { d: 0.4, cue: 'Dead hang, shoulders engaged', root: { p: [0, 1.05, 0] }, arms: { grip: 0.32, gy: -0.04, pole: [0.3, -1, 0.5] }, bar: [0, 2.35, 0], legs: { fk: [8, 2, 0], bend: 25 } },
      { d: 1.2, cue: 'Pull elbows down to your ribs', work: true },
      { d: 0.3, cue: 'Chin over the bar', root: { p: [0, 1.72, 0.02], r: [-6, 0, 0] } },
      { d: 1.8, cue: 'Lower all the way, no swinging', root: { p: [0, 1.72, 0.02], r: [-6, 0, 0] } },
    ],
  },
  dip: {
    props: ['dipBars'], camera: cam(75, 8, 3.4, [0, 1.1, 0]),
    keys: [
      { d: 0.3, cue: 'Arms locked, shoulders down', root: { p: [0, 1.29, -0.07], r: [10, 0, 0] }, arms: { l: { ik: [0.26, 1.19, 0], pole: [0, 0.3, -1] }, r: { ik: [-0.26, 1.19, 0], pole: [0, 0.3, -1] } }, legs: { fk: [-12, 2, 0], bend: 80 } },
      { d: 1.5, cue: 'Lean slightly forward and lower' },
      { d: 0.2, cue: 'Stop around 90° at the elbow', root: { p: [0, 0.94, -0.16], r: [24, 0, 0] } },
      { d: 1.0, cue: 'Press back up to lockout', work: true, root: { p: [0, 0.94, -0.16], r: [24, 0, 0] } },
    ],
  },
  plank: {
    props: ['mat'], camera: cam(70, 15, 3.0, [0, 0.3, -0.2]),
    keys: [
      { d: 2.0, cue: 'Elbows under shoulders, body straight', work: true, root: plankLine(0.17, -0.95, 0.34), spine: [0, 0, 0], legs: toesFeet, arms: { ik: [0.14, 0.05, 0.7], pole: [0, -1, -0.3] } },
      { d: 2.0, cue: 'Brace abs, squeeze glutes, keep breathing', work: true, spine: [-1.5, 0, 0] },
    ],
  },
  bodyweight_squat: {
    props: ['mat'], camera: cam(60, 8, 3.2, [0, 0.85, 0]),
    keys: [
      { d: 0.4, cue: 'Feet shoulder-width, toes slightly out', root: { p: [0, 0.98, 0] }, legs: feet(0.16, 0, 15, [0.3, 0, 1]), arms: { fk: [8, 6, 0], bend: 10 } },
      { d: 1.6, cue: 'Sit back, arms forward for balance' },
      { d: 0.3, cue: 'Thighs parallel, heels down', root: { p: [0, 0.56, -0.22], r: [32, 0, 0] }, spine: [6, 0, 0], neck: [-24, 0, 0], arms: { fk: [85, 8, 0], bend: 5 } },
      { d: 1.0, cue: 'Stand up tall', work: true, root: { p: [0, 0.56, -0.22], r: [32, 0, 0] }, spine: [6, 0, 0], neck: [-24, 0, 0], arms: { fk: [85, 8, 0], bend: 5 } },
    ],
  },
  burpee: {
    props: ['mat'], camera: cam(70, 10, 3.6, [0, 0.6, -0.2]),
    keys: [
      { d: 0.5, cue: 'Stand tall', root: { p: [0, 0.99, 0] }, legs: feet(0.12, 0), arms: { ik: [0.29, 1.16, 0.44], pole: [0.6, -1, -0.3] } },
      { d: 0.35, cue: 'Squat and plant hands', root: { p: [0, 0.58, -0.3], r: [82, 0, 0] }, neck: [-20, 0, 0], arms: { ik: [0.22, 0.07, 0.42], pole: [0.5, 0.5, -1] } },
      { d: 0.35, cue: 'Jump (or step) back to plank', root: { p: [0, 0.58, -0.3], r: [82, 0, 0] } },
      { d: 0.6, cue: 'Optional push-up, hips level', work: true, root: plankTop, neck: [0, 0, 0], legs: toesFeet },
      { d: 0.6, cue: 'Push back up', root: plankBottom },
      { d: 0.35, cue: 'Jump feet back to hands', root: plankTop },
      { d: 0.35, cue: 'Stand up', root: { p: [0, 0.58, -0.3], r: [82, 0, 0] }, neck: [-20, 0, 0], legs: feet(0.12, 0) },
      { d: 0.35, cue: 'Jump, reach overhead', root: { p: [0, 0.99, 0], r: [0, 0, 0] }, neck: [0, 0, 0], arms: { ik: [0.29, 1.16, 0.44], pole: [0.6, -1, -0.3] } },
      { d: 0.35, cue: 'Land softly', work: true, root: { p: [0, 1.08, 0.02] }, legs: { ik: [0.12, 0.2, 0.02], pole: [0, 0, 1], end: [35, 0, 0] }, arms: { ik: [0.26, 2.2, 0.14], pole: [1, -0.3, 0] } },
    ],
  },
  mountain_climber: {
    props: ['mat'], camera: cam(70, 12, 3.0, [0, 0.35, -0.2]),
    keys: [
      { d: 0.25, cue: 'Hands under shoulders, hips level', root: plankTop, arms: { ik: [0.22, 0.07, 0.42], pole: [0.3, 0, -1] }, legs: toesFeet },
      { d: 0.3, cue: 'Drive left knee to chest', work: true, legs: { l: { ik: [0.1, 0.27, -0.22], pole: [0, -1, 0.6], end: [70, 0, 0] }, r: { ik: [-0.1, 0.17, -0.95], pole: [0, -1, 0.2], end: [100, 0, 0] } } },
      { d: 0.25, cue: 'Switch', legs: toesFeet },
      { d: 0.3, cue: 'Drive right knee to chest', work: true, legs: { l: { ik: [0.1, 0.17, -0.95], pole: [0, -1, 0.2], end: [100, 0, 0] }, r: { ik: [-0.1, 0.27, -0.22], pole: [0, -1, 0.6], end: [70, 0, 0] } } },
    ],
  },
  glute_bridge: {
    props: ['mat'], camera: cam(80, 15, 2.8, [0, 0.25, 0]),
    keys: [
      { d: 0.4, cue: 'Feet hip-width, close to the glutes', root: { p: [0, 0.11, 0.02], r: [-90, 0, 0] }, legs: { ik: [0.12, 0.07, 0.46], pole: [0, 1, 0.3] }, arms: { ik: [0.25, 0.05, -0.02], pole: [0, 1, 0] } },
      { d: 1.0, cue: 'Drive through the heels', work: true, neck: [0, 0, 0] },
      { d: 1.0, cue: 'Squeeze glutes: shoulders–hips–knees in line', work: true, root: { p: [0, 0.43, -0.09], r: [-130, 0, 0] }, neck: [42, 0, 0] },
      { d: 1.5, cue: 'Lower slowly', root: { p: [0, 0.43, -0.09], r: [-130, 0, 0] }, neck: [42, 0, 0] },
    ],
  },
  hanging_leg_raise: {
    props: ['pullupBar'], camera: cam(75, 8, 3.6, [0, 1.5, 0]),
    keys: [
      { d: 0.4, cue: 'Hang still, shoulders engaged', root: { p: [0, 1.05, 0] }, arms: { grip: 0.3, gy: -0.04, pole: [0, -1, 0.5] }, bar: [0, 2.35, 0], legs: { fk: [0, 2, 0], bend: 4 } },
      { d: 1.2, cue: 'Curl the pelvis up as the legs rise', work: true },
      { d: 0.3, cue: 'Legs to hip height or higher', root: { p: [0, 1.08, 0.02], r: [-14, 0, 0] }, legs: { fk: [95, 2, 0], bend: 6 } },
      { d: 1.6, cue: 'Lower without swinging', root: { p: [0, 1.08, 0.02], r: [-14, 0, 0] }, legs: { fk: [95, 2, 0], bend: 6 } },
    ],
  },

  // ───────────────────────────── YOGA ─────────────────────────────
  downward_dog: {
    props: ['mat'], camera: cam(75, 10, 3.2, [0, 0.45, 0]),
    keys: [
      { d: 1.2, cue: 'Enter with bent knees, heels lifted', root: { p: [0, 0.8, -0.07], r: [138, 0, 0] }, neck: [0, 0, 0], arms: { ik: [0.24, 0.07, 0.83], pole: [0.6, 0, -1] }, legs: { ik: [0.12, 0.17, -0.45], pole: [0, -0.5, 1], end: [55, 0, 0] } },
      { d: 1.5, cue: 'Press palms down, lift hips up and back', work: true },
      { d: 3.0, cue: 'Hold: long spine, heels reach toward the floor', work: true, root: { p: [0, 0.82, -0.09], r: [140, 0, 0] }, legs: { ik: [0.12, 0.09, -0.5], pole: [0, -0.3, 1], end: [22, 0, 0] } },
      { d: 1.2, cue: 'Bend knees to come out', root: { p: [0, 0.82, -0.09], r: [140, 0, 0] }, legs: { ik: [0.12, 0.09, -0.5], pole: [0, -0.3, 1], end: [22, 0, 0] } },
    ],
  },
  warrior_2: {
    props: ['mat'], camera: cam(10, 8, 3.6, [0, 0.95, 0]),
    keys: [
      { d: 0.8, cue: 'Wide stance, front foot turned out', root: { p: [0, 0.86, 0] }, arms: { fk: [0, 8, 0], bend: 5 }, legs: { l: { ik: [0.55, 0.07, 0], pole: [1, 0.6, 0.3], end: [0, 90, 0] }, r: { ik: [-0.55, 0.07, 0], pole: [0, 0, 1], end: [0, 12, 0] } } },
      { d: 1.5, cue: 'Bend the front knee over the ankle; arms out' },
      { d: 4.0, cue: 'Hold: torso stacked, gaze over front hand', work: true, root: { p: [0.07, 0.68, 0] }, arms: { fk: [0, 90, 0], bend: 0 }, neck: [0, 70, 0] },
      { d: 1.2, cue: 'Straighten and lower the arms', root: { p: [0.07, 0.68, 0] }, arms: { fk: [0, 90, 0], bend: 0 }, neck: [0, 70, 0] },
    ],
  },
  tree_pose: {
    hand: { kind: 'free', pron: 95, curl: 0 }, props: ['mat'], camera: cam(25, 8, 3.2, [0, 1.0, 0]),
    keys: [
      { d: 0.6, cue: 'Stand tall, weight into the right foot', root: { p: [0, 0.99, 0] }, legs: { l: { ik: [0.1, 0.07, 0], pole: [0, 0, 1] }, r: { ik: [-0.1, 0.07, 0], pole: [0, 0, 1] } }, arms: { ik: [0.25, 0.91, 0.02], pole: [0, 0, -1] } },
      { d: 1.2, cue: 'Place the left foot on the inner calf or thigh — never the knee' },
      { d: 1.0, cue: 'Hands to chest', root: { p: [-0.05, 0.98, 0] }, legs: { l: { ik: [0.0, 0.6, 0.04], pole: [1, 0, 0.3], end: [90, 0, -90] }, r: { ik: [-0.1, 0.07, 0], pole: [0, 0, 1] } }, arms: { ik: [0.03, 1.22, 0.24], pole: [1, -0.6, 0] } },
      { d: 0.8, cue: 'Reach the arms up', arms: { ik: [0.12, 1.75, 0.27], pole: [1, -0.4, 0.2] } },
      { d: 4.0, cue: 'Hold: hips level, reach up, breathe', work: true, arms: { ik: [0.05, 2.21, 0.02], pole: [1, 0, 0] } },
      { d: 0.7, cue: 'Release and switch sides', arms: { ik: [0.05, 2.21, 0.02], pole: [1, 0, 0] } },
      { d: 0.7, cue: 'Release and switch sides', arms: { ik: [0.3, 1.5, 0.3], pole: [1, -0.4, 0] } },
    ],
  },
  childs_pose: {
    props: ['mat'], camera: cam(75, 12, 3.0, [0, 0.3, 0.05]),
    keys: [
      { d: 0.8, cue: 'Start on hands and knees', root: { p: [0, 0.52, 0.05], r: [78, 0, 0] }, neck: [0, 0, 0], legs: { ik: [0.12, 0.08, -0.42], pole: [0, -1, 0.5], end: [180, 0, 0] }, arms: { ik: [0.22, 0.06, 0.55], pole: [0, 0, -1] } },
      { d: 2.0, cue: 'Sink hips back toward the heels' },
      { d: 4.0, cue: 'Hold: forehead down, arms long, breathe into the back', work: true, root: { p: [0, 0.3, -0.33], r: [100, 0, 0] }, neck: [25, 0, 0], arms: { ik: [0.25, 0.05, 0.88], pole: [0, 1, -0.3] } },
      { d: 1.5, cue: 'Walk hands back to come up', root: { p: [0, 0.3, -0.33], r: [100, 0, 0] }, neck: [25, 0, 0], arms: { ik: [0.25, 0.05, 0.88], pole: [0, 1, -0.3] } },
    ],
  },
  cobra: {
    props: ['mat'], camera: cam(70, 12, 3.0, [0, 0.25, 0]),
    keys: [
      { d: 0.8, cue: 'Lie face down, hands under shoulders', root: { p: [0, 0.135, 0], r: [90, 0, 0] }, spine: [0, 0, 0], neck: [0, 0, 0], legs: { ik: [0.1, 0.1, -0.88], pole: [0, -1, 0], end: [180, 0, 0] }, arms: { ik: [0.24, 0.05, 0.4], pole: [0.3, 1, -0.5] } },
      { d: 1.5, cue: 'Lift the chest; legs and hips stay down', work: true },
      { d: 3.0, cue: 'Hold: elbows bent and hugged in, shoulders away from ears', work: true, spine: [-44, 0, 0], neck: [-8, 0, 0] },
      { d: 1.5, cue: 'Lower slowly', spine: [-44, 0, 0], neck: [-8, 0, 0] },
    ],
  },
  cat_cow: {
    props: ['mat'], camera: cam(85, 10, 2.8, [0, 0.4, 0.1]),
    keys: [
      { d: 1.8, cue: 'Inhale — Cow: belly drops, chest and gaze lift', work: true, root: { p: [0, 0.52, 0.05], r: [92, 0, 0] }, spine: [-22, 0, 0], neck: [-25, 0, 0], legs: { ik: [0.12, 0.08, -0.42], pole: [0, -1, 0.5], end: [180, 0, 0] }, arms: { ik: [0.22, 0.06, 0.55], pole: [0, 0, -1] } },
      { d: 1.8, cue: 'Exhale — Cat: round the spine, tuck chin and tailbone', work: true, root: { p: [0, 0.52, 0.05], r: [62, 0, 0] }, spine: [30, 0, 0], neck: [30, 0, 0] },
    ],
  },

  // ─────────────────────────── STRETCHING ───────────────────────────
  hamstring_stretch: {
    props: ['mat', 'wallFront'], camera: cam(55, 18, 3.0, [0, 0.4, 0.1]),
    keys: [
      { d: 1.0, cue: 'Lie down, raise one leg, heel on the wall', root: { p: [0, 0.11, 0.0], r: [-90, 0, 0] }, arms: { ik: [0.25, 0.05, -0.04], pole: [0, 1, 0] }, legs: { l: { ik: [0.1, 0.62, 0.26], pole: [0, 0.4, -1], end: [-90, 0, 0] }, r: { ik: [-0.1, 0.08, 0.9], pole: [0, 1, 0] } } },
      { d: 1.5, cue: 'Gently straighten the knee' },
      { d: 5.0, cue: 'Hold ~30 s at mild tension — no bouncing', work: true, legs: { l: { ik: [0.1, 0.92, 0.26], pole: [0, 0.4, -1], end: [-90, 0, 0] }, r: { ik: [-0.1, 0.08, 0.9], pole: [0, 1, 0] } } },
      { d: 1.2, cue: 'Release, then switch legs', legs: { l: { ik: [0.1, 0.92, 0.26], pole: [0, 0.4, -1], end: [-90, 0, 0] }, r: { ik: [-0.1, 0.08, 0.9], pole: [0, 1, 0] } } },
    ],
  },
  quad_stretch: {
    hand: { kind: 'free', pron: 100, curl: 0.6 }, props: ['wallRight'], camera: cam(70, 8, 3.0, [0, 1.0, 0]),
    keys: [
      { d: 0.8, cue: 'Stand tall, hand on the wall', root: { p: [0, 0.99, 0] }, legs: { l: { ik: [0.1, 0.07, 0], pole: [0, 0, 1] }, r: { ik: [-0.1, 0.07, 0], pole: [0, 0, 1] } }, arms: { l: { ik: [0.25, 0.91, 0.02], pole: [0, 0, -1] }, r: { ik: [-0.56, 1.2, 0.0], pole: [0, -1, 0] } } },
      { d: 1.4, cue: 'Bend the knee, hold the ankle' },
      { d: 5.0, cue: 'Hold ~30 s: knees together, abs braced', work: true, root: { p: [-0.02, 0.98, 0] }, legs: { l: { ik: [0.12, 0.86, -0.17], pole: [0, -1, 0.05], end: [-30, 0, 0] }, r: { ik: [-0.1, 0.07, 0], pole: [0, 0, 1] } }, arms: { l: { ik: [0.16, 0.93, -0.16], pole: [0.4, 0, -1] }, r: { ik: [-0.56, 1.2, 0.0], pole: [0, -1, 0] } } },
      { d: 1.2, cue: 'Release, switch sides', root: { p: [-0.02, 0.98, 0] }, legs: { l: { ik: [0.12, 0.86, -0.17], pole: [0, -1, 0.05], end: [-30, 0, 0] }, r: { ik: [-0.1, 0.07, 0], pole: [0, 0, 1] } }, arms: { l: { ik: [0.16, 0.93, -0.16], pole: [0.4, 0, -1] }, r: { ik: [-0.56, 1.2, 0.0], pole: [0, -1, 0] } } },
    ],
  },
  hip_flexor_stretch: {
    hand: { kind: 'free', pron: 150, curl: 0.25 }, props: ['mat'], camera: cam(85, 8, 3.0, [0, 0.6, 0]),
    keys: [
      { d: 0.8, cue: 'Kneel on one knee, other foot forward', root: { p: [0, 0.55, -0.03] }, arms: { ik: [0.09, 0.6, 0.3], pole: [0.6, -0.4, -1] }, legs: { l: { ik: [0.11, 0.07, 0.5], pole: [0, 0.5, 1] }, r: { ik: [-0.11, 0.08, -0.45], pole: [0, -1, 0.3], end: [170, 0, 0] } } },
      { d: 1.5, cue: 'Back straight, tuck the pelvis slightly' },
      { d: 5.0, cue: 'Shift weight forward; hold ~30 s', work: true, root: { p: [0, 0.5, 0.13] }, arms: { ik: [0.09, 0.585, 0.38], pole: [0.6, -0.4, -1] } },
      { d: 1.2, cue: 'Ease back, switch sides', root: { p: [0, 0.5, 0.13] }, arms: { ik: [0.09, 0.585, 0.38], pole: [0.6, -0.4, -1] } },
    ],
  },
  chest_doorway_stretch: { view2d: 'front',
    props: ['doorway'], camera: cam(35, 20, 3.4, [0, 1.1, 0]),
    keys: [
      { d: 0.8, cue: 'Forearms on the frame, elbows at shoulder height', root: { p: [0, 0.96, 0] }, legs: { l: { ik: [0.12, 0.07, 0.2], pole: [0, 0, 1] }, r: { ik: [-0.12, 0.07, -0.1], pole: [0, 0, 1] } }, arms: { ik: [0.5, 1.73, 0.1], pole: [0, -1, 0] } },
      { d: 1.5, cue: 'Step through gently' },
      { d: 5.0, cue: 'Hold ~30 s: stretch across the chest, ribs down', work: true, root: { p: [0, 0.95, 0.12], r: [6, 0, 0] } },
      { d: 1.2, cue: 'Step back to release', root: { p: [0, 0.95, 0.12], r: [6, 0, 0] } },
    ],
  },
  shoulder_stretch: {
    camera: cam(75, 10, 2.8, [0, 1.2, 0]),
    keys: [
      { d: 0.8, cue: 'Stand tall, shoulders relaxed', arms: { l: { fk: [0, 6, 0], bend: 6 }, r: { ik: [-0.25, 0.91, 0.02], pole: [0, 0, -1] } }, legs: { fk: [0, 3, 0], bend: 3 } },
      { d: 1.4, cue: 'Bring the left arm across the chest' },
      { d: 5.0, cue: 'Hold above the elbow ~30 s, no shrugging', work: true, arms: { l: { fk: [88, -80, 0], bend: 5 }, r: { ik: [-0.1, 1.41, 0.27], pole: [-0.5, -1, -0.1] } } },
      { d: 1.2, cue: 'Release, switch arms', arms: { l: { fk: [88, -80, 0], bend: 5 }, r: { ik: [-0.1, 1.41, 0.27], pole: [-0.5, -1, -0.1] } } },
    ],
  },
  ...GYM, ...BODY, ...YOGA, ...STRETCH, ...MORE,
};
