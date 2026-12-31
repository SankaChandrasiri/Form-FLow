// Profile: the person's account, whether everything is saved, signing out and deleting the account.
import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { sayError } from '../cloud/engine';
import { notify } from '../notify';
import { storage } from '../storage';
import { useStore } from '../store';
import { C } from '../theme';
import { Btn, Card, H2, Row, Sub } from './ui';

const SAY = { saved: 'Everything is saved.', sending: 'Saving…', offline: 'No internet. Your changes are on this phone and will be sent later.', problem: 'The database did not accept the last change. The app keeps trying.', login: 'Please sign in again to keep saving.' };

export default function AccountCard({ signIn }: { signIn(): void }) {
  const { account: a, setSeen, setSession } = useStore(), [ask, setAsk] = useState(false), [pw, setPw] = useState(''), [busy, setBusy] = useState(false), [bad, setBad] = useState('');
  if (!a.on) return null;
  if (!a.email) return (
    <Card><H2>Account</H2><Sub>You use FormFlow without an account, so your training is only on this phone. With an account it is saved in the database and comes back on a new phone.</Sub>
      <View style={{ marginTop: 12 }}><Btn title="Create account or sign in" onPress={signIn} /></View></Card>
  );
  const gone = () => { setSession(null); setSeen({ guest: false }); };
  const out = async (force?: boolean) => {
    setBusy(true);
    try { await storage.auth!.signOut(force); gone(); } catch (e) {
      setBusy(false);
      if ((e as { code?: string }).code === 'UNSENT') notify('Some changes are not saved yet', 'They have not reached your account. If you sign out now, they are lost.', [{ text: 'Stay signed in' }, { text: 'Sign out anyway', danger: true, onPress: () => out(true) }]);
      else notify('Could not sign out', sayError(e));
    }
  };
  const [sent, setSent] = useState(false);
  const again = async () => { try { await storage.auth!.confirm(); setSent(true); } catch (e) { notify('Could not send the email', sayError(e)); } };
  const remove = async () => { setBusy(true); setBad(''); try { await storage.auth!.remove(a.google ? undefined : pw); gone(); notify('Account deleted', 'Your login and all your records are gone.'); } catch (e) { setBusy(false); setBad((e as { code?: string }).code === 'CANCELLED' ? '' : sayError(e)); } };
  const dot = a.state === 'saved' ? C.good : a.state === 'sending' ? C.accent : C.amber;
  return (
    <Card>
      <H2>Account</H2>
      <Text selectable style={{ color: C.text, fontSize: 16, fontWeight: '700' }}>{a.email}</Text>
      {a.google ? <Sub>Signed in with Google</Sub> : null}
      <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}><View style={{ width: 9, height: 9, borderRadius: 5, marginTop: 5, backgroundColor: dot }} /><Sub style={{ flex: 1 }}>{SAY[a.state]}</Sub></View>
      {!a.confirmed && a.state !== 'login' ? <View style={{ marginTop: 12, borderRadius: 12, padding: 12, backgroundColor: C.card2 }}><Text style={{ color: C.text, fontSize: 15, fontWeight: '700' }}>Confirm your email</Text><Sub>We sent a link to this address. Open it, so you can get back in if you forget your password. Everything works meanwhile.</Sub><View style={{ marginTop: 8, alignItems: 'flex-start' }}><Btn title={sent ? 'Sent. Check your inbox' : 'Send the link again'} kind="ghost" small disabled={sent} onPress={again} /></View></View> : null}
      <Row style={{ marginTop: 12, flexWrap: 'wrap' }}>
        {a.state === 'login' ? <Btn title="Sign in again" small onPress={signIn} /> : null}
        {a.state === 'offline' || a.state === 'problem' ? <Btn title="Try now" small onPress={() => { storage.auth!.syncNow(); }} /> : null}
        <Btn title={busy && !ask ? 'Signing out…' : 'Sign out'} kind="ghost" small disabled={busy} onPress={() => out()} />
        {!ask ? <Btn title="Delete account" kind="ghost" small disabled={busy} onPress={() => setAsk(true)} /> : null}
      </Row>
      {ask ? (
        <View style={{ marginTop: 14, borderRadius: 14, padding: 14, backgroundColor: C.badBg }}>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '800' }}>Delete your account?</Text>
          <Text style={{ color: C.text, fontSize: 14.5, lineHeight: 21, marginTop: 4 }}>This removes your login, profile, schedule and all workouts from the database and this phone. It cannot be undone. Save a copy first if you want to keep it.</Text>
          {a.google ? <Text style={{ color: C.text, fontSize: 14.5, lineHeight: 21, marginTop: 8 }}>Google asks you to choose your account once more, to be sure it is you.</Text> : <TextInput accessibilityLabel="Your password, to confirm" placeholder="Your password" placeholderTextColor={C.faint} value={pw} onChangeText={setPw} secureTextEntry autoCapitalize="none" autoComplete="current-password" style={{ backgroundColor: C.card, color: C.text, borderRadius: 12, minHeight: 50, paddingHorizontal: 12, fontSize: 16, borderWidth: 1, borderColor: C.line, marginTop: 12 }} />}
          {bad ? <Text accessibilityRole="alert" style={{ color: C.text, fontWeight: '700', marginTop: 8 }}>{bad}</Text> : null}
          <Row style={{ marginTop: 12 }}><Btn title="Keep it" kind="ghost" small disabled={busy} onPress={() => { setAsk(false); setPw(''); setBad(''); }} /><Btn title={busy ? 'Deleting…' : 'Delete for good'} kind="danger" small disabled={busy || (!pw && !a.google)} onPress={remove} /></Row>
        </View>
      ) : null}
    </Card>
  );
}
