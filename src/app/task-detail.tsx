import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeSlideIn, ScalePressable } from '../components/Motion';
import { priorityCopyKey, useMemoa } from '../context/MemoaContext';
import { showAlert } from '../utils/alert';
import { formatTaskDate, isOverdueTask } from '../utils/task';

export default function TaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tasks, colors, language, toggleTask, deleteTask, t } = useMemoa();
  const task = tasks.find((item) => item.id === id);
  if (!task) return <Missing />;
  const l = (indonesian: string, english: string) => language === 'en' ? english : indonesian;
  const overdue = isOverdueTask(task);

  const remove = () => showAlert(t('deleteTask'), t('deleteTaskBody'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('delete'), style: 'destructive', onPress: () => { deleteTask(task.id); router.back(); } },
  ]);

  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
    <View style={styles.topbar}><ScalePressable onPress={() => router.back()} style={[styles.iconButton, { borderColor: colors.border, backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel={t('back')}><Feather name="arrow-left" size={20} color={colors.text} /></ScalePressable><View style={styles.actions}><ScalePressable onPress={() => router.push({ pathname: '/task-form', params: { id: task.id } })} style={[styles.iconButton, { borderColor: colors.border, backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel={t('editTask')}><Feather name="edit-3" size={18} color={colors.text} /></ScalePressable><ScalePressable onPress={remove} style={[styles.iconButton, { borderColor: colors.border, backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel={t('deleteTask')}><Feather name="trash-2" size={18} color={colors.danger} /></ScalePressable></View></View>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <FadeSlideIn distance={8}>
      <View style={[styles.badge, { backgroundColor: colors.tag }]}><MaterialCommunityIcons name="folder-outline" size={14} color={colors.text} /><Text style={[styles.badgeText, { color: colors.text }]}>{task.folder}</Text></View>
      <Text style={[styles.title, { color: colors.text }]}>{task.title}</Text>
      <Text style={[styles.subtitle, { color: colors.muted }]}>{overdue ? l('Tugas ini melewati jadwalnya. Kamu bisa menyelesaikannya atau mengatur ulang detailnya.', 'This task is past its planned day. You can complete it or adjust its details.') : t('taskDetailHint')}</Text>
      <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Info icon={overdue ? 'alert-circle' : 'calendar'} title={l('Jadwal', 'Schedule')} value={`${formatTaskDate(task.dueDate, language)} · ${task.time}`} colors={colors} tone={overdue ? colors.danger : colors.primary} />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <Info icon="flag" title={t('priority')} value={t(priorityCopyKey[task.priority])} colors={colors} />
      </View>
      {task.notes ? <View style={[styles.notesCard, { backgroundColor: colors.surfaceSoft }]}><Feather name="align-left" size={16} color={colors.primary} /><View style={styles.notesCopy}><Text style={[styles.notesLabel, { color: colors.text }]}>{l('Catatan kecil', 'Small note')}</Text><Text style={[styles.notesText, { color: colors.muted }]}>{task.notes}</Text></View></View> : null}
      <ScalePressable onPress={() => toggleTask(task.id)} style={[styles.completeButton, { backgroundColor: task.completed ? colors.tag : colors.primary }]} accessibilityRole="button" accessibilityState={{ checked: task.completed }} accessibilityLabel={task.completed ? t('completedTask') : t('completeTask')}><Feather name={task.completed ? 'check-circle' : 'circle'} color={task.completed ? colors.success : colors.onPrimary} size={20} /><Text style={[styles.completeText, { color: task.completed ? colors.text : colors.onPrimary }]}>{task.completed ? t('completedTask') : t('completeTask')}</Text></ScalePressable>
      </FadeSlideIn>
    </ScrollView>
  </SafeAreaView>;
}

function Info({ icon, title, value, colors, tone }: { icon: 'calendar' | 'flag' | 'alert-circle'; title: string; value: string; colors: ReturnType<typeof useMemoa>['colors']; tone?: string }) {
  return <View style={styles.info}><Feather name={icon} size={18} color={tone ?? colors.primary} /><View><Text style={[styles.infoLabel, { color: colors.muted }]}>{title}</Text><Text style={[styles.infoValue, { color: colors.text }]}>{value}</Text></View></View>;
}

function Missing() {
  const { colors, t } = useMemoa();
  return <SafeAreaView style={[styles.missing, { backgroundColor: colors.background }]}><Text style={[styles.missingTitle, { color: colors.text }]}>{t('taskMissing')}</Text><Pressable onPress={() => router.back()} accessibilityRole="button"><Text style={[styles.backText, { color: colors.primary }]}>{t('back')}</Text></Pressable></SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1 }, topbar: { height: 72, paddingHorizontal: 27, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, actions: { flexDirection: 'row', gap: 10 }, iconButton: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, content: { paddingHorizontal: 31, paddingTop: 24, paddingBottom: 48 }, badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 }, badgeText: { fontSize: 12, fontWeight: '700' }, title: { fontSize: 30, lineHeight: 38, fontWeight: '800', marginTop: 20 }, subtitle: { fontSize: 15, lineHeight: 22, marginTop: 10, maxWidth: 290 }, infoCard: { borderWidth: 1.2, borderRadius: 28, padding: 19, marginTop: 32 }, info: { flexDirection: 'row', alignItems: 'center', gap: 13 }, infoLabel: { fontSize: 12, fontWeight: '600' }, infoValue: { fontSize: 16, fontWeight: '800', marginTop: 3 }, divider: { height: 1, marginVertical: 17 }, notesCard: { borderRadius: 20, padding: 15, marginTop: 14, flexDirection: 'row', gap: 10 }, notesCopy: { flex: 1 }, notesLabel: { fontSize: 12, fontWeight: '800' }, notesText: { fontSize: 12, lineHeight: 18, marginTop: 3 }, completeButton: { height: 56, borderRadius: 18, marginTop: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }, completeText: { fontSize: 15, fontWeight: '800' }, missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 15 }, missingTitle: { fontWeight: '800', fontSize: 20 }, backText: { fontWeight: '800' },
});
