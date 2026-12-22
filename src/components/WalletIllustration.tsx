import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

interface Props {
  size?: number;
}

export const WalletIllustration: React.FC<Props> = ({ size = 112 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" fill="none">
      <Defs>
        <LinearGradient id="walletBody" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#8F75CC" />
          <Stop offset="100%" stopColor="#5C3B9E" />
        </LinearGradient>
        <LinearGradient id="walletFlap" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#A28CE0" />
          <Stop offset="100%" stopColor="#6D52A5" />
        </LinearGradient>
      </Defs>

      {/* Soft pedestal */}
      <Rect x="10" y="10" width="100" height="100" rx="28" fill="#F4F0FA" />

      {/* Yellow peeking card */}
      <Rect
        x="34"
        y="25"
        width="44"
        height="34"
        rx="7"
        fill="#FFD460"
        transform="rotate(-8 34 25)"
      />
      {/* Teal peeking card */}
      <Rect
        x="48"
        y="28"
        width="42"
        height="34"
        rx="7"
        fill="#53D0DE"
        transform="rotate(6 48 28)"
      />

      {/* Wallet shadow */}
      <Rect x="24" y="48" width="72" height="50" rx="14" fill="#462A80" fillOpacity="0.16" />

      {/* Wallet main body */}
      <Rect x="24" y="43" width="72" height="50" rx="14" fill="url(#walletBody)" />
      <Rect x="27" y="46" width="66" height="44" rx="12" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1.2" />

      {/* Clasp flap */}
      <Rect x="67" y="59" width="33" height="20" rx="10" fill="url(#walletFlap)" />
      <Circle cx="77" cy="69" r="5" fill="#FFFFFF" />
      <Circle cx="77" cy="69" r="2.2" fill="#8C73C8" />

      {/* 4-point sparkles */}
      <Path
        d="M20 34L22.2 40.8L29 43L22.2 45.2L20 52L17.8 45.2L11 43L17.8 40.8L20 34Z"
        fill="#A48EDB"
      />
      <Path
        d="M99 42L100.6 46.4L105 48L100.6 49.6L99 54L97.4 49.6L93 48L97.4 46.4L99 42Z"
        fill="#BBA8EA"
      />
      <Path
        d="M26 22L27.1 25.1L30.2 26.2L27.1 27.3L26 30.4L24.9 27.3L21.8 26.2L24.9 25.1L26 22Z"
        fill="#FFD460"
      />
    </Svg>
  );
};
