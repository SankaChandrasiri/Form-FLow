// Browsers show nothing for React Native's Alert, so the web page draws its own.
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { C } from './theme';

export interface NoticeButton { text: string; danger?: boolean; onPress?(): void }
interface Notice { title: string; message?: string; buttons: NoticeButton[] }
let show: ((n: Notice) => void) | null = null;
export const notify = (title: string, message?: string, buttons?: NoticeButton[]) => show?.({ title, message, buttons: buttons ?? [{ text: 'OK' }] });

export function NoticeHost() {
  const [n, setN] = useState<Notice | null>(null);
  useEffect(() => { show = setN; return () => { show = null; }; }, []);
  if (!n) return null;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => setN(null)}>
      <View style={{ flex: 1, backgroundColor: '#000a', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View accessibilityRole="alert" style={{ width: '100%', maxWidth: 360, backgroundColor: C.card, borderRadius: 18, padding: 20, borderWidth: 1, borderColor: C.line }}>
          <Text style={{ color: C.text, fontSize: 18, fontWeight: '700' }}>{n.title}</Text>
          {n.message ? <Text style={{ color: C.sub, fontSize: 15, lineHeight: 21, marginTop: 8 }}>{n.message}</Text> : null}
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 18, gap: 10 }}>
            {n.buttons.map(b => (
              <Pressable key={b.text} accessibilityRole="button" onPress={() => { setN(null); b.onPress?.(); }}
                style={{ minHeight: 44, minWidth: 76, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: b.danger ? C.red : n.buttons.length === 1 ? C.accent : C.card2 }}>
                <Text style={{ color: b.danger || n.buttons.length === 1 ? C.onAccent : C.text, fontWeight: '700', fontSize: 15 }}>{b.text}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

export async function exportText(filename: string, text: string) {
  try {
    const claude = (window as any).claude;
    if (claude?.use) {
      const d = await claude.use('downloads');
      if (!d) { notify('Export is not available here', 'Open the page while signed in to claude.ai and try again.'); return; }
      await d.save({ filename, data: text });
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = filename; a.click();
  } catch { notify('File not saved', 'The download was declined or blocked.'); }
}
