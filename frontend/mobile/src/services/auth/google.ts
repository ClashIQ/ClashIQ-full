import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

let configured = false;

export async function signInWithGoogle(): Promise<string | null> {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    throw new Error('Google sign-in is available in the installed app. Please use email and password in Expo Go.');
  }
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();
  if (!webClientId || (Platform.OS === 'ios' && !iosClientId)) {
    throw new Error('Google sign-in is not available yet. Please use email and password.');
  }

  // Import only after the Expo Go guard; its runtime has no Google native module.
  const native = await import('@react-native-google-signin/google-signin');
  if (!configured) {
    native.GoogleSignin.configure({ webClientId, iosClientId, offlineAccess: false });
    configured = true;
  }
  try {
    if (Platform.OS === 'android') {
      await native.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }
    const result = await native.GoogleSignin.signIn();
    if (native.isCancelledResponse(result)) return null;
    if (!result.data.idToken) throw new Error('Google did not return a sign-in credential. Please try again.');
    return result.data.idToken;
  } catch (cause) {
    if (native.isErrorWithCode(cause)) {
      if (cause.code === native.statusCodes.SIGN_IN_CANCELLED || cause.code === native.statusCodes.IN_PROGRESS) return null;
      if (cause.code === native.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error('Google Play services are unavailable. Please update them or use email and password.');
      }
    }
    throw cause;
  }
}

export async function clearGoogleSession(): Promise<void> {
  if (!configured) return;
  const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
  await GoogleSignin.signOut();
}
