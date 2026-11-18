import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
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
  return <>
    <StatusBar style={isDark ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="task-detail" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="memo-detail" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="settings" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="profile-form" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="folders" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="task-form" options={{ presentation: 'formSheet', sheetAllowedDetents: [0.62, 0.92], sheetInitialDetentIndex: 0, sheetCornerRadius: 30, sheetLargestUndimmedDetentIndex: 'none', sheetGrabberVisible: false }} />
      <Stack.Screen name="memo-form" options={{ presentation: 'formSheet', sheetAllowedDetents: [0.62, 0.92], sheetInitialDetentIndex: 1, sheetCornerRadius: 30, sheetLargestUndimmedDetentIndex: 'none', sheetGrabberVisible: false }} />
    </Stack>
  </>;
}
