// "How to use FormFlow": six slides, shown once after installing and again from Profile. Each slide acts out one part of the app.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { MuscleId } from '../data/exercises';
import BodyMap from '../components/BodyMap';
import { Logo } from '../components/Logo';
import { ExercisePic } from '../components/MuscleMap';
import Player3D from '../components/Player3D';
import { Btn } from '../components/ui';
import { Enter, Grow, Pop, Tap, useReduceMotion } from '../motion';
import { useStore } from '../store';
import { C } from '../theme';

/** counts 0, 1, 2 … through the given times (ms) and starts again; stands on the last step when the phone asks for less motion */
function useSteps(times: number[]) {
  const still = useReduceMotion(), [i, set] = useState(0), last = times.length - 1;
  useEffect(() => { if (still) { set(last); return; } const t = setTimeout(() => set(i === last ? 0 : i + 1), times[i]); return () => clearTimeout(t); }, [i, still]);
  return i;
}
/** a fingertip that comes in and presses */
const Finger = ({ on }: { on: boolean }) => { const still = useReduceMotion(); return !on || still ? null : (
  <View pointerEvents="none" style={{ position: 'absolute', right: 18, bottom: -14, zIndex: 5 }}>
    <Enter y={46} x={16} ms={420}><Pop from={1.35} delay={420}><View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.text + '40', borderWidth: 3, borderColor: C.card }} /></Pop></Enter>
  </View>); };
const T = ({ children, size = 15, bold, color }: { children: React.ReactNode; size?: number; bold?: boolean; color?: string }) => <Text style={{ color: color ?? C.text, fontSize: size, fontWeight: bold ? '700' : '500' }}>{children}</Text>;
const Panel = ({ children }: { children: React.ReactNode }) => <View style={{ width: 296, borderRadius: 24, padding: 16, backgroundColor: C.card, borderWidth: 1, borderColor: C.line }}>{children}</View>;
const Pill = ({ label, on }: { label: string; on?: boolean }) => <View style={{ height: 40, borderRadius: 20, paddingHorizontal: 15, justifyContent: 'center', backgroundColor: on ? C.sel : C.card2 }}><T bold color={on ? C.onSel : C.sub}>{label}</T></View>;
const Big = ({ label }: { label: string }) => <View style={{ height: 48, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: C.fill }}><T bold size={16} color={C.onFill}>{label}</T></View>;

const MOVES = ['barbell_squat', 'push_up', 'warrior_2', 'biceps_curl', 'pull_up'];
function Hello() {
  const i = useSteps(MOVES.map(() => 1700));
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: 270, height: 270, borderRadius: 135, backgroundColor: C.stageBg, alignItems: 'center', justifyContent: 'center' }}>
        <Enter key={i} x={40} y={0} ms={420}><ExercisePic plain id={MOVES[i]} size={225} /></Enter>
      </View>
      <Pop from={0.4} delay={250} style={{ position: 'absolute', right: -8, bottom: -6, width: 88, height: 88, borderRadius: 44, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line }}><Logo size={52} /></Pop>
    </View>
  );
}

const WEEK: [string, string, string][] = [['Mon', 'goblet_squat', 'Goblet squat'], ['Wed', 'push_up', 'Push-up'], ['Fri', 'plank', 'Plank']];
function Plan() {
  const i = useSteps([900, 1100, 1300, 600, 600, 3200]), home = i >= 2;
  return (
    <Panel>
      <T bold size={17}>Where do you train?</T>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, marginBottom: 14 }}><Pill label="Gym" /><View><Pill label="Home" on={home} /><Finger on={i === 1} /></View><Pill label="Outdoors" /></View>
      <View><Big label="Build my week" /><Finger on={i === 2} /></View>
      <View style={{ height: 180, marginTop: 6 }}>
        {WEEK.map(([d, id, name], k) => (i >= 3 + k ? (
          <Enter key={d} y={18} ms={320} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 58 }}>
            <View style={{ width: 40 }}><T bold color={C.accent}>{d}</T></View><ExercisePic id={id} size={48} /><T bold size={16}>{name}</T>
          </Enter>) : null))}
      </View>
    </Panel>
  );
}

function Demo({ h }: { h: number }) {
  return <View style={{ width: '100%', maxWidth: 420 }}><Player3D exerciseId="biceps_curl" height={h} /></View>;
}

function SetRow({ n, done, tap }: { n: number; done: boolean; tap: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 54, borderRadius: 14, paddingLeft: 14, paddingRight: 9, marginTop: 8, backgroundColor: done ? C.goodBg : C.card2 }}>
      <View style={{ width: 54 }}><T bold>Set {n}</T></View><View style={{ flex: 1 }}><T bold size={17}>10 kg × 12</T></View>
      <View><View style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: done ? C.good : C.line, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? C.good : C.card }}>{done ? <Pop from={0.3}><Text style={{ color: C.card, fontSize: 19, fontWeight: '900' }}>✓</Text></Pop> : null}</View><Finger on={tap} /></View>
    </View>
  );
}
function Train() {
  const i = useSteps([700, 1100, 900, 900, 900, 1100, 2600]), rest = i >= 2 && i <= 5;
  return (
    <Panel>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><ExercisePic id="biceps_curl" size={52} /><View><T bold size={17}>Dumbbell biceps curl</T><T size={14} color={C.sub}>Last time: 10 kg × 11</T></View></View>
      <SetRow n={1} done={i >= 2} tap={i === 1} /><SetRow n={2} done={i >= 6} tap={i === 5} /><SetRow n={3} done={false} tap={false} />
      <View style={{ height: 62, marginTop: 10 }}>
        {rest ? <Enter y={14} style={{ borderRadius: 14, padding: 12, height: 62, backgroundColor: C.stageBg }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}><T bold color={C.stageText}>Rest</T><T bold color={C.stageText}>{['1:30', '1:00', '0:30', '0:00'][i - 2]}</T></View><View style={{ height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: C.card }}><Grow value={(i - 2) / 3} color={C.accent} /></View></Enter>
          : i === 6 ? <Enter y={14} style={{ borderRadius: 14, padding: 12, height: 62, justifyContent: 'center', backgroundColor: C.goodBg }}><T bold color={C.good}>Next time, try 11 kg</T></Enter> : null}
      </View>
    </Panel>
  );
}

const HEAT: Partial<Record<MuscleId, number>>[] = [{}, { biceps: 0.35, forearms: 0.25 }, { biceps: 0.6, forearms: 0.4, chest: 0.5, triceps: 0.4, frontDelt: 0.4 }, { biceps: 0.7, forearms: 0.4, chest: 1, triceps: 0.7, frontDelt: 0.6, quads: 0.6, glutes: 0.5 }, { biceps: 0.8, forearms: 0.5, chest: 1, triceps: 0.8, frontDelt: 0.7, quads: 1, glutes: 0.9, hamstrings: 0.6, calves: 0.4, lats: 0.5 }];
const HeatScene = ({ h }: { h: number }) => { const i = useSteps([700, 800, 800, 800, 3000]); return <View style={{ width: '100%', maxWidth: Math.min(340, h * 0.92) }}><BodyMap levels={HEAT[i]} label="Front and back of the body. Trained muscles turn from pale to red." /></View>; };

const Dot = ({ i }: { i: number }) => <Enter key={i} x={-104} y={0} ms={800} style={{ position: 'absolute', left: 156, top: 66 }}><View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: C.headBar }} /></Enter>;
function Safe({ cloud }: { cloud: boolean }) {
  const i = useSteps([1200, 1200, 1200, 1200]);
  const phone = <Svg width={84} height={140} viewBox="0 0 84 140"><Rect x="3" y="3" width="78" height="134" rx="15" fill={C.card} stroke={C.accent} strokeWidth="5" /><Rect x="17" y="30" width="50" height="12" rx="6" fill={C.low} /><Rect x="17" y="52" width="50" height="12" rx="6" fill={C.low} /><Rect x="17" y="74" width="34" height="12" rx="6" fill={C.low} /><Circle cx="42" cy="118" r="6" fill={C.low} /></Svg>;
  const lock = <Path d="M14 22v-6a10 10 0 0 1 20 0v6h3a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V25a3 3 0 0 1 3-3Zm5 0h10v-6a5 5 0 0 0-10 0Z" fill={C.onAccent} fillRule="evenodd" />;
  if (!cloud) return <View style={{ alignItems: 'center' }}>{phone}<Pop key={i > 1 ? 1 : 0} from={0.6} style={{ marginTop: -34, marginLeft: 74, width: 64, height: 64, borderRadius: 32, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}><Svg width={42} height={42} viewBox="0 0 48 52">{lock}</Svg></Pop></View>;
  return (
    <View style={{ width: 296, height: 160, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ position: 'absolute', left: 90, right: 100, top: 72, height: 3, borderRadius: 2, backgroundColor: C.low }} /><Dot key={i} i={i} />
      {phone}
      <Pop key={'c' + i} from={0.94}><Svg width={106} height={112} viewBox="0 0 106 112"><Path d="M6 18v76c0 9 21 16 47 16s47-7 47-16V18" fill={C.accent} /><Path d="M6 44c0 9 21 16 47 16s47-7 47-16M6 70c0 9 21 16 47 16s47-7 47-16" fill="none" stroke={C.card} strokeWidth="3" opacity={0.55} /><Path d="M6 18a47 16 0 1 0 94 0a47 16 0 1 0-94 0" fill={C.low} /></Svg>
        <View style={{ position: 'absolute', right: -6, bottom: -8, width: 46, height: 46, borderRadius: 23, backgroundColor: C.good, borderWidth: 3, borderColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.card, fontSize: 20, fontWeight: '900' }}>✓</Text></View></Pop>
    </View>
  );
}

export default function IntroScreen({ onDone, again }: { onDone(): void; /** opened from Profile */ again?: boolean }) {
  const { height } = useWindowDimensions(), { account, where } = useStore(), h = Math.max(260, Math.min(440, height - 330));
  const [i, setI] = useState(0), dir = useRef(1), at = useRef(0); at.current = i;
  const slides: [string, string, React.ReactNode][] = [
    ['Welcome to FormFlow', 'Plan your training, learn every move in 3D, and see your progress. Here is how it works.', <Hello />],
    ['Get a week made for you', 'Tap Build my plan in Schedule. Say where you train and what you have. You can swap any exercise.', <Plan />],
    ['Learn each move in 3D', 'Drag to turn the body. Working muscles light up. Slow it down, or stop at any phase.', <Demo h={h} />],
    ['Tick off each set', 'Press Start workout in Today. The rest timer starts by itself, and the app suggests your next weight.', <Train />],
    ['See what you trained', 'Progress colours the muscles you worked. Pale means a little, red means a lot.', <HeatScene h={h} />],
    account.on ? ['Safe in your own account', 'Your plan and workouts are saved in the database under your login. Other users cannot see them.', <Safe cloud />]
      : where === 'account' ? ['Saved privately for you', 'Your plan and workouts are kept in your own space on claude.ai, and follow you to any device.', <Safe cloud />]
      : ['Your data stays with you', where === 'browser' ? 'Everything you enter stays in this browser. Export a copy at any time in Profile.' : 'Everything you enter stays on this phone. Export a copy at any time in Profile.', <Safe cloud={false} />],
  ];
  const last = i === slides.length - 1, go = (d: number) => { const n = at.current + d; if (n < 0 || n >= slides.length) return; dir.current = d; setI(n); };
  const pan = useMemo(() => PanResponder.create({ onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > 2 * Math.abs(g.dy), onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 40) go(g.dx < 0 ? 1 : -1); } }), []);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }} {...pan.panHandlers}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, minHeight: 52 }}>
        {i ? <Tap onPress={() => go(-1)} style={{ minHeight: 48, paddingHorizontal: 10, justifyContent: 'center' }}><T bold size={16} color={C.accent}>‹ Back</T></Tap> : <View />}
        <Tap onPress={onDone} style={{ minHeight: 48, paddingHorizontal: 10, justifyContent: 'center' }}><T bold size={16} color={C.sub}>{again ? 'Close' : 'Skip'}</T></Tap>
      </View>
      <Enter key={i} x={dir.current * 46} y={0} ms={380} style={{ flex: 1 }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, overflow: 'hidden' }}>{slides[i][2]}</View>
        <View style={{ paddingHorizontal: 26, paddingTop: 12, minHeight: 136 }}>
          <Text accessibilityRole="header" style={{ color: C.text, fontSize: 27, fontWeight: '800', letterSpacing: -0.5 }}>{slides[i][0]}</Text>
          <Text style={{ color: C.sub, fontSize: 16.5, lineHeight: 24, marginTop: 8 }}>{slides[i][1]}</Text>
        </View>
      </Enter>
      <View style={{ paddingHorizontal: 22, paddingBottom: 20 }}>
        <View accessible accessibilityLabel={`Slide ${i + 1} of ${slides.length}`} style={{ flexDirection: 'row', justifyContent: 'center', gap: 7, marginVertical: 14 }}>{slides.map((_, k) => <View key={k} style={{ width: k === i ? 24 : 8, height: 8, borderRadius: 4, backgroundColor: k === i ? C.accent : C.low }} />)}</View>
        <Btn title={!last ? 'Next' : again ? 'Done' : 'Start'} onPress={() => (last ? onDone() : go(1))} />
      </View>
    </View>
  );
}
