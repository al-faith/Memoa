import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { MemoaProvider, useMemoa } from '../context/MemoaContext';

export default function RootLayout() {
  return (
    <MemoaProvider>
      <RootNavigator />
    </MemoaProvider>
  );
}

function RootNavigator() {
  const { isDark, colors } = useMemoa();

  // Sync HTML/Body background on web so dark-mode transitions never flash white
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.style.backgroundColor = colors.background;
    document.body.style.backgroundColor = colors.background;
  }, [colors.background]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          animationDuration: 220,
          contentStyle: { backgroundColor: colors.background },
          navigationBarColor: colors.background,
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="task-detail" options={{ animation: 'slide_from_right', contentStyle: { backgroundColor: colors.background } }} />
        <Stack.Screen name="memo-detail" options={{ animation: 'slide_from_right', contentStyle: { backgroundColor: colors.background } }} />
        <Stack.Screen name="settings" options={{ animation: 'slide_from_right', contentStyle: { backgroundColor: colors.background } }} />
        <Stack.Screen name="profile-form" options={{ animation: 'slide_from_right', contentStyle: { backgroundColor: colors.background } }} />
        <Stack.Screen name="folders" options={{ animation: 'slide_from_right', contentStyle: { backgroundColor: colors.background } }} />
        <Stack.Screen
          name="task-form"
          options={{
            presentation: 'formSheet',
            animation: 'slide_from_bottom',
            contentStyle: { backgroundColor: colors.background },
            sheetAllowedDetents: [0.66, 0.94],
            sheetInitialDetentIndex: 0,
            sheetCornerRadius: 28,
            sheetLargestUndimmedDetentIndex: 'none',
            sheetGrabberVisible: true,
          }}
        />
        <Stack.Screen
          name="memo-form"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
            contentStyle: { backgroundColor: colors.background },
          }}
        />
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
