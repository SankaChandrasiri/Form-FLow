// Web build: the same offline player page (public/player.html) in an iframe.
import React from 'react';
import { View } from 'react-native';
import { C } from '../theme';
import { useStore } from '../store';

export default function Player3D({ exerciseId, height = 440 }: { exerciseId: string; height?: number }) {
  const sex = useStore().profile.figure ?? 'male';
  return (
    <View style={{ height, borderRadius: 16, overflow: 'hidden', backgroundColor: C.bg, borderWidth: 1, borderColor: C.line }}>
      {React.createElement('iframe', { key: exerciseId + sex, src: `player.html#${exerciseId}~embed~${sex}`, style: { border: 0, width: '100%', height: '100%' }, title: '3D exercise demo' })}
    </View>
  );
}
