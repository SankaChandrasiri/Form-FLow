// Small, quick movements used across the app. All of them stand still when the phone asks for reduced motion.
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

const native = Platform.OS !== 'web'; // browsers have no native driver
const decel = Easing.bezier(0.05, 0.7, 0.1, 1);

let reduced = false;
export function useReduceMotion() {
  const [r, setR] = useState(reduced);
  useEffect(() => {
    let on = true;
    const set = (v: boolean) => { reduced = v; if (on) setR(v); };
    AccessibilityInfo.isReduceMotionEnabled().then(set).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', set);
    return () => { on = false; sub.remove(); };
  }, []);
  return r;
}

/** Fades in while sliding a short way. Give it a new key to play it again. */
export function Enter({ children, x = 0, y = 12, delay = 0, ms = 260, style }: { children: React.ReactNode; x?: number; y?: number; delay?: number; ms?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReduceMotion();
  const v = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (still) { v.setValue(1); return; }
    const a = Animated.timing(v, { toValue: 1, duration: ms, delay, easing: decel, useNativeDriver: native });
    a.start(); return () => a.stop();
  }, [v, still, ms, delay]);
  const move = (d: number) => v.interpolate({ inputRange: [0, 1], outputRange: [d, 0] });
  return <Animated.View style={[style, { opacity: v, transform: [{ translateX: move(x) }, { translateY: move(y) }] }]}>{children}</Animated.View>;
}

/** Springs up to full size with a slight overshoot: a ticked set, a new record. */
export function Pop({ children, from = 0.6, delay = 0, style }: { children: React.ReactNode; from?: number; delay?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReduceMotion();
  const v = useRef(new Animated.Value(reduced ? 1 : from)).current;
  useEffect(() => {
    if (still) { v.setValue(1); return; }
    const a = Animated.spring(v, { toValue: 1, stiffness: 400, damping: 28, mass: 1, delay, useNativeDriver: native });
    a.start(); return () => a.stop();
  }, [v, still, delay]);
  return <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>;
}

/** A bar that grows to `value` (0 to 1) from the left, or from the bottom when `up`. */
export function Grow({ value, up, color, delay = 0, radius = 4 }: { value: number; up?: boolean; color: string; delay?: number; radius?: number }) {
  const still = useReduceMotion();
  const v = useRef(new Animated.Value(reduced ? value : 0)).current;
  useEffect(() => {
    if (still) { v.setValue(value); return; }
    const a = Animated.timing(v, { toValue: value, duration: 480, delay, easing: decel, useNativeDriver: native });
    a.start(); return () => a.stop();
  }, [v, value, still, delay]);
  return <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: color, borderRadius: radius }, up ? { transformOrigin: 'bottom', transform: [{ scaleY: v }] } : { transformOrigin: 'left', transform: [{ scaleX: v }] }]} />;
}

const APress = Animated.createAnimatedComponent(Pressable);
/** A button that gives a little under the finger. */
export function Tap({ style, children, to = 0.97, ...p }: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children?: React.ReactNode; to?: number }) {
  const v = useRef(new Animated.Value(1)).current;
  const go = (n: number) => { if (!reduced) Animated.spring(v, { toValue: n, stiffness: 1400, damping: 67, mass: 1, useNativeDriver: native }).start(); };
  return <APress accessibilityRole="button" {...p} onPressIn={() => go(to)} onPressOut={() => go(1)} style={[style, { transform: [{ scale: v }] }]}>{children}</APress>;
}
