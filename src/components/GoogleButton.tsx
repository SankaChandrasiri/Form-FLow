import React from 'react';
import { Image, Platform, Text } from 'react-native';
import { Tap } from '../motion';
import { C } from '../theme';

/** Google's own coloured mark comes with Google's sign-in library on Android; it is loaded from there by name. */
export default function GoogleButton({ onPress, disabled }: { onPress(): void; disabled?: boolean }) {
  return (
    <Tap accessibilityLabel="Continue with Google" disabled={disabled} onPress={onPress} style={{ minHeight: 54, borderRadius: 14, borderWidth: 1, borderColor: C.edge, backgroundColor: '#ffffff', flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.5 : 1 }}>
      {Platform.OS === 'android' ? <Image source={{ uri: 'googleg_standard_color_18' }} style={{ width: 20, height: 20 }} /> : null}
      <Text style={{ color: '#1f1f1f', fontSize: 16.5, fontWeight: '600' }}>Continue with Google</Text>
    </Tap>
  );
}
