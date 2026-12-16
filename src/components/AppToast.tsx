import { Feather } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';
import { ThemeColors } from '../theme/tokens';

export function AppToast({ message, colors }: { message: string | null; colors: ThemeColors }) {
  const [visibleMessage, setVisibleMessage] = useState<string | null>(message);
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(20));
  const [scale] = useState(() => new Animated.Value(0.94));

  if (message && message !== visibleMessage) {
    setVisibleMessage(message);
  }

  useEffect(() => {
    if (message) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.spring(translateY, { toValue: 0, damping: 18, stiffness: 240, mass: 0.7, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, damping: 18, stiffness: 240, mass: 0.7, useNativeDriver: true }),
      ]).start();
      return;
    }
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 14, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      Animated.timing(scale, { toValue: 0.95, duration: 180, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished) setVisibleMessage(null);
    });
  }, [message, opacity, scale, translateY]);

  if (!visibleMessage) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toast,
        {
          backgroundColor: colors.primaryStrong,
          shadowColor: colors.shadow,
          opacity,
          transform: [{ translateY }, { scale }],
        },
      ]}
    >
      <Feather name="check-circle" size={17} color={colors.onPrimary} />
      <Text style={[styles.text, { color: colors.onPrimary }]}>{visibleMessage}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    zIndex: 100,
    left: 26,
    right: 26,
    bottom: 112,
    minHeight: 48,
    borderRadius: 18,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    elevation: 10,
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  text: { flex: 1, fontSize: 13, fontWeight: '700' },
});
