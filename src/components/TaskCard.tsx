import { Feather } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMemoa } from '../context/MemoaContext';
import { cardElevation } from '../theme/tokens';
import { Task } from '../types';
import { formatTaskDate, isOverdueTask } from '../utils/task';
import { ScalePressable, triggerLayoutMotion } from './Motion';

export const TaskCard = memo(function TaskCard({ task, onToggle, onPress }: { task: Task; onToggle: () => void; onPress?: () => void }) {
  const { colors, isDark, language, t } = useMemoa();
  const priorityColor =
    task.priority === 'high' ? colors.danger : task.priority === 'medium' ? colors.warning : colors.success;
  const overdue = isOverdueTask(task);
  const dueLabel = formatTaskDate(task.dueDate, language);
  const accessibilityLabel = `${task.completed ? (language === 'en' ? 'Completed' : 'Selesai') : language === 'en' ? 'Task' : 'Tugas'}: ${task.title}`;

  return (
    <ScalePressable
      onPress={onPress}
      disabled={!onPress}
      scaleTo={0.985}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.card,
        cardElevation(isDark, colors.shadow),
        { backgroundColor: colors.surface },
        task.completed && styles.completedCard,
      ]}
    >
      <View style={[styles.priorityBar, { backgroundColor: overdue ? colors.danger : priorityColor }]} />
      <View style={styles.inner}>
        <View style={styles.content}>
          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              triggerLayoutMotion(180);
              onToggle();
            }}
            hitSlop={10}
            style={[
              styles.check,
              {
                backgroundColor: task.completed ? colors.primary : colors.surfaceSoft,
              },
            ]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: task.completed }}
            accessibilityLabel={task.completed ? (language === 'en' ? 'Mark task active' : 'Tandai tugas aktif') : language === 'en' ? 'Mark task complete' : 'Tandai tugas selesai'}
          >
            {task.completed && <Feather name="check" color={colors.onPrimary} size={13} />}
          </Pressable>
          <View style={styles.titleWrap}>
            <Text style={[styles.title, { color: colors.text }, task.completed && styles.done]}>{task.title}</Text>
            {task.notes ? <Text numberOfLines={1} style={[styles.note, { color: colors.muted }]}>{task.notes}</Text> : null}
          </View>
        </View>

        <View style={styles.meta}>
          <Text numberOfLines={1} style={[styles.folderText, { color: colors.muted }]}>{task.folder}</Text>
          <View style={styles.metaRight}>
            <View style={[styles.datePill, { backgroundColor: overdue ? `${colors.danger}1A` : colors.surfaceSoft }]}>
              <Feather name={overdue ? 'alert-circle' : 'calendar'} size={11} color={overdue ? colors.danger : colors.primary} />
              <Text style={[styles.dateText, { color: overdue ? colors.danger : colors.muted }]}>
                {overdue ? (language === 'en' ? 'Overdue' : 'Terlewat') : dueLabel}
              </Text>
            </View>
            <Text style={[styles.timeText, { color: colors.muted }]} accessibilityLabel={`${t('priority')}: ${t(task.priority)}`}>
              {task.time}
            </Text>
          </View>
        </View>
      </View>
    </ScalePressable>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    marginBottom: 11,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  completedCard: { opacity: 0.62 },
  priorityBar: { width: 4 },
  inner: { flex: 1, paddingHorizontal: 15, paddingVertical: 14 },
  content: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  check: { width: 22, height: 22, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  titleWrap: { flex: 1, minWidth: 0 },
  title: { fontSize: 14.5, lineHeight: 20, fontWeight: '700' },
  note: { fontSize: 11.5, lineHeight: 16, fontWeight: '500', marginTop: 3 },
  done: { textDecorationLine: 'line-through' },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 11, paddingLeft: 34 },
  folderText: { fontSize: 11, fontWeight: '600', flexShrink: 1 },
  metaRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  datePill: { minHeight: 22, borderRadius: 8, paddingHorizontal: 7, flexDirection: 'row', alignItems: 'center', gap: 4 },
  dateText: { fontSize: 10, fontWeight: '700' },
  timeText: { fontSize: 11, fontWeight: '700' },
});
