export default {
  expo: {
    name: 'Client Starter',
    slug: 'client-starter',
    scheme: 'client-starter',
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'light',
    backgroundColor: '#FFFFFF',
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.example.clientstarter',
      infoPlist: {
        NSAppTransportSecurity: { NSAllowsLocalNetworking: true },
      },
    },
    android: {
      package: 'com.example.clientstarter',
    },
    plugins: [
      'expo-splash-screen',
      [
        'expo-build-properties',
        {
          android: {
            compileSdkVersion: 37,
            targetSdkVersion: 36,
            usesCleartextTraffic: true,
          },
        },
      ],
    ],
  },
};
