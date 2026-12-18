// Shows the offline three.js player (src/anim) inside a WebView.
import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import html from '../anim/playerHtml.generated';
import { C } from '../theme';

export default function Player3D({ exerciseId, height = 440 }: { exerciseId: string; height?: number }) {
  const ref = useRef<any>(null);
  const first = useRef(exerciseId);
  useEffect(() => {
    if (exerciseId !== first.current) ref.current?.postMessage(JSON.stringify({ type: 'load', id: exerciseId }));
  }, [exerciseId]);
  return (
    <View style={{ height, borderRadius: 16, overflow: 'hidden', backgroundColor: C.bg, borderWidth: 1, borderColor: C.line }}>
      <WebView
        ref={ref}
        originWhitelist={['*']}
        source={{ html }}
        injectedJavaScriptBeforeContentLoaded={`window.__EXERCISE__=${JSON.stringify(first.current)};window.__EMBED__=true;true;`}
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
