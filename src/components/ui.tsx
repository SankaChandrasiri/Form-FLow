import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native';
import { Tap } from '../motion';
import { C, onTheme } from '../theme';

export const Card = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[s.card, style]}>{children}</View>
);

export const H1 = ({ children }: { children: React.ReactNode }) => <Text style={s.h1}>{children}</Text>;
/** the top of a screen: a colour field that reaches the screen's edges */
export const Top = ({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) => (
  <View style={s.top}>
    <Text style={[s.h1, { color: C.onHead }]}>{title}</Text>
    {sub ? <Text style={[s.sub, { color: C.headSub }]}>{sub}</Text> : null}
    {children}
  </View>
);

/** Mon to Sun in one row; the small line shows how many exercises are planned */
export const DayRow = ({ labels, counts, done, day, onPick }: { labels: string[]; counts: number[]; done?: boolean[]; day: number; onPick(i: number): void }) => {
  return (
    <View style={{ flexDirection: 'row', gap: 6, marginTop: 12 }}>
      {labels.map((d, i) => {
        const on = i === day; const ink = on ? C.headOnText : C.headSub;
        return (
          <Pressable key={d} onPress={() => onPick(i)} style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: on ? C.headOn : C.headChip }}>
            <Text style={{ color: ink, fontWeight: '700', fontSize: 13 }}>{d}</Text>
            <Text style={{ color: ink, fontSize: 12.5 }}>{done?.[i] ? '✓' : counts[i] || '–'}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};
export const H2 = ({ children }: { children: React.ReactNode }) => <Text style={s.h2}>{children}</Text>;
export const Sub = ({ children, style }: { children: React.ReactNode; style?: object }) => <Text style={[s.sub, style]}>{children}</Text>;

export function Btn({ title, onPress, kind = 'primary', small, tall, disabled }: { title: string; onPress(): void; /** the main button during a workout */ tall?: boolean; kind?: 'primary' | 'hero' | 'ghost' | 'danger'; small?: boolean; disabled?: boolean }) {
  return (
    <Tap onPress={onPress} disabled={disabled} accessibilityState={{ disabled: !!disabled }}
      style={[s.btn, kind === 'ghost' && s.btnGhost, kind === 'danger' && s.btnDanger, kind === 'hero' && { backgroundColor: C.fill }, small && s.btnSmall, tall && { minHeight: 64, borderRadius: 16 }, disabled && { opacity: 0.5 }]}>
      <Text style={[s.btnText, kind === 'ghost' && { color: C.text }, kind === 'hero' && { color: C.onFill }, small && { fontSize: 14.5 }, tall && { fontSize: 19 }]}>{title}</Text>
    </Tap>
  );
}

export function Chip({ label, on, onPress, color }: { label: string; on?: boolean; onPress?(): void; color?: string }) {
  return (
    <Tap onPress={onPress} accessibilityState={{ selected: !!on }} style={[s.chip, on && { backgroundColor: C.sel, borderColor: C.sel }, color ? { borderColor: color } : null]}>
      <Text style={[s.chipText, on && { color: C.onSel }]}>{label}</Text>
    </Tap>
  );
}

/** Numeric field with − / + steppers */
export function NumField({ label, value, onChange, step = 1, min = 0, max = 999, unit, decimals = 0, big }: {
  label: string; value: number | undefined; onChange(v: number | undefined): void; step?: number; min?: number; max?: number; unit?: string; decimals?: number; /** larger buttons, for use during a workout */ big?: boolean;
}) {
  const clamp = (v: number) => Math.max(min, Math.min(max, +v.toFixed(2)));
  return (
    <View style={s.field}>
      <Text style={s.fieldLabel}>{label}{unit ? ` (${unit})` : ''}</Text>
      <View style={s.stepRow}>
        <Tap to={0.88} accessibilityLabel={`Less ${label}`} style={[s.stepBtn, big && s.stepBig]} onPress={() => onChange(clamp((value ?? 0) - step))}><Text style={s.stepTxt}>−</Text></Tap>
        <TextInput
          accessibilityLabel={label} selectTextOnFocus style={[s.input, big && { fontSize: 24 }]} keyboardType="decimal-pad" placeholder="–" placeholderTextColor={C.faint}
          value={value === undefined || Number.isNaN(value) ? '' : String(+value.toFixed(decimals || 2))}
          onChangeText={t => { const n = parseFloat(t.replace(',', '.')); onChange(t.trim() === '' ? undefined : Number.isNaN(n) ? value : Math.min(max, n)); }}
          onBlur={() => { if (value !== undefined && value < min) onChange(min); }}
        />
        <Tap to={0.88} accessibilityLabel={`More ${label}`} style={[s.stepBtn, big && s.stepBig]} onPress={() => onChange(clamp((value ?? 0) + step))}><Text style={s.stepTxt}>+</Text></Tap>
      </View>
    </View>
  );
}

export const Row = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8 }, style]}>{children}</View>
);

const make = () => StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: C.line, marginBottom: 12 },
  top: { backgroundColor: C.head, marginHorizontal: -16, marginTop: -16, paddingHorizontal: 16, paddingTop: 18, paddingBottom: 16, marginBottom: C.head === C.bg ? 0 : 16 },
  h1: { color: C.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.6, marginBottom: 2 },
  h2: { color: C.text, fontSize: 17, fontWeight: '700', marginBottom: 6 },
  sub: { color: C.sub, fontSize: 14, lineHeight: 20 },
  btn: { backgroundColor: C.accent, borderRadius: 12, minHeight: 52, justifyContent: 'center', paddingHorizontal: 16, alignItems: 'center' },
  btnGhost: { backgroundColor: C.card2, borderWidth: 1, borderColor: C.line },
  btnDanger: { backgroundColor: C.red },
  btnSmall: { minHeight: 44, paddingHorizontal: 14, borderRadius: 11 },
  btnText: { color: C.onAccent, fontWeight: '800', fontSize: 16 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: C.line, backgroundColor: C.card2 },
  chipText: { color: C.sub, fontSize: 14, fontWeight: '600' },
  field: { flex: 1, minWidth: 140 },
  fieldLabel: { color: C.sub, fontSize: 13, marginBottom: 4, fontWeight: '600' },
  stepRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card2, borderRadius: 12, borderWidth: 1, borderColor: C.edge },
  stepBig: { width: 54, height: 62 },
  stepBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { color: C.accent, fontSize: 24, fontWeight: '700' },
  input: { flex: 1, minWidth: 0, width: 10, color: C.text, fontSize: 19, fontWeight: '700', textAlign: 'center', paddingVertical: 6 },
});
export let s = make();
onTheme(() => { s = make(); });
