import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MemoCard } from '../../components/MemoCard';
import { TaskCard } from '../../components/TaskCard';
import { useMemoa } from '../../context/MemoaContext';

type HomeMode = 'tasks' | 'memos';

export default function HomeScreen() {
  const [mode, setMode] = useState<HomeMode>('tasks');
  const [query, setQuery] = useState('');
  const { tasks, memos, profile, isReady, toggleTask, toggleMemoPin, toggleMemoFavorite, colors, language, t } = useMemoa();
  const l = (id: string, en: string) => language === 'en' ? en : id;
  const cleanQuery = query.trim().toLowerCase();

  const matchingTasks = useMemo(() => tasks
    .filter((item) => `${item.title} ${item.folder} ${item.time}`.toLowerCase().includes(cleanQuery))
    .sort((a, b) => Number(a.completed) - Number(b.completed)), [tasks, cleanQuery]);
  const activeTasks = useMemo(() => matchingTasks.filter((item) => !item.completed), [matchingTasks]);
  const shownTasks = useMemo(() => (cleanQuery ? matchingTasks : activeTasks).slice(0, 3), [matchingTasks, activeTasks, cleanQuery]);
  const completedCount = tasks.filter((item) => item.completed).length;

  const shownMemos = useMemo(() => memos
    .filter((item) => !item.archived && [item.title, item.excerpt, item.folder, ...item.tags, ...item.checklist.map((check) => check.text)].join(' ').toLowerCase().includes(cleanQuery))
    .sort((a, b) => (a.pinned === b.pinned ? b.updatedAt - a.updatedAt : a.pinned ? -1 : 1))
    .slice(0, 3), [memos, cleanQuery]);
  const pinnedCount = memos.filter((item) => !item.archived && item.pinned).length;
  const modeTitle = mode === 'tasks'
    ? l('Rencanamu hari ini', 'Your plan today')
    : pinnedCount > 0 ? l('Memo yang disematkan', 'Pinned memos') : l('Catatan terakhirmu', 'Your latest notes');
  const statusCopy = mode === 'tasks'
    ? `${activeTasks.length} ${l('aktif', 'active')}`
    : `${cleanQuery ? shownMemos.length : memos.filter((memo) => !memo.archived).length} ${l('memo', 'memos')}`;

  if (!isReady) return <HomeLoading />;

  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top']}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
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
  content: { paddingHorizontal: 31, paddingTop: 28, paddingBottom: 138 },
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
