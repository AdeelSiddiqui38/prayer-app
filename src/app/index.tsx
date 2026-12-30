import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { loadSettings } from '../lib/settings';
import { colors } from '../lib/theme';

// Entry point: send new users to onboarding, returning users to the app.
export default function Index() {
  const [target, setTarget] = useState<'/onboarding' | '/(tabs)' | null>(null);

  useEffect(() => {
    loadSettings().then((s) => setTarget(s.onboarded ? '/(tabs)' : '/onboarding'));
  }, []);

  if (!target) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  return <Redirect href={target} />;
}
