import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMemoa } from '../context/MemoaContext';
import { Task } from '../types';

const priorityColors = { high: '#F05C2D', medium: '#F3A31C', low: '#6F947D' };

export function TaskCard({ task, onToggle, onPress }: { task: Task; onToggle: () => void; onPress?: () => void }) {
  const { colors } = useMemoa();
  return <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, task.completed && styles.completedCard, pressed && onPress && styles.pressed]}>
    <View style={styles.topLine}><View style={[styles.folder, { backgroundColor: colors.tag }]}><MaterialCommunityIcons name="folder-outline" size={12} color={colors.primary} /><Text style={[styles.folderText, { color: colors.text }]}>{task.folder}</Text></View><View style={[styles.priority, { backgroundColor: priorityColors[task.priority] }]}><Feather name="chevron-up" size={13} color="white" /></View></View>
    <View style={styles.content}><Pressable onPress={(event) => { event.stopPropagation(); onToggle(); }} hitSlop={8} style={[styles.check, { borderColor: colors.success }, task.completed && { backgroundColor: colors.success }]}>{task.completed && <Feather name="check" color="white" size={14} />}</Pressable><Text style={[styles.title, { color: colors.text }, task.completed && styles.done]}>{task.title}</Text></View>
    <View style={styles.time}><Feather name="clock" size={13} color={colors.muted} /><Text style={[styles.timeText, { color: colors.muted }]}>{task.time}</Text></View>
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { borderWidth: 1.3, borderRadius: 34, padding: 15, marginBottom: 17, minHeight: 112 }, completedCard: { opacity: 0.62 }, pressed: { transform: [{ scale: 0.99 }] }, topLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, folder: { flexDirection: 'row', gap: 3, alignItems: 'center', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 }, folderText: { fontSize: 9 }, priority: { width: 19, height: 19, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, content: { flexDirection: 'row', alignItems: 'center', marginTop: 11, gap: 12 }, check: { width: 20, height: 20, borderRadius: 7, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, title: { flex: 1, fontSize: 14, lineHeight: 19, fontWeight: '600' }, done: { textDecorationLine: 'line-through' }, time: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 4, marginTop: 11 }, timeText: { fontSize: 10 },
});
