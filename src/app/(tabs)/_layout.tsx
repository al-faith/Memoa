import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMemoa } from '../../context/MemoaContext';

const icons = {
  home: (color: string) => <Feather name="home" size={20} color={color} />,
  tasks: (color: string) => <MaterialCommunityIcons name="clipboard-text-outline" size={22} color={color} />,
  memos: (color: string) => <MaterialCommunityIcons name="message-text-outline" size={21} color={color} />,
  account: (color: string) => <Feather name="user" size={20} color={color} />,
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
  const { colors, isDark, language } = useMemoa();
  const bottomInset = Math.max(insets?.bottom ?? 0, 8);
  const [barWidth, setBarWidth] = useState(0);
  const [translateX] = useState(() => new Animated.Value(0));
  const pad = 6;
  const slotWidth = barWidth > 0 ? (barWidth - pad * 2) / state.routes.length : 0;

  useEffect(() => {
    if (slotWidth <= 0) return;
    Animated.spring(translateX, {
      toValue: state.index * slotWidth,
      damping: 26,
      stiffness: 340,
      mass: 0.65,
      useNativeDriver: true,
    }).start();
  }, [slotWidth, state.index, translateX]);

  const onBarLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    setBarWidth(width);
    const nextSlot = (width - pad * 2) / state.routes.length;
    translateX.setValue(state.index * nextSlot);
  };

  return (
    <View pointerEvents="box-none" style={[styles.barHost, { bottom: bottomInset + 12 }]}>
      <View
        onLayout={onBarLayout}
        style={[
          styles.bar,
          {
            backgroundColor: colors.surfaceElevated,
            shadowColor: colors.shadow,
            shadowOpacity: isDark ? 0.35 : 0.1,
          },
        ]}
      >
        {slotWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.activeIndicator,
              {
                width: slotWidth - 6,
                backgroundColor: colors.primary,
                transform: [{ translateX }],
              },
            ]}
          />
        )}
        {state.routes.map((route, index) => {
          const icon = icons[route.name as TabName] ?? icons.home;
          const label = tabLabels[route.name as TabName] ?? tabLabels.home;
          const selected = state.index === index;
          const labelText = language === 'en' ? label.en : label.id;
          const open = () => {
            if (!selected) navigateToTab(route.key);
          };

          return (
            <TabItem
              key={route.key}
              selected={selected}
              label={labelText}
              accessibilityLabel={language === 'en' ? `Open ${labelText}` : `Buka ${labelText}`}
              icon={icon(selected ? colors.onPrimary : colors.muted)}
              textColor={selected ? colors.onPrimary : colors.muted}
              onPress={open}
            />
          );
        })}
      </View>
    </View>
  );
}

function TabItem({
  selected,
  label,
  accessibilityLabel,
  icon,
  textColor,
  onPress,
}: {
  selected: boolean;
  label: string;
  accessibilityLabel: string;
  icon: React.ReactNode;
  textColor: string;
  onPress: () => void;
}) {
  const [scale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.spring(scale, {
      toValue: selected ? 1.03 : 0.96,
      damping: 16,
      stiffness: 240,
      useNativeDriver: true,
    }).start();
  }, [scale, selected]);

  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={styles.tab}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.View style={[styles.tabInner, { transform: [{ scale }] }]}>
        {icon}
        <Text numberOfLines={1} style={[styles.tabLabel, { color: textColor, opacity: selected ? 1 : 0.72 }]}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export default function TabLayout() {
  const { colors } = useMemoa();
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Tabs
        tabBar={(props) => <MemoaTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          animation: 'none',
          sceneStyle: { backgroundColor: colors.background },
        }}
      >
        <Tabs.Screen name="home" />
        <Tabs.Screen name="tasks" />
        <Tabs.Screen name="memos" />
        <Tabs.Screen name="account" />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  barHost: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: {
    width: '88%',
    maxWidth: 382,
    minWidth: 276,
    height: 66,
    borderRadius: 33,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    elevation: 10,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    position: 'relative',
  },
  activeIndicator: {
    position: 'absolute',
    left: 9,
    top: 7,
    bottom: 7,
    borderRadius: 26,
  },
  tab: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  tabInner: { alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.2 },
});
