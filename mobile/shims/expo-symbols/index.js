// expo-symbols is iOS-only (uses SF Symbols).
// This shim prevents crashes on Android in Expo Go.
const React = require('react');
const { Text } = require('react-native');

function SymbolView({ name, style, ...rest }) {
  return React.createElement(Text, { style, ...rest }, '');
}

module.exports = { SymbolView, default: SymbolView };

