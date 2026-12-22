import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

interface Props {
  size?: number;
}

export const ExpenseIllustration: React.FC<Props> = ({ size = 104 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      <Defs>
        <LinearGradient id="bagFront" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#9A7BE0" />
          <Stop offset="100%" stopColor="#6D45B2" />
        </LinearGradient>
        <LinearGradient id="bagSide" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#C988D8" />
          <Stop offset="100%" stopColor="#8E5BC4" />
        </LinearGradient>
        <LinearGradient id="minusBadge" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FF7A9C" />
          <Stop offset="100%" stopColor="#EE4C73" />
        </LinearGradient>
      </Defs>

      <Rect x="10" y="10" width="100" height="100" rx="28" fill="#F6F2FB" />

      {/* Back shopping bag */}
      <Path
        d="M52 38C52 29 58 23 66 23C74 23 80 29 80 38"
        stroke="#A486DC"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <Rect x="44" y="37" width="44" height="50" rx="10" fill="url(#bagSide)" />

      {/* Front shopping bag */}
      <Path
        d="M36 42C36 33 42 27 50 27C58 27 64 33 64 42"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
      <Rect x="28" y="42" width="46" height="50" rx="12" fill="url(#bagFront)" />
      <Rect x="31" y="45" width="40" height="44" rx="10" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1.2" />

      {/* Pink minus badge */}
      <Circle cx="76" cy="70" r="17" fill="#5D3598" fillOpacity="0.18" />
      <Circle cx="76" cy="67" r="16" fill="url(#minusBadge)" />
      <Rect x="67" y="64.5" width="18" height="5" rx="2.5" fill="#FFFFFF" />

      {/* Sparkles */}
      <Path d="M21 44L22.8 49.2L28 51L22.8 52.8L21 58L19.2 52.8L14 51L19.2 49.2L21 44Z" fill="#9E82DC" />
      <Path d="M95 30L96.6 34.4L101 36L96.6 37.6L95 42L93.4 37.6L89 36L93.4 34.4L95 30Z" fill="#C4B0EE" />
    </Svg>
  );
};
