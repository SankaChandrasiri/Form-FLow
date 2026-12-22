// Web build: the same offline player page in an iframe.
import React from 'react';
import { View } from 'react-native';
import html from '../anim/playerHtml.generated';
import { C } from '../theme';
import { useStore } from '../store';

export default function Player3D({ exerciseId, height = 440 }: { exerciseId: string; height?: number }) {
  const sex = useStore().profile.figure ?? 'male';
  const doc = html.replace('<head>', `<head><script>window.__EXERCISE__=${JSON.stringify(exerciseId)};window.__EMBED__=true;window.__SEX__=${JSON.stringify(sex)}</script>`);
  return (
    <View style={{ height, borderRadius: 16, overflow: 'hidden', backgroundColor: C.bg, borderWidth: 1, borderColor: C.line }}>
      {React.createElement('iframe', { key: exerciseId + sex, srcDoc: doc, style: { border: 0, width: '100%', height: '100%' }, title: '3D exercise demo' })}
    </View>
  );
}
