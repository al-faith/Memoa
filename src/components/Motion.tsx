import { useFocusEffect } from 'expo-router';
import { PropsWithChildren, useCallback, useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutAnimation,
  LayoutChangeEvent,
  Platform,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  UIManager,
  View,
  ViewStyle,
} from 'react-native';
import { ThemeColors } from '../theme/tokens';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export function triggerLayoutMotion(duration = 200) {
  if (Platform.OS === 'web') return;
  LayoutAnimation.configureNext({
    duration,
    create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
    update: { type: LayoutAnimation.Types.spring, springDamping: 0.85 },
    delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
  });
}

type FadeSlideInProps = PropsWithChildren<{
  delay?: number;
  distance?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}>;

export function FadeSlideIn({ children, delay = 0, distance = 10, duration = 260, style }: FadeSlideInProps) {
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(distance));

  useEffect(() => {
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        delay,
        damping: 20,
        stiffness: 190,
        mass: 0.78,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, duration, opacity, translateY]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

type ScalePressableProps = PressableProps & {
  scaleTo?: number;
  containerStyle?: StyleProp<ViewStyle>;
};

export function ScalePressable({
  scaleTo = 0.97,
  containerStyle,
  style,
  onPressIn,
  onPressOut,
  children,
  ...rest
}: ScalePressableProps) {
  const [scale] = useState(() => new Animated.Value(1));

  const handlePressIn: PressableProps['onPressIn'] = (event) => {
    Animated.spring(scale, {
      toValue: scaleTo,
      damping: 18,
      stiffness: 320,
      mass: 0.6,
      useNativeDriver: true,
    }).start();
    onPressIn?.(event);
  };

  const handlePressOut: PressableProps['onPressOut'] = (event) => {
    Animated.spring(scale, {
      toValue: 1,
      damping: 16,
      stiffness: 260,
      mass: 0.7,
      useNativeDriver: true,
    }).start();
    onPressOut?.(event);
  };

  return (
    <Animated.View style={[containerStyle, { transform: [{ scale }] }]}>
      <Pressable onPressIn={handlePressIn} onPressOut={handlePressOut} style={style} {...rest}>
        {children}
      </Pressable>
    </Animated.View>
  );
}

/**
 * Smooth, ghost-free tab focus motion (uses translateY only so Android cards never
 * bleed through or show gray elevation artifacts during tab switches).
 */
export function TabFadeWrapper({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const [translateY] = useState(() => new Animated.Value(0));

  useFocusEffect(
    useCallback(() => {
      translateY.setValue(8);
      const anim = Animated.spring(translateY, {
        toValue: 0,
        damping: 24,
        stiffness: 260,
        mass: 0.65,
        useNativeDriver: true,
      });
      anim.start();
      return () => anim.stop();
    }, [translateY]),
  );

  return (
    <Animated.View style={[styles.flex, style, { transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

export function AnimatedProgressBar({
  progress,
  trackColor,
  fillColor,
  height = 7,
  borderRadius = 5,
  style,
}: {
  progress: number;
  trackColor: string;
  fillColor: string;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0));
  const [animated] = useState(() => new Animated.Value(clamped));

  useEffect(() => {
    Animated.timing(animated, {
      toValue: clamped,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [animated, clamped]);

  const width = animated.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[{ height, borderRadius, backgroundColor: trackColor, overflow: 'hidden' }, style]}>
      <Animated.View style={{ height: '100%', borderRadius, backgroundColor: fillColor, width }} />
    </View>
  );
}

type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  icon?: React.ReactNode;
};

/**
 * Borderless tonal segmented control with a sliding active pill.
 */
export function AnimatedSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  colors,
  style,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  colors: ThemeColors;
  style?: StyleProp<ViewStyle>;
}) {
  const [containerWidth, setContainerWidth] = useState(0);
  const activeIndex = Math.max(0, options.findIndex((opt) => opt.value === value));
  const [translateX] = useState(() => new Animated.Value(0));
  const padding = 4;
  const itemWidth = containerWidth > 0 ? (containerWidth - padding * 2) / options.length : 0;

  useEffect(() => {
    if (itemWidth <= 0) return;
    Animated.spring(translateX, {
      toValue: activeIndex * itemWidth,
      damping: 20,
      stiffness: 240,
      mass: 0.72,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, itemWidth, translateX]);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    setContainerWidth(w);
    const segmentW = (w - padding * 2) / options.length;
    translateX.setValue(activeIndex * segmentW);
  };

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.segmented,
        { backgroundColor: colors.surfaceSoft },
        style,
      ]}
      accessibilityRole="tablist"
    >
      {itemWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.segmentedPill,
            {
              width: itemWidth,
              backgroundColor: colors.surface,
              shadowColor: colors.shadow,
              transform: [{ translateX }],
            },
          ]}
        />
      )}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={styles.segmentedItem}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
          >
            {option.icon}
            <Text
              numberOfLines={1}
              style={[
                styles.segmentedText,
                { color: selected ? colors.text : colors.muted },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  segmented: {
    height: 42,
    borderRadius: 21,
    padding: 4,
    flexDirection: 'row',
    position: 'relative',
  },
  segmentedPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 17,
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  segmentedItem: {
    flex: 1,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    zIndex: 1,
  },
  segmentedText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
