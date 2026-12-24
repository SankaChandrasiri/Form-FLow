// Shows the offline three.js player (src/anim) inside a WebView.
import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import html from '../anim/playerHtml.generated';
import { C, playerSkin } from '../theme';
import { useStore } from '../store';

export default function Player3D({ exerciseId, height = 440 }: { exerciseId: string; height?: number }) {
  const ref = useRef<any>(null);
  const first = useRef(exerciseId);
  const sex = useStore().profile.figure ?? 'male';
  const firstSex = useRef(sex);
  useEffect(() => {
    if (sex !== firstSex.current) ref.current?.postMessage(JSON.stringify({ type: 'sex', sex }));
  }, [sex]);
  useEffect(() => {
    if (exerciseId !== first.current) ref.current?.postMessage(JSON.stringify({ type: 'load', id: exerciseId }));
  }, [exerciseId]);
  return (
    <View style={{ height, overflow: 'hidden', backgroundColor: C.bg }}>
      <WebView
        ref={ref}
        originWhitelist={['*']}
        source={{ html }}
        injectedJavaScriptBeforeContentLoaded={`window.__EXERCISE__=${JSON.stringify(first.current)};window.__EMBED__=true;window.__SEX__=${JSON.stringify(firstSex.current)};window.__STAGE__=${JSON.stringify(C.stage)};window.__SKIN__=${JSON.stringify(playerSkin())};true;`}
        style={{ backgroundColor: C.bg }}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        javaScriptEnabled
        setSupportMultipleWindows={false}
        nestedScrollEnabled={false}
      />
    </View>
  );
}
