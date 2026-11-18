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

const tabLabels: Record<TabName, { id: string; en: string }> = {
  home: { id: 'Beranda', en: 'Home' },
  tasks: { id: 'Tugas', en: 'Tasks' },
  memos: { id: 'Memo', en: 'Memos' },
  account: { id: 'Akun', en: 'Account' },
};

type MemoaTabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
  insets?: { bottom?: number };
};

function MemoaTabBar({ state, navigateToTab, insets }: MemoaTabBarProps) {
  const { colors, language } = useMemoa();
  const bottomInset = Math.max(insets?.bottom ?? 0, 8);
  return <View pointerEvents="box-none" style={[styles.barHost, { bottom: bottomInset + 12 }]}><View style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow }]}>{state.routes.map((route, index) => {
    const icon = icons[route.name as TabName] ?? icons.home;
    const label = tabLabels[route.name as TabName] ?? tabLabels.home;
    const selected = state.index === index;
    const open = () => {
      if (!selected) navigateToTab(route.key);
    };
    const labelText = language === 'en' ? label.en : label.id;
    return <Pressable
      key={route.key}
      onPress={open}
      hitSlop={8}
      style={styles.tab}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={language === 'en' ? `Open ${labelText}` : `Buka ${labelText}`}
      accessibilityHint={selected ? (language === 'en' ? 'Current page' : 'Halaman saat ini') : undefined}
    >
      <View style={[styles.iconWrap, selected && { backgroundColor: colors.primary }]}>{icon(selected ? colors.onPrimary : colors.muted)}</View>
    </Pressable>;
  })}</View></View>;
}

export default function TabLayout() {
  return <Tabs tabBar={(props) => <MemoaTabBar {...props} />} screenOptions={{ headerShown: false }}><Tabs.Screen name="home" /><Tabs.Screen name="tasks" /><Tabs.Screen name="memos" /><Tabs.Screen name="account" /></Tabs>;
}

const styles = StyleSheet.create({
  barHost: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: { width: '86%', maxWidth: 372, minWidth: 272, height: 68, borderRadius: 34, flexDirection: 'row', alignItems: 'center', borderWidth: 1, paddingHorizontal: 6, elevation: 7, shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } },
  tab: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center' },
  iconWrap: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
