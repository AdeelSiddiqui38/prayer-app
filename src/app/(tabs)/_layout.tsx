import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../lib/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function tab(title: string, icon: IconName) {
  return {
    title,
    tabBarIcon: (props: { color: unknown; size: number }) => (
      <Ionicons name={icon} size={props.size} color={props.color as string} />
    ),
  };
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerTintColor: colors.text,
        headerStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={tab('Home', 'time-outline')} />
      <Tabs.Screen name="qibla" options={tab('Qibla', 'compass-outline')} />
      <Tabs.Screen name="footprints" options={tab('Footprints', 'map-outline')} />
      <Tabs.Screen name="ask-imam" options={tab('Ask Imam', 'chatbubble-ellipses-outline')} />
      <Tabs.Screen name="more" options={tab('More', 'ellipsis-horizontal')} />
    </Tabs>
  );
}
