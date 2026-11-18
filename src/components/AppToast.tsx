import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { ThemeColors } from '../theme/tokens';

export function AppToast({ message, colors }: { message: string | null; colors: ThemeColors }) {
  if (!message) return null;
  return <View pointerEvents="none" style={[styles.toast, { backgroundColor: colors.primaryStrong, shadowColor: colors.shadow }]}><Feather name="check-circle" size={17} color={colors.onPrimary} /><Text style={[styles.text, { color: colors.onPrimary }]}>{message}</Text></View>;
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', zIndex: 100, left: 28, right: 28, bottom: 112, minHeight: 48, borderRadius: 16, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 9, elevation: 8, shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } },
  text: { flex: 1, fontSize: 13, fontWeight: '700' },
});
