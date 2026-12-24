// Shared types for the procedural 3D exercise animations.
// Coordinate system: metres, Y up, the figure faces +Z, figure's left = +X.
// Angles are degrees.

export type V3 = [number, number, number];

/** Forward kinematics: fk = [flexion, abduction, rotation]; bend = elbow/knee flexion. */
export interface FK { fk: V3; bend?: number; end?: V3 }
/** Inverse kinematics: ik = wrist/ankle target in world space (given for the LEFT limb when mirrored). */
export interface IK { ik: V3; pole?: V3; end?: V3; /** ik and pole are measured from the chest or the hips and move with them */ on?: 'chest' | 'hips' }
/** Hands on the bar: target = bar + (side*grip, gy, gz). */
export interface Grip { grip: number; gy?: number; gz?: number; pole?: V3 }
export type Limb = FK | IK | Grip;
export type Pair = Limb | { l: Limb; r: Limb };

export interface Key {
  /** seconds to move from this key to the next one */
  d: number;
  /** caption shown while moving from this key to the next */
  cue?: string;
  /** true while the target muscles are doing the main (lifting / holding) work */
  work?: boolean;
  root?: { p?: V3; r?: V3 };
  spine?: V3;
  neck?: V3;
  arms?: Pair;
  legs?: Pair;
  bar?: V3;
  /** shoulder shrug, degrees at the collarbone */
  shrug?: number;
  /** hand turned toward the palm (+) or the back of the hand (−), degrees */
  wrist?: number;
  /** forearm turn for this key (see Motion.hand.pron) */
  pron?: number;
}

export type Prop =
  | 'barbell' | 'dumbbells' | 'pullupBar' | 'bench' | 'mat' | 'dipBars'
  | 'matX' | 'kettlebell' | 'goblet' | 'dumbbellL' | 'cableBar'
  | 'latMachine' | 'legPress' | 'wallLeft' | 'wallRight' | 'doorway' | 'wallFront';

/** what a moving part or a cable is fastened to */
export type Attach = 'bar' | 'hands' | 'L' | 'R' | 'ankles' | 'ankleL';
/** a simple piece of equipment: a box [w,h,d] or a cylinder [radius,length,axis] */
export interface Part { b?: V3; c?: [number, number, 'x' | 'y' | 'z']; at: V3; rx?: number; rz?: number; col?: 'pad' | 'frame' | 'metal' | 'plate' | 'wall' | 'box'; on?: Attach }
export interface Cable { from: V3; to: Attach }

export interface Motion {
  parts?: Part[];
  cables?: Cable[];
  /** height of a surface the open palms press on, when it is not the floor */
  palmsAt?: number;
  /** how the hands are held; worked out from the props when left out */
  hand?: { kind: 'barX' | 'barZ' | 'free'; pron: number; curl: number; /** underhand grip on a bar */ under?: boolean };
  keys: Key[];
  props?: Prop[];
  /** bar position follows the upper back (back squat) */
  barAttach?: 'back' | 'front' | 'hands';
  camera?: { az: number; el: number; dist: number; target?: V3 };
  /** best 2D view (default: side, or front when the 3D camera looks from the front) */
  view2d?: 'side' | 'front' | 'back';
}
