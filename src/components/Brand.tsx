import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useMemoa } from '../context/MemoaContext';

export function Brand({ compact = false }: { compact?: boolean }) {
  const { colors } = useMemoa();
  return (
    <View style={styles.wrap}>
      <View style={[styles.mark, { backgroundColor: colors.tag }, compact && styles.markCompact]}>
        <MaterialCommunityIcons name="playlist-check" size={compact ? 27 : 48} color={colors.primary} />
      </View>
      {!compact && <Text style={[styles.name, { color: colors.text }]}>Memoa</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 14 },
  mark: { width: 114, height: 114, borderRadius: 57, alignItems: 'center', justifyContent: 'center' },
  markCompact: { width: 52, height: 52, borderRadius: 26 },
  name: { fontSize: 32, fontWeight: '800', letterSpacing: -1 },
});
