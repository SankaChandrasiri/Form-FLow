import type { Motion, V3 } from './types';
import { crossed, onHips, a, alt, at, box, cable, crossBench, feet, flatBench, flow, hold, inclineBench, lr, plyo, rep, root, seat, seatBack } from './moves';

const onHipR = { ...onHips, ik: [-0.2, 0.05, 0.02] as V3, pole: [-1, 0.1, -0.7] as V3 };
const stand = feet(0.12, 0, 6), up = root(0.99), soft = a(0, 6, 8);
const under = { kind: 'free' as const, pron: 0, curl: 1 }, neutral = { kind: 'free' as const, pron: 90, curl: 1 }, over = { kind: 'free' as const, pron: 175, curl: 1 };
const barUnder = { kind: 'barX' as const, pron: 0, curl: 1, under: true };
const DB = { props: ['dumbbells' as const], hand: neutral };
const incR = root(0.55, 0.15, -55), incLegs = at([0.24, 0.07, 0.58], [0.4, 1, 0.5]);
const sitR = root(0.575, 0, -4), sitLegs = at([0.2, 0.07, 0.44], [0.3, 0.4, 1]);
const lieR = root(0.57, 0.3, -90), lieLegs = at([0.26, 0.07, 0.78], [0.3, 1, 0.2]);
const hingeLegs = feet(0.12, 0, 5);
const goblet = (y: number, z: number, x = 0) => lr(at([x + 0.055, y, z], [0.7, -1, 0]), at([x - 0.055, y, z], [-0.7, -1, 0]));

export const GYM: Record<string, Motion> = {
  // ── barbell, lower body ──
  front_squat: rep(40, { root: root(0.98, 0.01, 3), legs: feet(0.15, 0, 18, [0.4, 0, 1]), arms: { grip: 0.21, gy: 0.0, gz: 0.03, pole: [0.25, -0.1, 1] } }, { root: root(0.47, -0.1, 14), spine: [5, 0, 0], neck: [-12, 0, 0] },
    ['Bar on the front shoulders, elbows high', 'Sit down between the hips, chest up', 'Elbows stay up at the bottom', 'Drive up without tipping forward'], { props: ['barbell'], barAttach: 'front', down: true }),
  sumo_deadlift: rep(25, { root: root(0.56, -0.2, 48), neck: [-28, 0, 0], legs: feet(0.36, 0, 38, [0.9, 0, 0.6]), arms: { grip: 0.15, gy: 0.04, pole: [0, 0, -1] }, bar: [0, 0.225, 0.05] }, { root: root(0.915), neck: [0, 0, 0], bar: [0, 0.755, 0.11] },
    ['Wide stance, toes out, hands inside the knees', 'Push the floor apart, chest up', 'Stand tall, glutes tight', 'Lower with the bar close'], { props: ['barbell'] }),
  romanian_deadlift: rep(60, { root: root(0.985), legs: hingeLegs, arms: { grip: 0.24, gy: 0.04, pole: [0.1, 0, -1] }, bar: [0, 0.825, 0.12] }, { root: root(0.945, -0.2, 72), neck: [-25, 0, 0], bar: [0, 0.5, 0.1] },
    ['Stand tall, knees soft', 'Push the hips back, bar down the legs', 'Stop when the hamstrings are tight', 'Drive the hips forward to stand'], { props: ['barbell'], down: true }),
  barbell_hip_thrust: rep(38, { root: root(0.21, 0.1, -57), neck: [20, 0, 0], legs: at([0.17, 0.07, 0.63], [0.1, 1, 0.3]), arms: { grip: 0.36, gy: 0.03, pole: [1, 0.3, -0.5] }, bar: [0, 0.345, 0.2] }, { root: root(0.475, 0.16, -88), neck: [30, 0, 0], bar: [0, 0.615, 0.19] },
    ['Upper back on the bench, bar over the hips', 'Drive through the heels', 'Hips level with knees and shoulders', 'Lower under control'], { props: ['barbell'], parts: crossBench(-0.44, 0.4) }),
  good_morning: rep(65, { root: root(0.98, 0.02, 4), neck: [0, 0, 0], legs: hingeLegs, arms: { grip: 0.41, pole: [0.55, -1, -0.35] } }, { root: root(0.945, -0.2, 62), neck: [-18, 0, 0] },
    ['Light bar on the upper back, brace', 'Push the hips back, spine straight', 'Stop before the back rounds', 'Squeeze the glutes to stand'], { props: ['barbell'], barAttach: 'back', down: true }),
  barbell_calf_raise: rep(55, { root: root(0.985, 0.02, 3), legs: feet(0.11, 0, 4), arms: { grip: 0.41, pole: [0.55, -1, -0.35] } }, { root: root(1.055, 0.055, 3), legs: at([0.11, 0.148, 0.035], [0.1, 0, 1], [36, 4, 0]) },
    ['Bar on the upper back, legs straight', 'Rise onto the balls of the feet', 'Pause at the top', 'Lower the heels slowly'], { props: ['barbell'], barAttach: 'back', t: [0.4, 0.9, 0.7, 1.5] }),

  // ── barbell, upper body ──
  incline_bench_press: rep(60, { root: incR, neck: [8, 0, 0], legs: incLegs, arms: { grip: 0.3, gy: 0.03, pole: [0.8, -1, 0.3] }, bar: [0, 1.42, -0.2] }, { bar: [0, 0.98, -0.06] },
    ['Shoulder blades back, feet flat', 'Lower to the upper chest', 'Light touch, no bounce', 'Press up over the shoulders'], { props: ['barbell'], parts: inclineBench, down: true, el: 14 }),
  close_grip_bench_press: rep(60, { root: lieR, legs: lieLegs, arms: { grip: 0.17, gy: 0.03, pole: [0.25, -1, 0.9] }, bar: [0, 1.165, -0.2] }, { bar: [0, 0.765, -0.03] },
    ['Hands about shoulder-width', 'Lower with elbows close to the ribs', 'Touch the lower chest', 'Press up by straightening the elbows'], { props: ['barbell'], parts: flatBench, down: true, el: 22 }),
  upright_row: rep(30, { root: up, legs: stand, arms: { grip: 0.2, gy: 0.04, pole: [1, 0.3, 0.1] }, bar: [0, 0.83, 0.12] }, { bar: [0, 1.29, 0.15] },
    ['Shoulder-width grip, stand tall', 'Lead with the elbows, bar close', 'Elbows no higher than the shoulders', 'Lower slowly'], { props: ['barbell'] }),
  barbell_curl: rep(55, { root: up, legs: stand, arms: a(0, 5, 6) }, { arms: a(10, 5, 135) }, ['Palms forward, elbows by your sides', 'Curl without swinging', 'Squeeze at the top', 'Lower to straight arms'], { props: ['barbell'], barAttach: 'hands', hand: under }),
  reverse_curl: rep(55, { root: up, legs: stand, arms: a(2, 5, 8) }, { arms: a(10, 5, 122) }, ['Palms facing back, wrists straight', 'Curl with the elbows still', 'Knuckles up at the top', 'Lower slowly'], { props: ['barbell'], barAttach: 'hands', hand: over }),
  skull_crusher: rep(65, { root: lieR, legs: lieLegs, arms: a(96, -4, 6) }, { arms: a(102, -4, 100) }, ['Arms straight over the shoulders', 'Bend only the elbows', 'Bar near the forehead', 'Straighten the elbows'], { props: ['barbell'], barAttach: 'hands', hand: over, parts: flatBench, down: true, el: 20 }),
  barbell_shrug: rep(30, { root: up, legs: stand, arms: a(6, 7, 4), shrug: 0 }, { shrug: 17 }, ['Arms long, bar at the thighs', 'Lift the shoulders straight up', 'Pause, do not roll', 'Lower fully'], { props: ['barbell'], barAttach: 'hands', hand: over, t: [0.4, 0.8, 0.6, 1.4] }),
  push_press: flow(60, [
    [0.4, 'Bar on the front shoulders', { root: up, legs: stand, arms: { grip: 0.25, gy: -0.01, pole: [0.25, -1, 1] }, bar: [0, 1.49, 0.16], neck: [-6, 0, 0] }],
    [0.3, 'Short, straight dip', { root: root(0.88, 0.0, 0), bar: [0, 1.38, 0.16] }],
    [0.5, 'Drive the legs, then press', { root: up, bar: [0, 1.62, 0.13] }, true],
    [0.6, 'Lock out over the mid-foot', { neck: [0, 0, 0], bar: [0, 2.22, 0.02] }, true],
    [1.4, 'Bring the bar back to the shoulders', {}]], { props: ['barbell'] }),

  // ── dumbbell, lower body ──
  goblet_squat: rep(45, { root: root(0.98), legs: feet(0.17, 0, 20, [0.45, 0, 1]), arms: goblet(1.25, 0.2) }, { root: root(0.46, -0.1, 16), spine: [6, 0, 0], neck: [-12, 0, 0], arms: goblet(0.74, 0.25) },
    ['Hold the weight at your chest', 'Sit down between the knees', 'Elbows inside the knees, chest up', 'Push the floor away'], { props: ['goblet'], hand: { ...neutral, curl: 0.7 }, down: true }),
  dumbbell_rdl: rep(65, { root: root(0.985), legs: hingeLegs, arms: a(8, 6, 6) }, { root: root(0.945, -0.2, 70), neck: [-25, 0, 0], arms: a(70, 3, 5) },
    ['Weights in front of the thighs', 'Push the hips back', 'Flat back, weights near the shins', 'Squeeze the glutes to stand'], { props: ['dumbbells'], hand: { ...neutral, pron: 150 }, down: true }),
  bulgarian_split_squat: rep(80, { root: root(0.92, -0.05, 6), arms: a(4, 8, 5), legs: lr(at([0.11, 0.07, 0.24], [0.1, 0, 1]), at([-0.11, 0.53, -0.66], [0, -1, 0.5], [165, 0, 0])) }, { root: root(0.54, -0.1, 16), neck: [-10, 0, 0], arms: a(16, 8, 5) },
    ['Back foot on the bench, front foot forward', 'Lower straight down', 'Front thigh near parallel', 'Push through the front foot'], { ...DB, parts: crossBench(-0.74), down: true }),
  step_up: rep(75, { root: root(0.965, 0.03, 8), arms: a(8, 7, 5), legs: lr(at([0.11, 0.47, 0.36], [0.1, 0.2, 1]), at([-0.11, 0.07, 0.0], [-0.1, 0, 1])) }, { root: root(1.38, 0.35, 2), arms: a(0, 7, 5), legs: lr(at([0.11, 0.47, 0.36], [0.1, 0.2, 1]), at([-0.11, 0.62, 0.17], [-0.1, 0.2, 1], [25, 0, 0])) },
    ['Whole foot on the box, lean slightly', 'Push through the top foot', 'Stand tall on the box', 'Lower slowly, same leg'], { ...DB, parts: [plyo(0.46, 0.4)] }),
  side_lunge: rep(10, { root: root(0.84), legs: at([0.44, 0.07, 0], [0.3, 0, 1], [0, 10, 0]), arms: goblet(1.12, 0.2) }, { root: root(0.54, -0.18, 32, 0.27), neck: [-18, 0, 0], arms: goblet(0.8, 0.27, 0.27) },
    ['Wide stance, weight at the chest', 'Sit into one hip, other leg straight', 'Both feet flat, knee over toes', 'Push back to the middle'], { props: ['goblet'], hand: { ...neutral, curl: 0.7 }, down: true }),
  single_leg_rdl: rep(80, { root: root(0.985), legs: lr(a(0, 2, 4), at([-0.06, 0.07, 0], [0, 0, 1])), arms: a(4, 6, 5) }, { root: root(0.955, -0.09, 78), neck: [-25, 0, 0], legs: lr(a(2, 0, 4), at([-0.06, 0.07, 0], [0, 0, 1])), arms: a(78, 4, 5) },
    ['Stand on one leg, knee soft', 'Tip forward as the free leg goes back', 'Hips level, body in one line', 'Pull through the hip to stand'], { ...DB, down: true }),

  // ── dumbbell, chest and shoulders ──
  dumbbell_bench_press: rep(55, { root: lieR, legs: lieLegs, arms: at([0.19, 1.15, -0.2], [1, -0.6, 0.4]) }, { arms: at([0.4, 0.72, -0.1], [0.8, -1, 0.3]) }, ['Weights over the shoulders', 'Lower to the sides of the chest', 'Elbows about 45° from the body', 'Press up and slightly in'], { ...DB, parts: flatBench, down: true, el: 22 }),
  incline_dumbbell_press: rep(55, { root: incR, neck: [8, 0, 0], legs: incLegs, arms: at([0.2, 1.42, -0.2], [1, -0.6, 0.3]) }, { arms: at([0.4, 0.97, -0.05], [0.8, -1, 0.2]) }, ['Bench at about 30°', 'Lower beside the upper chest', 'Wrists over the elbows', 'Press up over the shoulders'], { ...DB, parts: inclineBench, down: true, el: 14 }),
  dumbbell_fly: rep(30, { root: lieR, legs: lieLegs, arms: a(92, 2, 14) }, { arms: a(88, 82, 24) }, ['Palms facing, elbows slightly bent', 'Open the arms in a wide arc', 'Stop level with the chest', 'Close the arms, same elbow bend'], { ...DB, parts: flatBench, down: true, el: 28 }),
  dumbbell_shoulder_press: rep(30, { root: sitR, legs: sitLegs, arms: at([0.34, 1.16, 0.05], [1, -1, 0.15]) }, { arms: at([0.2, 1.74, 0.02], [1, -0.3, 0.1]) }, ['Back on the pad, weights at the ears', 'Press up without arching', 'Arms straight, weights over the shoulders', 'Lower to ear level'], { ...DB, parts: seatBack }),
  arnold_press: rep(30, { root: sitR, legs: sitLegs, arms: at([0.1, 1.12, 0.24], [0.4, -1, 0.7]), pron: 0 }, { arms: at([0.2, 1.74, 0.02], [1, -0.3, 0.1]), pron: 90 }, ['Start with palms facing you', 'Turn the palms out as you press', 'Finish with palms forward', 'Reverse the turn on the way down'], { ...DB, parts: seatBack }),
  front_raise: rep(65, { root: up, legs: stand, arms: a(6, 5, 6) }, { arms: a(86, 4, 6) }, ['Palms facing the thighs', 'Raise forward, no swing', 'Stop at shoulder height', 'Lower slowly'], { props: ['dumbbells'], hand: over }),
  rear_delt_fly: rep(25, { root: root(0.94, -0.18, 68), neck: [-20, 0, 0], legs: hingeLegs, arms: a(70, 3, 16) }, { arms: a(74, 78, 16) }, ['Hinge forward, back flat', 'Open the arms out to the sides', 'Weights at shoulder height', 'Lower without swinging'], { ...DB }),
  one_arm_row: rep(60, { root: root(0.87, -0.02, 74), neck: [-20, 0, 0], legs: lr(at([0.22, 0.07, -0.12], [0.2, 0, 1]), at([-0.11, 0.53, -0.42], [0, -1, 0.5], [180, 0, 0])), arms: lr(a(74, 2, 5), at([-0.17, 0.53, 0.46], [-0.3, 0, -1])) }, { arms: lr(a(-12, 9, 82), at([-0.17, 0.53, 0.46], [-0.3, 0, -1])) },
    ['Hand and knee on the bench, back flat', 'Pull the elbow toward the hip', 'Pause beside the ribs', 'Lower to a straight arm'], { props: ['dumbbellL'], hand: neutral, palmsAt: 0.45, parts: [box([0.28, 0.07, 1.25], [-0.15, 0.415, 0]), box([0.2, 0.38, 0.06], [-0.15, 0.19, -0.5], 0, 'frame'), box([0.2, 0.38, 0.06], [-0.15, 0.19, 0.5], 0, 'frame')] }),
  chest_supported_row: rep(60, { root: root(0.74, -0.27, 50), neck: [-15, 0, 0], legs: at([0.17, 0.15, -0.82], [0.1, -1, 0.6], [55, 0, 0]), arms: a(50, 4, 5) }, { arms: a(-22, 16, 80) },
    ['Chest on the incline pad', 'Pull the elbows back', 'Squeeze the shoulder blades', 'Lower to straight arms'], { ...DB, parts: [box([0.3, 0.06, 0.85], [0, 0.79, 0.07], -40), box([0.07, 0.6, 0.07], [0, 0.3, 0.12], 0, 'frame'), box([0.3, 0.05, 0.9], [0, 0.03, 0], 0, 'frame')] }),
  dumbbell_pullover: rep(80, { root: lieR, legs: lieLegs, arms: a(92, -11, 16) }, { arms: a(168, -11, 26) }, ['One weight over the chest', 'Lower it behind the head in an arc', 'Ribs down, elbows slightly bent', 'Pull back over the chest'], { props: ['goblet'], hand: { ...neutral, curl: 0.7 }, parts: flatBench, down: true, el: 16 }),

  // ── arms ──
  hammer_curl: rep(55, { root: up, legs: stand, arms: a(0, 6, 5) }, { arms: a(10, 6, 132) }, ['Palms face each other', 'Curl with the elbows still', 'Thumbs toward the shoulders', 'Lower slowly'], { ...DB }),
  concentration_curl: rep(35, { root: root(0.575, -0.02, 38), neck: [10, 0, 0], legs: at([0.34, 0.07, 0.36], [0.9, 0.3, 1], [0, 25, 0]), arms: lr(a(42, 4, 8), at([-0.31, 0.6, 0.22], [-1, 0.2, -0.4])) }, { arms: lr(a(42, -4, 128), at([-0.31, 0.6, 0.22], [-1, 0.2, -0.4])) },
    ['Elbow against the inner thigh', 'Curl toward the shoulder', 'Upper arm stays still', 'Lower to a straight arm'], { props: ['dumbbellL'], hand: under, parts: seat }),
  incline_curl: rep(65, { root: incR, neck: [8, 0, 0], legs: incLegs, arms: a(-50, 8, 5) }, { arms: a(-40, 8, 128) }, ['Lie back, arms hanging down', 'Curl without moving the elbows', 'Squeeze at the top', 'Lower to a full stretch'], { props: ['dumbbells'], hand: under, parts: inclineBench, el: 12 }),
  triceps_kickback: rep(75, { root: root(0.94, -0.18, 62), neck: [-20, 0, 0], legs: hingeLegs, arms: a(-8, 5, 88) }, { arms: a(-10, 5, 6) }, ['Upper arms along the body', 'Straighten the elbows back', 'Pause with straight arms', 'Bend only the elbows'], { ...DB }),
  dumbbell_shrug: rep(30, { root: up, legs: stand, arms: a(0, 7, 4), shrug: 0 }, { shrug: 17 }, ['Arms long at your sides', 'Lift the shoulders straight up', 'Pause at the top', 'Lower fully'], { ...DB, t: [0.4, 0.8, 0.6, 1.4] }),
  farmers_hold: hold(35, { root: root(0.985), legs: stand, arms: a(0, 9, 5), shrug: 0 }, { root: up, shrug: -3 }, ['Stand tall with heavy weights', 'Shoulders down, ribs down', 'Grip hard and breathe', 'Set the weights down safely'], { ...DB }),
  wrist_curl: rep(55, { root: root(0.575, -0.12, 30), neck: [10, 0, 0], legs: at([0.14, 0.07, 0.34], [0.05, 0.4, 1]), arms: at([0.15, 0.69, 0.4], [0.1, -0.7, -1]), wrist: -38 }, { wrist: 48 }, ['Forearms on the thighs, palms up', 'Curl only the wrists', 'Pause at the top', 'Lower slowly'], { props: ['dumbbells'], hand: under, parts: seat }),
  reverse_wrist_curl: rep(55, { root: root(0.575, -0.12, 30), neck: [10, 0, 0], legs: at([0.14, 0.07, 0.34], [0.05, 0.4, 1]), arms: at([0.15, 0.69, 0.4], [0.1, -0.7, -1]), wrist: 42 }, { wrist: -42 }, ['Forearms on the thighs, palms down', 'Lift the backs of the hands', 'Pause at the top', 'Lower slowly'], { props: ['dumbbells'], hand: over, parts: seat }),
  side_bend: rep(5, { root: up, legs: feet(0.14, 0, 8), spine: [0, 0, -26], neck: [0, 0, 4], arms: lr(a(0, 26, 4), onHipR) }, { spine: [0, 0, 16], arms: lr(a(0, 0, 4), onHipR) },
    ['Lower the weight down the side', 'Pull up with the opposite side', 'Stand tall, hips still', 'Lower slowly'], { props: ['dumbbellL'], hand: neutral }),

  // ── whole body ──
  renegade_row: alt(50, { root: root(0.42, -0.1, 73), legs: at([0.2, 0.17, -0.95], [0, -1, 0.2], [100, 0, 0]), arms: at([0.2, 0.13, 0.42], [0.4, 0.4, -1]) }, { arms: lr(at([0.24, 0.42, 0.22], [0.2, 1, -0.6]), at([-0.2, 0.13, 0.42], [-0.4, 0.4, -1])) }, { arms: lr(at([0.2, 0.13, 0.42], [0.4, 0.4, -1]), at([-0.24, 0.42, 0.22], [-0.2, 1, -0.6])) },
    ['Row one weight to the ribs', 'Put it down, hips level', 'Row the other side', 'Put it down, stay square'], { props: ['dumbbells', 'mat'], hand: neutral, t: [0.9, 0.9, 0.9, 0.9] }),
  thruster: flow(40, [
    [0.3, 'Weights at the shoulders', { root: up, legs: feet(0.16, 0, 16, [0.35, 0, 1]), arms: at([0.21, 1.47, 0.12], [0.6, -1, 0.7]) }],
    [1.3, 'Squat down', {}],
    [0.2, 'Chest up at the bottom', { root: root(0.5, -0.13, 20), spine: [4, 0, 0], neck: [-14, 0, 0], arms: at([0.21, 0.97, 0.17], [0.6, -1, 0.7]) }],
    [0.7, 'Drive up and press in one move', {}, true],
    [0.4, 'Lock out overhead', { root: up, spine: [0, 0, 0], neck: [0, 0, 0], arms: at([0.18, 2.02, 0.03], [1, -0.3, 0.2]) }, true],
    [0.9, 'Lower to the shoulders', {}]], { ...DB }),
  kettlebell_swing: rep(70, { root: root(0.87, -0.23, 60), neck: [-20, 0, 0], legs: feet(0.21, 0, 14, [0.25, 0, 1]), arms: a(20, -13, 4) }, { root: root(0.985, 0.02, -2), neck: [0, 0, 0], arms: a(84, -13, 6) },
    ['Hinge: weight back between the legs', 'Snap the hips forward', 'Stand tall, arms float to chest height', 'Let it swing back, hinge again'], { props: ['kettlebell'], hand: over, t: [0.12, 0.6, 0.12, 0.7] }),
  kettlebell_deadlift: rep(60, { root: root(0.6, -0.25, 52), neck: [-25, 0, 0], legs: feet(0.2, 0, 16, [0.3, 0, 1]), arms: a(55, -13, 3) }, { root: up, neck: [0, 0, 0], arms: a(10, -13, 3) },
    ['Weight between the feet, back flat', 'Push the floor away', 'Stand tall, glutes tight', 'Hinge back down'], { props: ['kettlebell'], hand: over }),

  // ── cables ──
  seated_cable_row: rep(70, { root: root(0.43, 0, 6), legs: at([0.12, 0.3, 0.76], [0.1, 1, 0.2], [-62, 0, 0]), arms: at([0.05, 0.88, 0.66], [0.6, -1, -0.2]) }, { root: root(0.43, 0, -3), arms: at([0.07, 0.72, 0.24], [0.35, -0.6, -1]) },
    ['Sit tall, arms long', 'Pull the elbows back', 'Handle to the belly, blades together', 'Reach forward slowly'], { hand: neutral, cables: [cable(0, 0.75, 1.35, 'hands')], parts: [box([0.3, 0.07, 0.7], [0, 0.28, 0.02]), box([0.24, 0.24, 0.5], [0, 0.12, 0.02], 0, 'frame'), box([0.5, 0.34, 0.04], [0, 0.28, 0.9], -28, 'frame'), { c: [0.014, 0.16, 'x'], at: [0, 0, 0.03], col: 'metal', on: 'hands' }] }),
  face_pull: rep(55, { root: root(0.97, 0, -4), legs: lr(at([0.12, 0.07, 0.16], [0.1, 0, 1]), at([-0.12, 0.07, -0.2], [-0.1, 0, 1])), arms: at([0.05, 1.5, 0.52], [1, -0.2, 0]) }, { arms: at([0.25, 1.62, 0.12], [1, 0, -0.3]) },
    ['Rope at face height, arms long', 'Pull toward the face, elbows high', 'Hands beside the ears', 'Return slowly'], { hand: { ...neutral, pron: 100 }, cables: [cable(0, 1.62, 1.4, 'L'), cable(0, 1.62, 1.4, 'R')] }),
  triceps_pushdown: rep(65, { root: root(0.98, 0, 6), legs: stand, arms: a(12, 4, 108) }, { arms: a(8, 4, 5) }, ['Elbows pinned to your sides', 'Push down until the arms are straight', 'Squeeze the triceps', 'Let the bar rise to elbow height'], { props: ['cableBar'], barAttach: 'hands', hand: over, cables: [cable(0, 2.12, 0.52, 'bar')] }),
  cable_crossover: rep(15, { root: root(0.96, 0, 10), legs: lr(at([0.1, 0.07, 0.24], [0, 0, 1]), at([-0.1, 0.07, -0.22], [0, 0, 1])), arms: a(35, 82, 22) }, { arms: a(48, -8, 18) },
    ['Step forward, arms open', 'Sweep the hands together', 'Squeeze the chest', 'Open slowly, elbows slightly bent'], { hand: neutral, cables: [cable(1.35, 2.0, -0.1, 'L'), cable(-1.35, 2.0, -0.1, 'R')] }),
  straight_arm_pulldown: rep(70, { root: root(0.965, -0.06, 22), neck: [-10, 0, 0], legs: stand, arms: a(132, 3, 10) }, { arms: a(14, 3, 8) }, ['Lean slightly, arms long', 'Sweep the bar to the thighs', 'Elbows stay almost straight', 'Let the arms rise slowly'], { props: ['cableBar'], barAttach: 'hands', hand: over, cables: [cable(0, 2.12, 0.9, 'bar')] }),
  cable_crunch: rep(75, { root: root(0.53, -0.04, 6), legs: at([0.11, 0.08, -0.44], [0, -1, 0.4], [175, 0, 0]), spine: [0, 0, 0], arms: a(135, 2, 132) }, { root: root(0.51, -0.1, 24), spine: [58, 0, 0], neck: [14, 0, 0] },
    ['Kneel, rope beside the head', 'Curl the ribs toward the hips', 'Round the back, hips still', 'Uncurl slowly'], { props: ['mat'], hand: neutral, cables: [cable(0, 2.12, 0.55, 'hands')] }),
  pallof_press: rep(30, { root: root(0.965), legs: feet(0.17, 0, 8), arms: at([0.03, 1.27, 0.22], [1, -0.7, 0]) }, { arms: at([0.03, 1.27, 0.5], [1, -0.7, 0]) }, ['Handle at the chest, side to the cable', 'Press straight out', 'Do not let the cable turn you', 'Bring it back slowly'], { hand: { ...neutral, curl: 0.8 }, t: [0.5, 1.1, 1.4, 1.2], cables: [cable(-1.3, 1.27, 0.2, 'hands')] }),
  cable_woodchop: rep(20, { root: { p: [0.03, 0.95, 0], r: [0, 18, 0] }, spine: [0, 26, 0], legs: feet(0.24, 0, 10), arms: lr(at([0.46, 1.66, 0.3], [0.6, -1, 0]), at([0.38, 1.6, 0.34], [-0.4, -1, 0.3])) }, { root: { p: [-0.05, 0.88, -0.05], r: [16, -20, 0] }, spine: [12, -30, 0], arms: lr(at([-0.26, 0.86, 0.42], [0.6, -0.6, 0]), at([-0.33, 0.8, 0.38], [-0.8, -0.4, -0.3])) },
    ['Hands high on the cable side', 'Pull down and across the body', 'Turn the hips and ribs together', 'Return slowly'], { hand: { ...neutral, curl: 0.9 }, cables: [cable(1.25, 2.05, 0.1, 'hands')] }),
  cable_curl: rep(60, { root: up, legs: stand, arms: a(6, 4, 8) }, { arms: a(12, 4, 130) }, ['Stand close, elbows at your sides', 'Curl the bar up', 'Squeeze, wrists straight', 'Lower against the cable'], { props: ['cableBar'], barAttach: 'hands', hand: under, cables: [cable(0, 0.14, 0.62, 'bar')] }),
  cable_kickback: rep(80, { root: root(0.965, -0.08, 22), neck: [-8, 0, 0], legs: lr(a(30, 2, 12), at([-0.09, 0.07, -0.02], [0, 0, 1])), arms: at([0.2, 1.1, 0.5], [0.5, -1, -0.2]) }, { legs: lr(a(-24, 2, 6), at([-0.09, 0.07, -0.02], [0, 0, 1])) },
    ['Hold the frame, lean slightly', 'Push the leg straight back', 'Squeeze the glute, no arching', 'Return slowly'], { hand: { ...neutral, curl: 0.9 }, cables: [cable(0.1, 0.12, 0.95, 'ankleL')], parts: [{ c: [0.018, 0.6, 'x'], at: [0, 1.1, 0.53], col: 'metal' }, box([0.05, 1.1, 0.05], [0.28, 0.55, 0.53], 0, 'frame'), box([0.05, 1.1, 0.05], [-0.28, 0.55, 0.53], 0, 'frame')] }),

  // ── machines ──
  leg_extension: rep(75, { root: root(0.68, 0, -8), legs: a(82, 3, 88), arms: at([0.26, 0.64, 0.06], [0.4, 0.3, -1]) }, { legs: a(82, 3, 8) }, ['Knees in line with the pivot', 'Straighten the knees', 'Pause, thighs tight', 'Lower slowly'], { hand: { ...neutral, curl: 0.8 }, parts: [box([0.42, 0.08, 0.5], [0, 0.53, 0.1]), box([0.36, 0.75, 0.07], [0, 0.95, -0.21], -8), box([0.3, 0.5, 0.4], [0, 0.25, 0.02], 0, 'frame'), { c: [0.045, 0.42, 'x'], at: [0, 0.07, 0.075], col: 'plate', on: 'ankles' }] }),
  lying_leg_curl: rep(75, { root: root(0.63, 0, 90), neck: [-12, 0, 0], legs: a(0, 3, 8), arms: at([0.24, 0.42, 0.5], [0.8, 0.2, 0.3]) }, { legs: a(2, 3, 108) }, ['Face down, pad above the heels', 'Curl the heels toward the glutes', 'Hips stay on the pad', 'Lower slowly'], { hand: { ...neutral, curl: 0.9 }, parts: [box([0.42, 0.08, 1.25], [0, 0.465, 0.22]), box([0.3, 0.42, 0.9], [0, 0.21, 0.2], 0, 'frame'), { c: [0.018, 0.62, 'x'], at: [0, 0.4, 0.52], col: 'metal' }, { c: [0.045, 0.42, 'x'], at: [0, 0.05, 0.06], col: 'plate', on: 'ankles' }] }),
  seated_calf_raise: rep(70, { root: root(0.575, -0.05, 4), legs: at([0.12, 0.13, 0.36], [0.05, 1, 0.6], [-10, 0, 0]), arms: at([0.18, 0.76, 0.3], [0.6, -0.5, -1]), bar: [0, 0.665, 0.34] }, { legs: at([0.12, 0.24, 0.38], [0.05, 1, 0.6], [32, 0, 0]), arms: at([0.18, 0.84, 0.31], [0.6, -0.5, -1]), bar: [0, 0.75, 0.355] },
    ['Balls of the feet on the step', 'Lift the heels high', 'Pause at the top', 'Lower into a stretch'], { hand: { ...neutral, curl: 0.8 }, t: [0.4, 0.9, 0.7, 1.5], parts: [...seat, box([0.5, 0.1, 0.16], [0, 0.05, 0.5], 0, 'frame'), { c: [0.055, 0.46, 'x'], at: [0, 0, 0], col: 'plate', on: 'bar' }] }),
  close_grip_pulldown: rep(65, { root: root(0.56, 0, -8), legs: at([0.15, 0.07, 0.45], [0, 0.3, 1]), arms: { grip: 0.14, gy: -0.02, pole: [0.3, -0.6, 1] }, bar: [0, 1.75, 0.16] }, { root: root(0.56, 0, -14), arms: { grip: 0.14, gy: -0.02, pole: [0.3, -1, -0.3] }, bar: [0, 1.12, 0.2] },
    ['Narrow underhand grip, sit tall', 'Pull the elbows down', 'Bar to the upper chest', 'Let it rise slowly'], { props: ['latMachine'], hand: barUnder }),
  chest_press_machine: rep(55, { root: root(0.6, 0, -4), legs: at([0.2, 0.07, 0.46], [0.3, 0.4, 1]), arms: at([0.3, 1.0, 0.17], [0.8, -0.3, -1]) }, { arms: at([0.24, 1.04, 0.56], [1, -0.4, -0.3]) }, ['Handles at mid-chest, back on the pad', 'Press forward', 'Do not lock hard', 'Return until the chest stretches'], { hand: over, parts: [...seatBack.map(q => ({ ...q, at: [q.at[0], q.at[1] + (q.b![1] > 0.5 ? 0.03 : 0.02), q.at[2]] as V3 })), { b: [0.05, 0.05, 0.5], at: [0.09, 0, -0.27], col: 'frame', on: 'L' }, { b: [0.05, 0.05, 0.5], at: [-0.09, 0, -0.27], col: 'frame', on: 'R' }, { c: [0.017, 0.2, 'x'], at: [0, 0, 0], col: 'metal', on: 'L' }, { c: [0.017, 0.2, 'x'], at: [0, 0, 0], col: 'metal', on: 'R' }] }),
  pec_deck: rep(20, { root: root(0.6, 0, -2), legs: at([0.2, 0.07, 0.46], [0.3, 0.4, 1]), arms: a(88, 78, 22) }, { arms: a(88, -4, 22) }, ['Sit tall, arms open at chest height', 'Bring the handles together', 'Squeeze the chest', 'Open slowly'], { hand: neutral, el: 16, parts: [...seatBack.map(q => ({ ...q, at: [q.at[0], q.at[1] + 0.02, q.at[2]] as V3 })), { c: [0.017, 0.18, 'y'], at: [0, 0, 0], col: 'metal', on: 'L' }, { c: [0.017, 0.18, 'y'], at: [0, 0, 0], col: 'metal', on: 'R' }] }),
  hip_abduction_machine: rep(25, { root: root(0.6, 0, -8), legs: a(82, 3, 84), arms: at([0.25, 0.6, 0.02], [0.4, 0.3, -1]) }, { legs: a(82, 34, 84) }, ['Back on the pad, knees together', 'Push the knees apart', 'Pause, hips still', 'Close slowly'], { hand: { ...neutral, curl: 0.8 }, el: 14, parts: [box([0.4, 0.08, 0.42], [0, 0.45, 0.04]), box([0.34, 0.75, 0.07], [0, 0.87, -0.2], -8), box([0.3, 0.41, 0.34], [0, 0.205, 0], 0, 'frame')] }),
  back_extension: rep(80, { root: root(0.88, 0.0, 122), spine: [12, 0, 0], neck: [0, 0, 0], legs: at([0.1, 0.27, -0.6], [0, -0.3, 1], [35, 0, 0]), arms: crossed }, { root: root(0.86, 0.0, 47), spine: [0, 0, 0], neck: [-8, 0, 0] },
    ['Pad below the hip crease, body long', 'Lift until the body is straight', 'Glutes tight, do not over-arch', 'Lower with a flat back'], { hand: { ...neutral, curl: 0.3 }, parts: [box([0.4, 0.3, 0.09], [0, 0.72, 0.03], -45), box([0.07, 0.68, 0.07], [0, 0.34, 0.06], 0, 'frame'), box([0.4, 0.05, 1.0], [0, 0.03, -0.25], 0, 'frame'), box([0.4, 0.05, 0.3], [0, 0.16, -0.56], 35, 'frame'), { c: [0.04, 0.4, 'x'], at: [0, 0.37, -0.68], col: 'plate' }] }),
};
