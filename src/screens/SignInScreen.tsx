// Create an account or sign in. Each person's plan and workouts are saved in the database under their own account.
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { PRIVACY_URL } from '../cloud/config';
import { sayError } from '../cloud/engine';
import { MIN, weak } from '../cloud/password';
import GoogleButton from '../components/GoogleButton';
import { Logo } from '../components/Logo';
import { Btn, H1, Sub } from '../components/ui';
import { Pop, Tap } from '../motion';
import { notify } from '../notify';
import { storage } from '../storage';
import { C } from '../theme';

const Link = ({ title, onPress }: { title: string; onPress(): void }) => <Tap onPress={onPress} style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center' }}><Text style={{ color: C.accent, fontSize: 15, fontWeight: '700', textAlign: 'center' }}>{title}</Text></Tap>;

export default function SignInScreen({ email: known, onGuest, onBack, onDone, start }: { /** which form to show first */ start?: 'new' | 'in'; /** sign in again to this account */ email?: string; onGuest?(): void; onBack?(): void; onDone?(): void }) {
  const [mode, setMode] = useState<'new' | 'in'>(known ? 'in' : start ?? 'new');
  const [email, setEmail] = useState(known ?? ''), [pw, setPw] = useState(''), [show, setShow] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ bad: boolean; text: string } | null>(null);
  const second = useRef<React.ComponentRef<typeof TextInput>>(null), isNew = mode === 'new';
  const run = async (f: () => Promise<void>, done?: () => void) => { setBusy(true); setMsg(null); try { await f(); setBusy(false); done?.(); } catch (e) { setBusy(false); if ((e as { code?: string }).code !== 'CANCELLED') setMsg({ bad: true, text: sayError(e) }); } };
  const withGoogle = storage.auth?.google;
  const mail = () => { if (/^\S+@\S+\.\S+$/.test(email.trim())) return true; setMsg({ bad: true, text: 'Enter your email address, like name@example.com.' }); return false; };
  const go = () => {
    if (busy || !mail()) return;
    const no = isNew ? weak(pw, email) : pw ? null : 'Enter your password.'; if (no) { setMsg({ bad: true, text: no }); return; }
    run(() => (isNew ? storage.auth!.signUp(email, pw) : storage.auth!.signIn(email, pw)), onDone);
  };
  const forgot = () => { if (!busy && mail()) run(() => storage.auth!.reset(email), () => setMsg({ bad: false, text: `If ${email.trim()} has an account, a link to choose a new password is on its way. Check the spam folder too.` })); };
  const box = { backgroundColor: C.card, color: C.text, borderRadius: 14, minHeight: 54, paddingHorizontal: 14, fontSize: 17, borderWidth: 1, borderColor: C.edge } as const;
  const label = { color: C.text, fontSize: 14, fontWeight: '700', marginBottom: 6, marginTop: 14 } as const;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, paddingTop: 28, paddingBottom: 40 }}>
        {onBack ? <Tap onPress={onBack} style={{ minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' }}><Text style={{ color: C.accent, fontSize: 16, fontWeight: '700' }}>‹ Back</Text></Tap> : null}
        <Pop from={0.7} style={{ alignSelf: 'flex-start', marginBottom: 14, marginLeft: -4 }}><Logo size={64} /></Pop>
        <H1>{isNew ? 'Create your account' : known ? 'Sign in again' : 'Welcome back'}</H1>
        <Sub style={{ fontSize: 15.5, lineHeight: 22 }}>{isNew ? 'Your plan and workouts are saved to your account, so they are safe if you change your phone.' : known ? 'Please sign in again. Nothing on this phone is lost.' : 'Sign in to get your plan and workouts back.'}</Sub>
        {withGoogle ? <View style={{ marginTop: 18 }}><GoogleButton disabled={busy} onPress={() => run(withGoogle, onDone)} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 }}><View style={{ flex: 1, height: 1, backgroundColor: C.line }} /><Text style={{ color: C.sub, fontSize: 14 }}>or use your email</Text><View style={{ flex: 1, height: 1, backgroundColor: C.line }} /></View></View> : null}
        <Text style={label}>Email</Text>
        <TextInput accessibilityLabel="Email" value={email} editable={!known && !busy} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" inputMode="email" autoComplete="email" textContentType="username" returnKeyType="next" onSubmitEditing={() => second.current?.focus()} style={[box, known ? { color: C.sub, backgroundColor: C.card2 } : null]} />
        <Text style={label}>Password</Text>
        <View style={{ justifyContent: 'center' }}>
          <TextInput ref={second} accessibilityLabel="Password" value={pw} editable={!busy} onChangeText={setPw} secureTextEntry={!show} autoCapitalize="none" autoCorrect={false} autoComplete={isNew ? 'new-password' : 'current-password'} textContentType={isNew ? 'newPassword' : 'password'} returnKeyType="go" onSubmitEditing={go} style={[box, { paddingRight: 76 }]} />
          <Tap accessibilityLabel={show ? 'Hide password' : 'Show password'} onPress={() => setShow(!show)} style={{ position: 'absolute', right: 6, minWidth: 60, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.accent, fontSize: 15, fontWeight: '700' }}>{show ? 'Hide' : 'Show'}</Text></Tap>
        </View>
        {isNew ? <Sub style={{ marginTop: 6 }}>At least {MIN} characters. Three words work well. Accounts are for people aged 16 or over.</Sub> : null}
        {msg ? <View accessibilityRole="alert" style={{ marginTop: 14, borderRadius: 12, padding: 12, backgroundColor: msg.bad ? C.badBg : C.goodBg }}><Text style={{ color: C.text, fontSize: 15, lineHeight: 21 }}>{msg.text}</Text></View> : null}
        <View style={{ marginTop: 18 }}><Btn title={busy ? 'One moment…' : isNew ? 'Create account' : 'Sign in'} onPress={go} disabled={busy} /></View>
        {!isNew ? <Link title="Forgot your password?" onPress={forgot} /> : null}
        {!known ? <Link title={isNew ? 'I already have an account' : 'I am new here'} onPress={() => { setMode(isNew ? 'in' : 'new'); setMsg(null); }} /> : null}
        {onGuest ? <View style={{ borderTopWidth: 1, borderTopColor: C.line, marginTop: 8, paddingTop: 14 }}><Btn title="Use without an account" kind="ghost" disabled={busy} onPress={onGuest} /><Sub style={{ marginTop: 8, textAlign: 'center' }}>Everything then stays on this phone. You can add an account later in Profile.</Sub></View> : null}
        {isNew ? <Sub style={{ marginTop: 18, fontSize: 12.5, lineHeight: 18 }}>Your email, profile, plan and workouts are stored in FormFlow's database at Google Firebase. No ads, and nothing is sold. You can delete your account at any time in Profile.</Sub> : null}
        {PRIVACY_URL ? <Link title="Privacy policy" onPress={() => { Linking.openURL(PRIVACY_URL).catch(() => notify('Could not open the page', PRIVACY_URL)); }} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
