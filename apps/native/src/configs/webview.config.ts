import Constants from 'expo-constants';

const devHost = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';

export const WEBVIEW_URL =
  process.env.EXPO_PUBLIC_WEBVIEW_URL ?? `http://${devHost}:5273`;
