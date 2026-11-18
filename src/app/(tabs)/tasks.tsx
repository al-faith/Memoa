import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { FolderFilter } from '../../components/FolderFilter';
import { TaskCard } from '../../components/TaskCard';
import { useMemoa } from '../../context/MemoaContext';
import { isOverdueTask, sortTasks } from '../../utils/task';

type Scope = 'active' | 'completed' | 'all';

export default function TasksScreen() {
  const { tasks, toggleTask, colors, language, t } = useMemoa();
  const insets = useSafeAreaInsets();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [folder, setFolder] = useState('__all__');
  const [scope, setScope] = useState<Scope>('active');
  const l = (indonesian: string, english: string) => language === 'en' ? english : indonesian;
  const folders = useMemo(() => [...new Set(tasks.map((task) => task.folder).filter(Boolean))], [tasks]);
  const active = tasks.filter((task) => !task.completed).length;
  const completed = tasks.length - active;
  const overdue = tasks.filter(isOverdueTask).length;
  const shownTasks = useMemo(() => sortTasks(tasks).filter((task) => {
    const searchable = [task.title, task.folder, task.time, task.notes].join(' ').toLowerCase();
    const matchesSearch = searchable.includes(query.trim().toLowerCase());
    const matchesFolder = folder === '__all__' || task.folder === folder;
    const matchesScope = scope === 'all' ? true : scope === 'active' ? !task.completed : task.completed;
    return matchesSearch && matchesFolder && matchesScope;
  }), [tasks, folder, query, scope]);
  const scopes: { value: Scope; label: string; icon: React.ComponentProps<typeof Feather>['name']; count: number }[] = [
    { value: 'active', label: l('Aktif', 'Active'), icon: 'circle', count: active },
    { value: 'completed', label: l('Selesai', 'Done'), icon: 'check-circle', count: completed },
    { value: 'all', label: l('Semua', 'All'), icon: 'grid', count: tasks.length },
  ];
  const fabBottom = Math.max(insets.bottom, 10) + 92;

  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top']}>
    <View style={[styles.header, { borderColor: colors.border }]}>
      <View style={[styles.headerIcon, { backgroundColor: colors.tag }]}><MaterialCommunityIcons name="clipboard-text-outline" size={27} color={colors.text} /></View>
      {searchOpen ? <TextInput autoFocus value={query} onChangeText={setQuery} placeholder={t('searchTasks')} placeholderTextColor={colors.muted} style={[styles.searchInput, { color: colors.text }]} accessibilityLabel={t('searchTasks')} /> : <View><Text style={[styles.heading, { color: colors.text }]}>{t('tasks')}</Text><Text style={[styles.headerHint, { color: colors.muted }]}>{active} {t('tasksActive')}</Text></View>}
      <View style={styles.headerButtons}>
        <RoundIcon name={searchOpen ? 'x' : 'search'} onPress={() => { setSearchOpen(!searchOpen); if (searchOpen) setQuery(''); }} colors={colors} label={searchOpen ? l('Tutup pencarian', 'Close search') : t('searchTasks')} />
        <RoundIcon name="settings" onPress={() => router.push('/settings')} colors={colors} label={l('Buka pengaturan', 'Open settings')} />
      </View>
    </View>

    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: fabBottom + 86 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={[styles.progressCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.progressHead}><View><Text style={[styles.progressTitle, { color: colors.text }]}>{l('Ritme harimu', 'Your daily rhythm')}</Text><Text style={[styles.progressCopy, { color: colors.muted }]}>{completed}/{tasks.length || 0} {l('tugas ditandai selesai', 'tasks checked off')}</Text></View><View style={[styles.progressValue, { backgroundColor: colors.tag }]}><Text style={[styles.progressValueText, { color: colors.primary }]}>{tasks.length ? Math.round((completed / tasks.length) * 100) : 0}%</Text></View></View>
        <View style={[styles.track, { backgroundColor: colors.surfaceSoft }]}><View style={[styles.fill, { width: `${tasks.length ? (completed / tasks.length) * 100 : 0}%`, backgroundColor: colors.success }]} /></View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scopeRow} style={styles.scopeScroll}>
        {scopes.map((item) => <Pressable key={item.value} onPress={() => setScope(item.value)} style={[styles.scopePill, { borderColor: colors.border, backgroundColor: colors.surface }, scope === item.value && { borderColor: colors.primary, backgroundColor: colors.primary }]} accessibilityRole="tab" accessibilityState={{ selected: scope === item.value }}><Feather name={item.icon} size={13} color={scope === item.value ? colors.onPrimary : colors.muted} /><Text style={[styles.scopeText, { color: colors.text }, scope === item.value && { color: colors.onPrimary }]}>{item.label}</Text><Text style={[styles.scopeCount, { color: scope === item.value ? colors.onPrimary : colors.muted }]}>{item.count}</Text></Pressable>)}
      </ScrollView>

      <View style={styles.filters}><FolderFilter folders={folders} selected={folder} onSelect={setFolder} colors={colors} allLabel={t('all')} /><View style={[styles.count, { backgroundColor: colors.tag }]}><Text style={[styles.countText, { color: colors.primary }]}>{shownTasks.length} {l('ditampilkan', 'shown')}</Text></View></View>

      {overdue > 0 && scope !== 'completed' && <View style={[styles.overdue, { backgroundColor: `${colors.danger}16`, borderColor: `${colors.danger}40` }]}><View style={[styles.overdueIcon, { backgroundColor: `${colors.danger}22` }]}><Feather name="alert-circle" size={16} color={colors.danger} /></View><View style={styles.overdueCopy}><Text style={[styles.overdueTitle, { color: colors.text }]}>{overdue} {l('tugas perlu perhatian', 'task needs attention')}{overdue > 1 ? l('', 's') : ''}</Text><Text style={[styles.overdueText, { color: colors.muted }]}>{l('Atur ulang jadwal atau selesaikan saat siap.', 'Reschedule it or check it off when ready.')}</Text></View></View>}

      {shownTasks.map((task) => <TaskCard key={task.id} task={task} onToggle={() => toggleTask(task.id)} onPress={() => router.push({ pathname: '/task-detail', params: { id: task.id } })} />)}
      {shownTasks.length === 0 && <EmptyTasks scope={scope} hasQuery={Boolean(query.trim())} onCreate={() => router.push('/task-form')} colors={colors} language={language} />}
    </ScrollView>

    <Pressable onPress={() => router.push('/task-form')} style={({ pressed }) => [styles.fab, { backgroundColor: colors.primary, bottom: fabBottom }, pressed && styles.fabPressed]} accessibilityRole="button" accessibilityLabel={t('addTask')}><Feather name="plus" size={34} color={colors.onPrimary} /></Pressable>
  </SafeAreaView>;
}

function RoundIcon({ name, onPress, colors, label }: { name: 'search' | 'settings' | 'x'; onPress: () => void; colors: ReturnType<typeof useMemoa>['colors']; label: string }) {
  return <Pressable onPress={onPress} style={[styles.roundIcon, { borderColor: colors.border }]} accessibilityRole="button" accessibilityLabel={label}><Feather name={name} color={colors.text} size={19} /></Pressable>;
}

function EmptyTasks({ scope, hasQuery, onCreate, colors, language }: { scope: Scope; hasQuery: boolean; onCreate: () => void; colors: ReturnType<typeof useMemoa>['colors']; language: 'id' | 'en' }) {
  const copy = language === 'en'
    ? (hasQuery ? ['No matching task', 'Try another word or clear your search.'] : scope === 'completed' ? ['Nothing completed yet', 'A small checked task can make the day feel lighter.'] : ['Your plan is open', 'Add one kind, clear task for today.'])
    : (hasQuery ? ['Tugas tidak ditemukan', 'Coba kata lain atau hapus pencarian.'] : scope === 'completed' ? ['Belum ada yang selesai', 'Satu tugas kecil yang dicentang bisa membuat hari terasa lebih ringan.'] : ['Rencanamu masih terbuka', 'Tambahkan satu tugas kecil yang jelas untuk hari ini.']);
  return <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[styles.emptyIcon, { backgroundColor: colors.tag }]}><Feather name={scope === 'completed' ? 'check-circle' : 'plus'} size={21} color={colors.primary} /></View><Text style={[styles.emptyTitle, { color: colors.text }]}>{copy[0]}</Text><Text style={[styles.emptyBody, { color: colors.muted }]}>{copy[1]}</Text>{!hasQuery && scope !== 'completed' && <Pressable onPress={onCreate} style={[styles.emptyCta, { backgroundColor: colors.primary }]}><Text style={[styles.emptyCtaText, { color: colors.onPrimary }]}>{language === 'en' ? 'Add a task' : 'Tambah tugas'}</Text></Pressable>}</View>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: { minHeight: 101, borderBottomWidth: 1, paddingHorizontal: 31, flexDirection: 'row', alignItems: 'center' },
  headerIcon: { width: 59, height: 59, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 15 },
  heading: { fontSize: 25, fontWeight: '800' },
  headerHint: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  searchInput: { flex: 1, fontSize: 18, fontWeight: '700' },
  headerButtons: { marginLeft: 'auto', flexDirection: 'row', gap: 9 },
  roundIcon: { height: 36, width: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 31, paddingTop: 15 },
  progressCard: { borderWidth: 1.2, borderRadius: 26, padding: 16, marginBottom: 14 },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  progressTitle: { fontSize: 15, fontWeight: '800' },
  progressCopy: { fontSize: 10, lineHeight: 14, fontWeight: '600', marginTop: 3 },
  progressValue: { minWidth: 45, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  progressValueText: { fontSize: 11, fontWeight: '800' },
  track: { height: 8, borderRadius: 5, marginTop: 14, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  scopeScroll: { marginHorizontal: -31 },
  scopeRow: { paddingHorizontal: 31, gap: 8, paddingBottom: 14 },
  scopePill: { minHeight: 34, borderWidth: 1, borderRadius: 18, paddingHorizontal: 11, alignItems: 'center', flexDirection: 'row', gap: 5 },
  scopeText: { fontSize: 11, fontWeight: '800' },
  scopeCount: { fontSize: 10, fontWeight: '800', marginLeft: 1 },
  filters: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  count: { height: 31, borderRadius: 16, paddingHorizontal: 11, justifyContent: 'center' },
  countText: { fontSize: 10, fontWeight: '800' },
  overdue: { borderWidth: 1, borderRadius: 18, padding: 11, flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 14 },
  overdueIcon: { height: 31, width: 31, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  overdueCopy: { flex: 1 },
  overdueTitle: { fontSize: 12, fontWeight: '800' },
  overdueText: { fontSize: 10, lineHeight: 14, marginTop: 2 },
  fab: { position: 'absolute', right: 30, height: 59, width: 59, borderRadius: 19, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#21352A', shadowOpacity: 0.16, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  fabPressed: { opacity: 0.77, transform: [{ scale: 0.97 }] },
  empty: { alignItems: 'center', borderWidth: 1.2, borderRadius: 28, paddingHorizontal: 24, paddingVertical: 25, marginTop: 3 },
  emptyIcon: { height: 50, width: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '800', marginTop: 12, textAlign: 'center' },
  emptyBody: { fontSize: 11, lineHeight: 16, marginTop: 5, textAlign: 'center' },
  emptyCta: { minHeight: 38, borderRadius: 19, paddingHorizontal: 17, alignItems: 'center', justifyContent: 'center', marginTop: 15 },
  emptyCtaText: { fontSize: 11, fontWeight: '800' },
});
