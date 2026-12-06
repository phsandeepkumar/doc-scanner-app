import { Alert, Platform } from 'react-native';

// Placeholder for features that are design-only for now.
export function comingSoon(feature: string) {
  const message = `${feature} isn't wired up yet. This build is the front-end design only.`;
  if (Platform.OS === 'web') {
    window.alert(message);
  } else {
    Alert.alert('Coming soon', message);
  }
}
