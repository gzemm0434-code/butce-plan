import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

interface Props {
  size?: number;
}

export const IncomeIllustration: React.FC<Props> = ({ size = 104 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      <Defs>
        <LinearGradient id="incWallet" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#9474D8" />
          <Stop offset="100%" stopColor="#5D3BA0" />
        </LinearGradient>
        <LinearGradient id="incFlap" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#F58CB2" />
          <Stop offset="100%" stopColor="#D662A3" />
        </LinearGradient>
        <LinearGradient id="goldCoin" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FFE082" />
          <Stop offset="100%" stopColor="#F5B441" />
        </LinearGradient>
      </Defs>

      <Rect x="10" y="10" width="100" height="100" rx="28" fill="#F6F2FB" />

      {/* Peeking gold card */}
      <Rect
        x="34"
        y="24"
        width="44"
        height="34"
        rx="7"
        fill="#FFD460"
        transform="rotate(-7 34 24)"
      />

      {/* Wallet shadow */}
      <Rect x="22" y="47" width="66" height="44" rx="13" fill="#462A80" fillOpacity="0.16" />

      {/* Wallet body */}
      <Rect x="22" y="42" width="66" height="44" rx="13" fill="url(#incWallet)" />
      <Rect x="25" y="45" width="60" height="38" rx="11" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1.2" />

      {/* Pink clasp flap */}
      <Rect x="62" y="55" width="28" height="18" rx="9" fill="url(#incFlap)" />
      <Circle cx="71" cy="64" r="4" fill="#FFFFFF" />

      {/* Gold coins */}
      <Circle cx="86" cy="79" r="11" fill="url(#goldCoin)" stroke="#FFF2C2" strokeWidth="2" />
      <Circle cx="72" cy="86" r="10" fill="url(#goldCoin)" stroke="#FFF2C2" strokeWidth="2" />

      {/* Sparkles */}
      <Path d="M21 39L22.6 43.4L27 45L22.6 46.6L21 51L19.4 46.6L15 45L19.4 43.4L21 39Z" fill="#9E82DC" />
      <Path d="M97 46L98.5 50L102.5 51.5L98.5 53L97 57L95.5 53L91.5 51.5L95.5 50L97 46Z" fill="#C4B0EE" />
    </Svg>
  );
};
