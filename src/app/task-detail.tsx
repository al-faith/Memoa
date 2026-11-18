import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { priorityCopyKey, useMemoa } from '../context/MemoaContext';

export default function TaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tasks, colors, toggleTask, deleteTask, t } = useMemoa();
  const task = tasks.find((item) => item.id === id);
  if (!task) return <Missing />;

  const remove = () => Alert.alert(t('deleteTask'), t('deleteTaskBody'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('delete'), style: 'destructive', onPress: () => { deleteTask(task.id); router.back(); } },
  ]);

  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
    <View style={styles.topbar}><Pressable onPress={() => router.back()} style={[styles.iconButton, { borderColor: colors.border }]}><Feather name="arrow-left" size={20} color={colors.text} /></Pressable><View style={styles.actions}><Pressable onPress={() => router.push({ pathname: '/task-form', params: { id: task.id } })} style={[styles.iconButton, { borderColor: colors.border }]}><Feather name="edit-3" size={18} color={colors.text} /></Pressable><Pressable onPress={remove} style={[styles.iconButton, { borderColor: colors.border }]}><Feather name="trash-2" size={18} color={colors.danger} /></Pressable></View></View>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={[styles.badge, { backgroundColor: colors.tag }]}><MaterialCommunityIcons name="folder-outline" size={14} color={colors.text} /><Text style={[styles.badgeText, { color: colors.text }]}>{task.folder}</Text></View>
      <Text style={[styles.title, { color: colors.text }]}>{task.title}</Text>
      <Text style={[styles.subtitle, { color: colors.muted }]}>{t('taskDetailHint')}</Text>
      <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Info icon="clock" title={t('time')} value={task.time} colors={colors} />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <Info icon="flag" title={t('priority')} value={t(priorityCopyKey[task.priority])} colors={colors} />
      </View>
      <Pressable onPress={() => toggleTask(task.id)} style={[styles.completeButton, { backgroundColor: task.completed ? colors.tag : colors.primary }]}><Feather name={task.completed ? 'check-circle' : 'circle'} color={task.completed ? colors.success : colors.onPrimary} size={20} /><Text style={[styles.completeText, { color: task.completed ? colors.text : colors.onPrimary }]}>{task.completed ? t('completedTask') : t('completeTask')}</Text></Pressable>
    </ScrollView>
  </SafeAreaView>;
}

function Info({ icon, title, value, colors }: { icon: 'clock' | 'flag'; title: string; value: string; colors: ReturnType<typeof useMemoa>['colors'] }) {
  return <View style={styles.info}><Feather name={icon} size={18} color={colors.primary} /><View><Text style={[styles.infoLabel, { color: colors.muted }]}>{title}</Text><Text style={[styles.infoValue, { color: colors.text }]}>{value}</Text></View></View>;
}

function Missing() {
  const { colors, t } = useMemoa();
  return <SafeAreaView style={[styles.missing, { backgroundColor: colors.background }]}><Text style={[styles.missingTitle, { color: colors.text }]}>{t('taskMissing')}</Text><Pressable onPress={() => router.back()}><Text style={[styles.backText, { color: colors.primary }]}>{t('back')}</Text></Pressable></SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1 }, topbar: { height: 72, paddingHorizontal: 27, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, actions: { flexDirection: 'row', gap: 10 }, iconButton: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, content: { paddingHorizontal: 31, paddingTop: 24, paddingBottom: 48 }, badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 }, badgeText: { fontSize: 12, fontWeight: '700' }, title: { fontSize: 30, lineHeight: 38, fontWeight: '800', marginTop: 20 }, subtitle: { fontSize: 15, lineHeight: 22, marginTop: 10, maxWidth: 290 }, infoCard: { borderWidth: 1.2, borderRadius: 28, padding: 19, marginTop: 32 }, info: { flexDirection: 'row', alignItems: 'center', gap: 13 }, infoLabel: { fontSize: 12, fontWeight: '600' }, infoValue: { fontSize: 16, fontWeight: '800', marginTop: 3 }, divider: { height: 1, marginVertical: 17 }, completeButton: { height: 56, borderRadius: 18, marginTop: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }, completeText: { fontSize: 15, fontWeight: '800' }, missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 15 }, missingTitle: { fontWeight: '800', fontSize: 20 }, backText: { fontWeight: '800' },
});
