import * as Linking from 'expo-linking';
import { Alert, Platform } from 'react-native';

/**
 * Safely open an external URL / native scheme with a friendly fallback on web.
 * Returns true only when the OS/browser accepted the handoff — never proof that
 * an SMS was actually sent or delivered.
 */
export async function safeOpenUrl(url: string, fallbackMessage?: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    Alert.alert(
      'Cannot open this link',
      fallbackMessage ?? 'This action is not supported on this device or browser.'
    );
    return false;
  }
}

export function isWeb(): boolean {
  return Platform.OS === 'web';
}
