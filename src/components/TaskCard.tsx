import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMemoa } from '../context/MemoaContext';
import { Task } from '../types';
import { formatTaskDate, isOverdueTask } from '../utils/task';

const priorityStyle = {
  high: { color: '#F05C2D', icon: 'chevron-up' as const },
  medium: { color: '#F3A31C', icon: 'minus' as const },
  low: { color: '#6F947D', icon: 'chevron-down' as const },
};

export function TaskCard({ task, onToggle, onPress }: { task: Task; onToggle: () => void; onPress?: () => void }) {
  const { colors, language, t } = useMemoa();
  const priority = priorityStyle[task.priority];
  const overdue = isOverdueTask(task);
  const dueLabel = formatTaskDate(task.dueDate, language);
  const accessibilityLabel = `${task.completed ? (language === 'en' ? 'Completed' : 'Selesai') : (language === 'en' ? 'Task' : 'Tugas')}: ${task.title}`;

  return <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderColor: overdue ? `${colors.danger}90` : colors.border }, task.completed && styles.completedCard, pressed && onPress && styles.pressed]}>
    <View style={styles.topLine}>
      <View style={[styles.folder, { backgroundColor: colors.tag }]}><MaterialCommunityIcons name="folder-outline" size={12} color={colors.primary} /><Text numberOfLines={1} style={[styles.folderText, { color: colors.text }]}>{task.folder}</Text></View>
      <View style={[styles.priority, { backgroundColor: priority.color }]} accessibilityLabel={`${t('priority')}: ${t(task.priority)}`}><Feather name={priority.icon} size={14} color="white" /></View>
    </View>
    <View style={styles.content}>
      <Pressable onPress={(event) => { event.stopPropagation(); onToggle(); }} hitSlop={9} style={[styles.check, { borderColor: colors.success }, task.completed && { backgroundColor: colors.success }]} accessibilityRole="checkbox" accessibilityState={{ checked: task.completed }} accessibilityLabel={task.completed ? (language === 'en' ? 'Mark task active' : 'Tandai tugas aktif') : (language === 'en' ? 'Mark task complete' : 'Tandai tugas selesai')}>
        {task.completed && <Feather name="check" color="white" size={14} />}
      </Pressable>
      <View style={styles.titleWrap}><Text style={[styles.title, { color: colors.text }, task.completed && styles.done]}>{task.title}</Text>{task.notes ? <Text numberOfLines={1} style={[styles.note, { color: colors.muted }]}>{task.notes}</Text> : null}</View>
    </View>
    <View style={styles.meta}>
      <View style={[styles.datePill, { backgroundColor: overdue ? `${colors.danger}16` : colors.surfaceSoft }]}><Feather name={overdue ? 'alert-circle' : 'calendar'} size={12} color={overdue ? colors.danger : colors.primary} /><Text style={[styles.dateText, { color: overdue ? colors.danger : colors.muted }]}>{overdue ? (language === 'en' ? 'Overdue' : 'Terlewat') : dueLabel}</Text></View>
      <View style={styles.time}><Feather name="clock" size={13} color={colors.muted} /><Text style={[styles.timeText, { color: colors.muted }]}>{task.time}</Text></View>
    </View>
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { borderWidth: 1.3, borderRadius: 29, padding: 15, marginBottom: 13, minHeight: 121 },
  completedCard: { opacity: 0.64 },
  pressed: { transform: [{ scale: 0.99 }] },
  topLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  folder: { maxWidth: '82%', flexDirection: 'row', gap: 3, alignItems: 'center', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
  folderText: { fontSize: 10, fontWeight: '700' },
  priority: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 12 },
  check: { width: 21, height: 21, borderRadius: 7, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  titleWrap: { flex: 1, minWidth: 0 },
  title: { fontSize: 14, lineHeight: 19, fontWeight: '700' },
  note: { fontSize: 10, lineHeight: 14, fontWeight: '600', marginTop: 3 },
  done: { textDecorationLine: 'line-through' },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 11 },
  datePill: { maxWidth: '68%', minHeight: 24, borderRadius: 9, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 4 },
  dateText: { flexShrink: 1, fontSize: 10, fontWeight: '700' },
  time: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' },
  timeText: { fontSize: 11, fontWeight: '700' },
});
