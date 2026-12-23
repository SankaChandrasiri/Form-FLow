// Front / back body map with the exercise's target muscles highlighted (red = main, orange = helpers).
import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';
import { C } from '../theme';
import { MUSCLE_NAMES, type MuscleId } from '../data/exercises';

const BODY = C.body, IDLE = C.idle, RED = C.prime, ORANGE = C.help, LINE = C.tile;

type Shape =
  | { k: 'e'; cx: number; cy: number; rx: number; ry: number; r?: number }
  | { k: 'p'; d: string }
  | { k: 'r'; x: number; y: number; w: number; h: number };
type Part = { m: MuscleId; s: Shape; mirror?: boolean };

const mirrorPath = (d: string) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${120 - +x},${y}`);

const FRONT: Part[] = [
  { m: 'traps', s: { k: 'p', d: 'M52,33 L37,40 L53,41 Z' }, mirror: true },
  { m: 'sideDelt', s: { k: 'e', cx: 28.5, cy: 48, rx: 5.5, ry: 9, r: 10 }, mirror: true },
  { m: 'frontDelt', s: { k: 'e', cx: 33.5, cy: 46, rx: 6, ry: 8.5, r: 15 }, mirror: true },
  { m: 'chest', s: { k: 'p', d: 'M59,44 Q47,41 39,49 Q40,62 50,64 Q57,63 59,57 Z' }, mirror: true },
  { m: 'biceps', s: { k: 'e', cx: 27, cy: 66, rx: 5, ry: 12, r: 8 }, mirror: true },
  { m: 'forearms', s: { k: 'e', cx: 21.5, cy: 106, rx: 4.8, ry: 15, r: 7 }, mirror: true },
  { m: 'obliques', s: { k: 'e', cx: 45.5, cy: 85, rx: 5, ry: 13, r: -6 }, mirror: true },
  { m: 'hipFlexors', s: { k: 'e', cx: 52, cy: 112, rx: 4, ry: 7, r: -25 }, mirror: true },
  { m: 'quads', s: { k: 'e', cx: 47.5, cy: 145, rx: 8, ry: 22, r: 3 }, mirror: true },
  { m: 'adductors', s: { k: 'e', cx: 56, cy: 134, rx: 3.5, ry: 13, r: -8 }, mirror: true },
  { m: 'calves', s: { k: 'e', cx: 44.5, cy: 190, rx: 4, ry: 14 }, mirror: true },
  ...[68, 79, 90].flatMap(y => [
    { m: 'abs' as MuscleId, s: { k: 'r' as const, x: 53, y, w: 6, h: 9.5 } },
    { m: 'abs' as MuscleId, s: { k: 'r' as const, x: 61, y, w: 6, h: 9.5 } },
  ]),
];
const BACK: Part[] = [
  { m: 'traps', s: { k: 'p', d: 'M60,29 L43,41 L60,66 L77,41 Z' } },
  { m: 'sideDelt', s: { k: 'e', cx: 28.5, cy: 48, rx: 5.5, ry: 9, r: 10 }, mirror: true },
  { m: 'rearDelt', s: { k: 'e', cx: 33.5, cy: 46, rx: 6, ry: 8.5, r: 15 }, mirror: true },
  { m: 'upperBack', s: { k: 'e', cx: 52.5, cy: 55, rx: 5, ry: 9, r: 15 }, mirror: true },
  { m: 'lats', s: { k: 'p', d: 'M42,57 Q37,77 47,97 L56,91 Q53,73 49,60 Z' }, mirror: true },
  { m: 'triceps', s: { k: 'e', cx: 27, cy: 66, rx: 5.5, ry: 13, r: 8 }, mirror: true },
  { m: 'forearms', s: { k: 'e', cx: 21.5, cy: 106, rx: 4.8, ry: 15, r: 7 }, mirror: true },
  { m: 'lowerBack', s: { k: 'e', cx: 55.5, cy: 97, rx: 3.6, ry: 11 }, mirror: true },
  { m: 'glutes', s: { k: 'e', cx: 50.5, cy: 122, rx: 10, ry: 11 }, mirror: true },
  { m: 'hamstrings', s: { k: 'e', cx: 48, cy: 153, rx: 7.5, ry: 20, r: 3 }, mirror: true },
  { m: 'adductors', s: { k: 'e', cx: 56.5, cy: 140, rx: 3, ry: 10, r: -8 }, mirror: true },
  { m: 'calves', s: { k: 'e', cx: 47, cy: 189, rx: 6, ry: 15 }, mirror: true },
];

function Body() {
  const limb = (d: string, w: number) => <Path d={d} stroke={BODY} strokeWidth={w} strokeLinecap="round" fill="none" />;
  return (
    <G>
      <Ellipse cx={60} cy={17} rx={10.5} ry={13} fill={BODY} />
      <Rect x={54.5} y={27} width={11} height={10} rx={3} fill={BODY} />
      <Path d="M33,40 Q60,31 87,40 L85,70 Q81,92 79,104 L83,118 L37,118 L41,104 Q39,92 35,70 Z" fill={BODY} />
      {limb('M30,44 L24,90', 12)}{limb('M90,44 L96,90', 12)}
      {limb('M24,92 L19.5,128', 10)}{limb('M96,92 L100.5,128', 10)}
      <Ellipse cx={18.5} cy={136} rx={4.5} ry={7} fill={BODY} /><Ellipse cx={101.5} cy={136} rx={4.5} ry={7} fill={BODY} />
      {limb('M48,120 L47,170', 17)}{limb('M72,120 L73,170', 17)}
      {limb('M47,174 L47,220', 12)}{limb('M73,174 L73,220', 12)}
      <Ellipse cx={46} cy={226} rx={7} ry={4} fill={C.shoe} /><Ellipse cx={74} cy={226} rx={7} ry={4} fill={C.shoe} />
    </G>
  );
}

function shape(s: Shape, fill: string, key: string, mirror = false) {
  const tx = (x: number) => (mirror ? 120 - x : x);
  if (s.k === 'e') return <Ellipse key={key} cx={tx(s.cx)} cy={s.cy} rx={s.rx} ry={s.ry} fill={fill} stroke={LINE} strokeWidth={0.6}
    transform={s.r ? `rotate(${mirror ? -s.r : s.r} ${tx(s.cx)} ${s.cy})` : undefined} />;
  if (s.k === 'r') return <Rect key={key} x={mirror ? 120 - s.x - s.w : s.x} y={s.y} width={s.w} height={s.h} rx={2.2} fill={fill} stroke={LINE} strokeWidth={0.6} />;
  return <Path key={key} d={mirror ? mirrorPath(s.d) : s.d} fill={fill} stroke={LINE} strokeWidth={0.6} />;
}

function Figure({ parts, prim, sec, height }: { parts: Part[]; prim: Set<string>; sec: Set<string>; height: number }) {
  const col = (m: MuscleId) => (prim.has(m) ? RED : sec.has(m) ? ORANGE : IDLE);
  return (
    <Svg width={(height * 120) / 234} height={height} viewBox="0 0 120 234">
      <Body />
      {parts.map((p, i) => (
        <G key={i}>
          {shape(p.s, col(p.m), `a${i}`)}
          {p.mirror ? shape(p.s, col(p.m), `b${i}`, true) : null}
        </G>
      ))}
    </Svg>
  );
}

export default function MuscleMap({ primary, secondary, height = 210, legend = true, frontOnly = false }: {
  primary: MuscleId[]; secondary: MuscleId[]; height?: number; legend?: boolean; frontOnly?: boolean;
}) {
  const prim = new Set<string>(primary), sec = new Set<string>(secondary);
  if (frontOnly) {
    // thumbnail: show whichever side displays more of the main muscles
    const onlyBack = new Set(['lats', 'upperBack', 'rearDelt', 'triceps', 'lowerBack', 'glutes', 'hamstrings']);
    const back = primary.filter(m => onlyBack.has(m)).length > primary.length / 2;
    return <Figure parts={back ? BACK : FRONT} prim={prim} sec={sec} height={height} />;
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        <View style={{ alignItems: 'center' }}><Figure parts={FRONT} prim={prim} sec={sec} height={height} /><Text style={{ color: C.faint, fontSize: 11, fontWeight: '700' }}>FRONT</Text></View>
        <View style={{ alignItems: 'center' }}><Figure parts={BACK} prim={prim} sec={sec} height={height} /><Text style={{ color: C.faint, fontSize: 11, fontWeight: '700' }}>BACK</Text></View>
      </View>
      {legend && (
        <View style={{ flex: 1, gap: 7 }}>
          {primary.map(m => <Dot key={m} c={RED} t={MUSCLE_NAMES[m]} />)}
          {secondary.map(m => <Dot key={m} c={ORANGE} t={MUSCLE_NAMES[m]} />)}
        </View>
      )}
    </View>
  );
}

const Dot = ({ c, t }: { c: string; t: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: c }} />
    <Text style={{ color: C.text, fontSize: 14, flexShrink: 1 }}>{t}</Text>
  </View>
);
