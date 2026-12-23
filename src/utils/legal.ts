import { Linking } from 'react-native';

export const PRIVACY_POLICY_URL = 'https://sites.google.com/view/mobilcuzdanim/home-page';
export const TERMS_OF_USE_URL =
  'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

export async function openExternalUrl(url: string): Promise<void> {
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      await Linking.openURL(url);
    }
  } catch {
    // Ignore Linking failures gracefully
  }
}
