// Learn more: https://docs.expo.dev/guides/customizing-metro/
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-symbols is iOS-only (SF Symbols). On Android, expo-router v58 tries
// to load it via @expo-google-fonts/material-symbols, but those font files
// may be missing/incomplete. We redirect the whole import chain to a shim
// so the Android bundle compiles and runs cleanly in Expo Go.
const EXPO_SYMBOLS_SHIM = path.resolve(__dirname, 'shims/expo-symbols/index.js');

const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'android') {
    // Redirect expo-symbols and all material-symbols google fonts to shim
    if (
      moduleName === 'expo-symbols' ||
      moduleName.startsWith('expo-symbols/') ||
      moduleName.includes('@expo-google-fonts/material-symbols')
    ) {
      return { type: 'sourceFile', filePath: EXPO_SYMBOLS_SHIM };
    }

    // Swallow missing .ttf assets instead of crashing the bundler
    if (moduleName.endsWith('.ttf')) {
      try {
        return originalResolveRequest
          ? originalResolveRequest(context, moduleName, platform)
          : context.resolveRequest(context, moduleName, platform);
      } catch {
        return { type: 'empty' };
      }
    }
  }

  return originalResolveRequest
    ? originalResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;

