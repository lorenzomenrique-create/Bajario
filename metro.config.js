// Metro configuration. Adds the WASM asset extension required by expo-sqlite
// for the desktop/web build while keeping Expo's default settings.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

if (!config.resolver.assetExts.includes('wasm')) {
  config.resolver.assetExts = [...config.resolver.assetExts, 'wasm'];
}

module.exports = config;
