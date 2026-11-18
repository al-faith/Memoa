import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MemoCard } from '../../components/MemoCard';
import { TaskCard } from '../../components/TaskCard';
import { useMemoa } from '../../context/MemoaContext';
import { Task } from '../../types';
import { formatTaskDate, isOverdueTask, sortTasks, taskDateKey } from '../../utils/task';

type HomeMode = 'tasks' | 'memos';

export default function HomeScreen() {
  const [mode, setMode] = useState<HomeMode>('tasks');
  const [query, setQuery] = useState('');
  const { tasks, memos, profile, isReady, toggleTask, toggleMemoPin, toggleMemoFavorite, colors, language, t } = useMemoa();
  const insets = useSafeAreaInsets();
  const l = (id: string, en: string) => language === 'en' ? en : id;
  const cleanQuery = query.trim().toLowerCase();

  const matchingTasks = useMemo(() => sortTasks(tasks
    .filter((item) => `${item.title} ${item.folder} ${item.time} ${item.notes}`.toLowerCase().includes(cleanQuery))), [tasks, cleanQuery]);
  const activeTasks = useMemo(() => matchingTasks.filter((item) => !item.completed), [matchingTasks]);
  const shownTasks = useMemo(() => (cleanQuery ? matchingTasks : activeTasks).slice(0, 3), [matchingTasks, activeTasks, cleanQuery]);
  const completedCount = tasks.filter((item) => item.completed).length;
  const todayCount = tasks.filter((item) => !item.completed && item.dueDate === taskDateKey()).length;
  const overdueCount = tasks.filter(isOverdueTask).length;
  const focusTask = activeTasks[0];

  const shownMemos = useMemo(() => memos
    .filter((item) => !item.archived && [item.title, item.excerpt, item.folder, ...item.tags, ...item.checklist.map((check) => check.text)].join(' ').toLowerCase().includes(cleanQuery))
    .sort((a, b) => (a.pinned === b.pinned ? b.updatedAt - a.updatedAt : a.pinned ? -1 : 1))
    .slice(0, 3), [memos, cleanQuery]);
  const pinnedCount = memos.filter((item) => !item.archived && item.pinned).length;
  const modeTitle = mode === 'tasks'
    ? l('Agenda terdekat', 'Upcoming plan')
    : pinnedCount > 0 ? l('Memo yang disematkan', 'Pinned memos') : l('Catatan terakhirmu', 'Your latest notes');
  const statusCopy = mode === 'tasks'
    ? `${activeTasks.length} ${l('aktif', 'active')}`
    : `${cleanQuery ? shownMemos.length : memos.filter((memo) => !memo.archived).length} ${l('memo', 'memos')}`;

  if (!isReady) return <HomeLoading />;

  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top']}>
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 10) + 104 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <View style={styles.greeting}>
        <Pressable onPress={() => router.push('/profile-form')} style={[styles.avatar, { backgroundColor: colors.tag }]} accessibilityRole="button" accessibilityLabel={l('Edit profil', 'Edit profile')}>
          <Text style={[styles.avatarText, { color: colors.text }]}>{profile.initials}</Text>
        </Pressable>
        <View style={styles.greetingCopy}>
          <Text style={[styles.hello, { color: colors.muted }]}>{t('homeGreeting')}</Text>
          <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>{profile.name || t('hello')}</Text>
        </View>
        <Pressable onPress={() => router.push('/settings')} style={[styles.setting, { borderColor: colors.border, backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel={l('Pengaturan', 'Settings')}>
          <Feather name="settings" color={colors.text} size={19} />
        </Pressable>
      </View>

      <View style={[styles.search, { borderColor: colors.border, backgroundColor: colors.input }]}>
        <Feather name="search" size={18} color={colors.muted} />
        <TextInput
          placeholder={t('searchAnything')}
          placeholderTextColor={colors.muted}
          style={[styles.searchInput, { color: colors.text }]}
          value={query}
          onChangeText={setQuery}
          clearButtonMode="while-editing"
          returnKeyType="search"
          accessibilityLabel={t('searchAnything')}
        />
        {query.length > 0 && <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityRole="button" accessibilityLabel={l('Hapus pencarian', 'Clear search')}>
          <Feather name="x-circle" size={17} color={colors.muted} />
        </Pressable>}
      </View>

      <View style={[styles.switcher, { backgroundColor: colors.surfaceSoft, borderColor: colors.border }]} accessibilityRole="tablist">
        <Pressable onPress={() => setMode('tasks')} style={[styles.switchItem, mode === 'tasks' && { backgroundColor: colors.primary }]} accessibilityRole="tab" accessibilityState={{ selected: mode === 'tasks' }}>
          <Feather name="check-square" size={14} color={mode === 'tasks' ? colors.onPrimary : colors.muted} />
          <Text style={[styles.switchText, { color: colors.muted }, mode === 'tasks' && { color: colors.onPrimary }]}>{t('tasks')}</Text>
        </Pressable>
        <Pressable onPress={() => setMode('memos')} style={[styles.switchItem, mode === 'memos' && { backgroundColor: colors.primary }]} accessibilityRole="tab" accessibilityState={{ selected: mode === 'memos' }}>
          <Feather name="book-open" size={14} color={mode === 'memos' ? colors.onPrimary : colors.muted} />
          <Text style={[styles.switchText, { color: colors.muted }, mode === 'memos' && { color: colors.onPrimary }]}>{t('memos')}</Text>
        </Pressable>
      </View>

      {mode === 'tasks' && !cleanQuery && <DailyFocus task={focusTask} completedCount={completedCount} totalCount={tasks.length} todayCount={todayCount} overdueCount={overdueCount} colors={colors} language={language} />}

      <View style={styles.contentHeader}>
        <View>
          <Text style={[styles.contentTitle, { color: colors.text }]}>{modeTitle}</Text>
          {mode === 'tasks' && tasks.length > 0 && <Text style={[styles.progressCopy, { color: colors.muted }]}>{completedCount}/{tasks.length} {l('selesai', 'done')}</Text>}
        </View>
        <View style={[styles.statusPill, { backgroundColor: colors.tag }]}><Text style={[styles.statusText, { color: colors.primary }]}>{statusCopy}</Text></View>
      </View>

      {mode === 'tasks'
        ? <View>{shownTasks.map((task) => <TaskCard key={task.id} task={task} onToggle={() => toggleTask(task.id)} onPress={() => router.push({ pathname: '/task-detail', params: { id: task.id } })} />)}{shownTasks.length === 0 && <EmptyHome mode="tasks" query={cleanQuery} completedAll={tasks.length > 0 && activeTasks.length === 0} onPress={() => router.push('/task-form')} />}</View>
        : <View>{shownMemos.map((memo) => <MemoCard key={memo.id} memo={memo} compact onPress={() => router.push({ pathname: '/memo-detail', params: { id: memo.id } })} onPin={() => toggleMemoPin(memo.id)} onFavorite={() => toggleMemoFavorite(memo.id)} />)}{shownMemos.length === 0 && <EmptyHome mode="memos" query={cleanQuery} completedAll={false} onPress={() => router.push('/memo-form')} />}</View>}

      <Pressable onPress={() => router.push(mode === 'tasks' ? '/tasks' : '/memos')} style={styles.viewAll} accessibilityRole="button">
        <Text style={[styles.viewAllText, { color: colors.primary }]}>{mode === 'tasks' ? l('Buka semua tugas', 'Open all tasks') : l('Buka ruang memo', 'Open memo space')}</Text>
        <Feather name="arrow-right" size={15} color={colors.primary} />
      </Pressable>
    </ScrollView>
  </SafeAreaView>;
}

function DailyFocus({ task, completedCount, totalCount, todayCount, overdueCount, colors, language }: { task?: Task; completedCount: number; totalCount: number; todayCount: number; overdueCount: number; colors: ReturnType<typeof useMemoa>['colors']; language: 'id' | 'en' }) {
  const l = (indonesian: string, english: string) => language === 'en' ? english : indonesian;
  const progress = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;
  return <View style={[styles.focusCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
    <View style={styles.focusHead}>
      <View><Text style={[styles.focusEyebrow, { color: colors.primary }]}>{l('FOKUS HARI INI', 'TODAY\'S FOCUS')}</Text><Text style={[styles.focusTitle, { color: colors.text }]}>{task ? l('Satu langkah yang paling dekat', 'One step that is close by') : l('Beri ruang untuk rencanamu', 'Make room for your plans')}</Text></View>
      <View style={[styles.focusProgress, { backgroundColor: colors.tag }]}><Text style={[styles.focusProgressText, { color: colors.primary }]}>{progress}%</Text></View>
    </View>
    <View style={[styles.focusTrack, { backgroundColor: colors.surfaceSoft }]}><View style={[styles.focusFill, { width: `${progress}%`, backgroundColor: colors.success }]} /></View>
    {task ? <Pressable onPress={() => router.push({ pathname: '/task-detail', params: { id: task.id } })} style={[styles.focusTask, { backgroundColor: colors.input }]} accessibilityRole="button" accessibilityLabel={l(`Buka tugas ${task.title}`, `Open task ${task.title}`)}><View style={[styles.focusTaskIcon, { backgroundColor: task.priority === 'high' ? `${colors.danger}20` : colors.tag }]}><Feather name={task.priority === 'high' ? 'flag' : 'check-square'} size={16} color={task.priority === 'high' ? colors.danger : colors.primary} /></View><View style={styles.focusTaskCopy}><Text numberOfLines={1} style={[styles.focusTaskTitle, { color: colors.text }]}>{task.title}</Text><Text style={[styles.focusTaskMeta, { color: colors.muted }]}>{formatTaskDate(task.dueDate, language)} · {task.time}</Text></View><Feather name="chevron-right" size={18} color={colors.muted} /></Pressable> : <Text style={[styles.focusEmpty, { color: colors.muted }]}>{l('Belum ada tugas aktif. Tambahkan satu hal kecil saat kamu siap.', 'No active task yet. Add one small thing when you are ready.')}</Text>}
    <View style={styles.focusFooter}><Text style={[styles.focusSummary, { color: colors.muted }]}>{todayCount} {l('untuk hari ini', 'for today')}{overdueCount > 0 ? ` · ${overdueCount} ${l('perlu perhatian', 'needs attention')}` : ''}</Text><View style={styles.quickActions}><Pressable onPress={() => router.push('/task-form')} style={[styles.quickAction, { backgroundColor: colors.primary }]} accessibilityRole="button" accessibilityLabel={l('Tambah tugas', 'Add task')}><Feather name="plus" size={14} color={colors.onPrimary} /><Text style={[styles.quickActionText, { color: colors.onPrimary }]}>{l('Tugas', 'Task')}</Text></Pressable><Pressable onPress={() => router.push('/memo-form')} style={[styles.quickAction, { backgroundColor: colors.tag }]} accessibilityRole="button" accessibilityLabel={l('Tulis memo', 'Write memo')}><Feather name="edit-3" size={13} color={colors.primary} /><Text style={[styles.quickActionText, { color: colors.primary }]}>{l('Memo', 'Memo')}</Text></Pressable></View></View>
  </View>;
}

function EmptyHome({ mode, query, completedAll, onPress }: { mode: HomeMode; query: string; completedAll: boolean; onPress: () => void }) {
  const { colors, language } = useMemoa();
  const isEnglish = language === 'en';
  const title = query
    ? (isEnglish ? 'Nothing matched your search' : 'Belum ada yang cocok')
    : mode === 'tasks' && completedAll
      ? (isEnglish ? 'Your plan is complete' : 'Rencanamu sudah selesai')
      : mode === 'tasks' ? (isEnglish ? 'A calm day starts here' : 'Hari tenang dimulai di sini') : (isEnglish ? 'Keep your ideas close' : 'Simpan ide tetap dekat');
  const body = query
    ? (isEnglish ? 'Try another word or clear the search.' : 'Coba kata lain atau hapus pencarian.')
    : mode === 'tasks' && completedAll
      ? (isEnglish ? 'You have checked off everything for now.' : 'Semua yang ada sudah kamu tandai selesai.')
      : mode === 'tasks' ? (isEnglish ? 'Add one small task when you are ready.' : 'Tambahkan satu tugas kecil saat kamu siap.') : (isEnglish ? 'Write a thought, story, or gentle reminder.' : 'Tulis pikiran, cerita, atau pengingat kecil.');
  const action = mode === 'tasks' ? (isEnglish ? 'Add a task' : 'Tambah tugas') : (isEnglish ? 'Write a memo' : 'Tulis memo');
  return <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.border }]}>
    <View style={[styles.emptyIcon, { backgroundColor: colors.tag }]}><Feather name={mode === 'tasks' ? 'check-circle' : 'edit-3'} size={21} color={colors.primary} /></View>
    <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
    <Text style={[styles.emptyBody, { color: colors.muted }]}>{body}</Text>
    {!query && <Pressable onPress={onPress} style={[styles.emptyButton, { backgroundColor: colors.primary }]}><Text style={[styles.emptyButtonText, { color: colors.onPrimary }]}>{action}</Text></Pressable>}
  </View>;
}

function HomeLoading() {
  const { colors } = useMemoa();
  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top']}>
    <View style={styles.loadingContent}>
      <View style={styles.loadingGreeting}><View style={[styles.loadingAvatar, { backgroundColor: colors.tag }]} /><View style={styles.loadingWords}><View style={[styles.loadingLine, styles.loadingShort, { backgroundColor: colors.surfaceSoft }]} /><View style={[styles.loadingLine, styles.loadingLong, { backgroundColor: colors.surfaceSoft }]} /></View></View>
      <View style={[styles.loadingSearch, { backgroundColor: colors.surfaceSoft }]} />
      <View style={[styles.loadingSwitcher, { backgroundColor: colors.surfaceSoft }]} />
      {[0, 1, 2].map((item) => <View key={item} style={[styles.loadingCard, { backgroundColor: colors.surface, borderColor: colors.border }]} />)}
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { paddingHorizontal: 31, paddingTop: 28 },
  greeting: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  greetingCopy: { flex: 1, minWidth: 0 },
  avatar: { height: 59, width: 59, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 15 },
  avatarText: { fontSize: 26, fontWeight: '800' },
  hello: { fontSize: 16, fontWeight: '600' },
  name: { fontSize: 19, fontWeight: '800', marginTop: 1 },
  setting: { height: 37, width: 37, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  search: { height: 49, borderRadius: 26, borderWidth: 1.4, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 19, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 15, marginLeft: 9, fontWeight: '600', paddingVertical: 0 },
  switcher: { height: 42, borderRadius: 22, padding: 4, flexDirection: 'row', width: 198, alignSelf: 'center', borderWidth: 1, marginBottom: 15 },
  switchItem: { flex: 1, borderRadius: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  switchText: { fontSize: 13, fontWeight: '800' },
  focusCard: { borderWidth: 1.2, borderRadius: 25, padding: 15, marginBottom: 17 },
  focusHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  focusEyebrow: { fontSize: 9, letterSpacing: 0.75, fontWeight: '800' },
  focusTitle: { fontSize: 14, fontWeight: '800', marginTop: 4 },
  focusProgress: { minWidth: 42, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7 },
  focusProgressText: { fontSize: 10, fontWeight: '800' },
  focusTrack: { height: 7, borderRadius: 4, overflow: 'hidden', marginTop: 13 },
  focusFill: { height: '100%', borderRadius: 4 },
  focusTask: { minHeight: 55, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, marginTop: 13 },
  focusTaskIcon: { height: 33, width: 33, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  focusTaskCopy: { flex: 1, minWidth: 0 },
  focusTaskTitle: { fontSize: 12, fontWeight: '800' },
  focusTaskMeta: { fontSize: 10, fontWeight: '600', marginTop: 2 },
  focusEmpty: { fontSize: 11, lineHeight: 16, marginTop: 12 },
  focusFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 13 },
  focusSummary: { flex: 1, fontSize: 10, lineHeight: 14, fontWeight: '600' },
  quickActions: { flexDirection: 'row', gap: 6 },
  quickAction: { height: 31, borderRadius: 16, paddingHorizontal: 9, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4 },
  quickActionText: { fontSize: 10, fontWeight: '800' },
  contentHeader: { minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  contentTitle: { fontSize: 15, fontWeight: '800' },
  progressCopy: { fontSize: 10, fontWeight: '600', marginTop: 2 },
  statusPill: { minHeight: 27, borderRadius: 14, paddingHorizontal: 10, justifyContent: 'center', alignItems: 'center' },
  statusText: { fontSize: 10, fontWeight: '800' },
  viewAll: { minHeight: 42, marginTop: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  viewAllText: { fontSize: 12, fontWeight: '800' },
  empty: { alignItems: 'center', borderWidth: 1.2, borderRadius: 30, paddingHorizontal: 26, paddingVertical: 25, marginBottom: 8 },
  emptyIcon: { height: 49, width: 49, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '800', marginTop: 13, textAlign: 'center' },
  emptyBody: { fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 5 },
  emptyButton: { minHeight: 37, borderRadius: 19, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', marginTop: 15 },
  emptyButtonText: { fontSize: 11, fontWeight: '800' },
  loadingContent: { paddingHorizontal: 31, paddingTop: 28 },
  loadingGreeting: { flexDirection: 'row', alignItems: 'center', height: 59, marginBottom: 18 },
  loadingAvatar: { height: 59, width: 59, borderRadius: 18, marginRight: 15 },
  loadingWords: { gap: 8 },
  loadingLine: { height: 12, borderRadius: 6 },
  loadingShort: { width: 92 },
  loadingLong: { width: 135 },
  loadingSearch: { height: 49, borderRadius: 26, marginBottom: 12 },
  loadingSwitcher: { height: 42, width: 198, borderRadius: 22, alignSelf: 'center', marginBottom: 24 },
  loadingCard: { height: 113, borderRadius: 30, borderWidth: 1, marginBottom: 17 },
});
