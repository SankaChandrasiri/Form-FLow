import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { C } from '../theme';

/** Flow F: the letter F drawn as one movement. The same paths are in scripts/make_icons.py. */
export const Logo = ({ size = 72 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="190 100 720 840" fill="none" strokeLinecap="round" accessibilityLabel="FormFlow logo">
    <Path d="M330,850 L330,430 C330,285 415,200 560,200 L790,200" stroke={C.stage === 'dark' ? '#ffffff' : '#1f4fbf'} strokeWidth={140} />
    <Path d="M512,560 C572,502 624,502 668,540 C712,578 764,578 824,520" stroke="#ea4a1f" strokeWidth={116} />
  </Svg>
);
