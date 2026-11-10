import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim();
  if (iosClientId && !iosClientId.endsWith('.apps.googleusercontent.com')) {
    throw new Error('EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID must be an iOS OAuth client ID.');
  }
  return {
    ...config,
    name: config.name ?? 'ExamArena',
    slug: config.slug ?? 'examarena',
    ios: { ...config.ios, bundleIdentifier: 'com.examarena.app' },
    plugins: [
      ...(config.plugins ?? []),
      ...(iosClientId ? [[
        '@react-native-google-signin/google-signin',
        { iosUrlScheme: `com.googleusercontent.apps.${iosClientId.replace('.apps.googleusercontent.com', '')}` },
      ] as [string, { iosUrlScheme: string }]] : []),
    ],
  };
};
