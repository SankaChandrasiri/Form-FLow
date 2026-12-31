// A panel that comes up from the bottom; tapping outside or the phone's back button closes it.
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { C } from '../theme';
import { Tap } from '../motion';

export default function Sheet({ title, sub, onClose, children, foot }: { title: string; sub?: string; onClose(): void; children: React.ReactNode; foot?: React.ReactNode }) {
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#00000066' }} />
        <View style={{ backgroundColor: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '86%', paddingTop: 10, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingLeft: 18, paddingRight: 8 }}>
            <View style={{ flex: 1, paddingTop: 10 }}>
              <Text accessibilityRole="header" style={{ color: C.text, fontSize: 21, fontWeight: '800', letterSpacing: -0.4 }}>{title}</Text>
              {sub ? <Text style={{ color: C.sub, fontSize: 14.5, lineHeight: 20, marginTop: 2 }}>{sub}</Text> : null}
            </View>
            <Tap onPress={onClose} style={{ minHeight: 48, minWidth: 64, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: C.accent, fontSize: 16, fontWeight: '700' }}>Close</Text></Tap>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingTop: 12, paddingBottom: 28 }}>{children}</ScrollView>
          {foot ? <View style={{ padding: 14, borderTopWidth: 1, borderTopColor: C.line }}>{foot}</View> : null}
        </View>
      </View>
    </Modal>
  );
}
