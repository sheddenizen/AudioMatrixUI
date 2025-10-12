/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';
const action = '#02f';
const danger = '#f20';
const change = '#af4';
const donothing = '#333'

export type ThemeColors = Object;

export const Colors = {
  light: {
    text: '#11181C',
    background: '#fff',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
    createButton: action,
    cancelButton: donothing,
    danger: danger,
    change: change,
    primary: '#f0f', // Slop alert
    destructive: danger,
    border: '#888',
    inputBackground: '#ccc',
    success: '#4f2',
    warning: '#c40',
    zebraRow: '#f0f0f0' // A subtle light grey
  },
  dark: {
    text: '#ECEDEE',
    background: '#151718',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
    createButton: action,
    cancelButton: donothing,
    danger: danger,
    change: change,
    primary: '#f0f', // Slop alert
    destructive: '#990',
    border: '#888',
    inputBackground: '#222',
    success: '#4f2',
    warning: '#c40',
    zebraRow: '#2c2c2e' // A subtle dark grey
  }
};
/*
patched: theme.success, // e.g., a vibrant green
desired_inactive: theme.warning, // e.g., an amber/yellow
overpatched: theme.destructive, // e.g., a red
unpatched: theme.icon, // e.g., a muted grey
*/