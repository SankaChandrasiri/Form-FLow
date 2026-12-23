import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

const PATHS: Record<string, string> = {
  today: 'M8 12.5l2.8 2.8L16 9.5',
  schedule: 'M4 9.5h16M8 3.5v4M16 3.5v4M5.5 5.5h13A1.5 1.5 0 0 1 20 7v11.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5V7a1.5 1.5 0 0 1 1.5-1.5z',
  library: 'M8.5 12h7M6 7.5v9M8.5 6v12M15.5 6v12M18 7.5v9M3.5 10.5v3M20.5 10.5v3',
  progress: 'M5 20v-6M10 20V9M15 20v-8M20 20V4.5',
  profile: 'M5 20c.6-3.8 3.4-6 7-6s6.4 2.2 7 6',
};
export const Icon = ({ name, color, size = 24 }: { name: string; color: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    {name === 'today' && <Circle cx={12} cy={12} r={8.5} />}
    {name === 'profile' && <Circle cx={12} cy={8} r={3.8} />}
    <Path d={PATHS[name]} />
  </Svg>
);
