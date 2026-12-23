import React from 'react';
import { Image, StyleSheet, type ImageStyle, type StyleProp } from 'react-native';

interface Props {
  size?: number;
  style?: StyleProp<ImageStyle>;
}

const logoSource = require('../../assets/logo.png');

export const AppLogo: React.FC<Props> = ({ size = 48, style }) => (
  <Image
    source={logoSource}
    style={[styles.logo, { width: size, height: size, borderRadius: size * 0.24 }, style]}
    resizeMode="contain"
  />
);

const styles = StyleSheet.create({
  logo: {
    overflow: 'hidden',
  },
});
