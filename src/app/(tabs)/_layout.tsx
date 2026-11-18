import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useMemoa } from '../../context/MemoaContext';

const icons = {
  home: (color: string) => <Feather name="home" size={23} color={color} />,
  tasks: (color: string) => <MaterialCommunityIcons name="clipboard-text-outline" size={25} color={color} />,
  memos: (color: string) => <MaterialCommunityIcons name="message-text-outline" size={24} color={color} />,
  account: (color: string) => <Feather name="user" size={23} color={color} />,
};

type TabName = keyof typeof icons;

type MemoaTabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
  insets?: { bottom?: number };
};

function MemoaTabBar({ state, navigateToTab, insets }: MemoaTabBarProps) {
  const { colors } = useMemoa();
  const bottomInset = Math.max(insets?.bottom ?? 0, 10);
  return <View pointerEvents="box-none" style={[styles.barHost, { bottom: bottomInset + 15 }]}><View style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow }]}>{state.routes.map((route, index) => {
    const icon = icons[route.name as TabName] ?? icons.home;
    const selected = state.index === index;
    const open = () => {
      if (!selected) navigateToTab(route.key);
    };
    return <Pressable key={route.key} onPress={open} hitSlop={5} style={styles.tab} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`Buka ${route.name}`}><View style={[styles.iconWrap, selected && { backgroundColor: colors.primary }]}>{icon(selected ? colors.onPrimary : colors.muted)}</View></Pressable>;
  })}</View></View>;
}

export default function TabLayout() {
  return <Tabs tabBar={(props) => <MemoaTabBar {...props} />} screenOptions={{ headerShown: false }}><Tabs.Screen name="home" /><Tabs.Screen name="tasks" /><Tabs.Screen name="memos" /><Tabs.Screen name="account" /></Tabs>;
}

const styles = StyleSheet.create({
  barHost: { position: 'absolute', left: 0, right: 0, alignItems: 'center' }, bar: { width: '84%', maxWidth: 360, height: 67, borderRadius: 34, flexDirection: 'row', alignItems: 'center', borderWidth: 1, elevation: 7, shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } }, tab: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center' }, iconWrap: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});
