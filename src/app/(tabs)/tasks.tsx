import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FolderFilter } from '../../components/FolderFilter';
import { TaskCard } from '../../components/TaskCard';
import { useMemoa } from '../../context/MemoaContext';

export default function TasksScreen() {
  const { tasks, toggleTask, colors, t } = useMemoa();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [folder, setFolder] = useState('__all__');
  const folders = useMemo(() => [...new Set(tasks.map((task) => task.folder))], [tasks]);
  const shownTasks = useMemo(() => tasks.filter((task) => (folder === '__all__' || task.folder === folder) && task.title.toLowerCase().includes(query.toLowerCase())), [tasks, folder, query]);
  const active = tasks.filter((task) => !task.completed).length;
  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top']}>
    <View style={[styles.header, { borderColor: colors.border }]}><View style={[styles.headerIcon, { backgroundColor: colors.tag }]}><MaterialCommunityIcons name="clipboard-text-outline" size={27} color={colors.text} /></View>{searchOpen ? <TextInput autoFocus value={query} onChangeText={setQuery} placeholder={t('searchTasks')} placeholderTextColor={colors.muted} style={[styles.searchInput, { color: colors.text }]} /> : <Text style={[styles.heading, { color: colors.text }]}>{t('tasks')}</Text>}<View style={styles.headerButtons}><RoundIcon name={searchOpen ? 'x' : 'search'} onPress={() => { setSearchOpen(!searchOpen); if (searchOpen) setQuery(''); }} colors={colors} /><RoundIcon name="settings" onPress={() => router.push('/account')} colors={colors} /></View></View>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"><View style={styles.filters}><FolderFilter folders={folders} selected={folder} onSelect={setFolder} colors={colors} allLabel={t('all')} /><View style={[styles.count, { backgroundColor: colors.primary }]}><Text style={[styles.countText, { color: colors.onPrimary }]}>{active} {t('tasksActive')}</Text></View></View>{shownTasks.map((task) => <TaskCard key={task.id} task={task} onToggle={() => toggleTask(task.id)} onPress={() => router.push({ pathname: '/task-detail', params: { id: task.id } })} />)}{shownTasks.length === 0 && <Text style={[styles.empty, { color: colors.muted }]}>{t('taskNotFound')}</Text>}</ScrollView>
    <Pressable onPress={() => router.push('/task-form')} style={({ pressed }) => [styles.fab, { backgroundColor: colors.primary }, pressed && styles.fabPressed]} accessibilityLabel={t('addTask')}><Feather name="plus" size={36} color={colors.onPrimary} /></Pressable>
  </SafeAreaView>;
}

function RoundIcon({ name, onPress, colors }: { name: 'search' | 'settings' | 'x'; onPress: () => void; colors: ReturnType<typeof useMemoa>['colors'] }) { return <Pressable onPress={onPress} style={[styles.roundIcon, { borderColor: colors.border }]}><Feather name={name} color={colors.text} size={19} /></Pressable>; }
const styles = StyleSheet.create({ page: { flex: 1 }, header: { height: 101, borderBottomWidth: 1, paddingHorizontal: 31, flexDirection: 'row', alignItems: 'center' }, headerIcon: { width: 59, height: 59, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 15 }, heading: { fontSize: 25, fontWeight: '800' }, searchInput: { flex: 1, fontSize: 18, fontWeight: '700' }, headerButtons: { marginLeft: 'auto', flexDirection: 'row', gap: 9 }, roundIcon: { height: 34, width: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, content: { paddingHorizontal: 31, paddingTop: 13, paddingBottom: 135 }, filters: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 17 }, count: { height: 31, borderRadius: 16, paddingHorizontal: 13, justifyContent: 'center' }, countText: { fontSize: 11, fontWeight: '700' }, fab: { position: 'absolute', right: 30, bottom: 151, height: 59, width: 59, borderRadius: 19, alignItems: 'center', justifyContent: 'center' }, fabPressed: { opacity: 0.75 }, empty: { textAlign: 'center', marginTop: 30 }, });
