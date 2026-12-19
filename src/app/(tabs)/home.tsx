import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MemoCard } from '../../components/MemoCard';
import {
  AnimatedProgressBar,
  AnimatedSegmentedControl,
  FadeSlideIn,
  ScalePressable,
  TabFadeWrapper,
  triggerLayoutMotion,
} from '../../components/Motion';
import { TaskCard } from '../../components/TaskCard';
import { useMemoa } from '../../context/MemoaContext';
import { cardElevation } from '../../theme/tokens';
import { Task } from '../../types';
import { formatTaskDate, isOverdueTask, sortTasks, taskDateKey } from '../../utils/task';

type HomeMode = 'tasks' | 'memos';

function greetingByHour(language: 'id' | 'en') {
  const h = new Date().getHours();
  if (language === 'en') {
    if (h < 12) return 'Good morning,';
    if (h < 17) return 'Good afternoon,';
    return 'Good evening,';
  }
  if (h < 11) return 'Selamat pagi,';
  if (h < 15) return 'Selamat siang,';
  if (h < 18) return 'Selamat sore,';
  return 'Selamat malam,';
}

export default function HomeScreen() {
  const [mode, setMode] = useState<HomeMode>('tasks');
  const [query, setQuery] = useState('');
  const {
    tasks,
    memos,
    profile,
    isReady,
    toggleTask,
    toggleMemoPin,
    toggleMemoFavorite,
    colors,
    isDark,
    language,
    t,
  } = useMemoa();
  const insets = useSafeAreaInsets();
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  const cleanQuery = query.trim().toLowerCase();

  const matchingTasks = useMemo(
    () => sortTasks(tasks.filter((item) => `${item.title} ${item.folder} ${item.time} ${item.notes}`.toLowerCase().includes(cleanQuery))),
    [tasks, cleanQuery],
  );
  const activeTasks = useMemo(() => matchingTasks.filter((item) => !item.completed), [matchingTasks]);
  const shownTasks = useMemo(() => (cleanQuery ? matchingTasks : activeTasks).slice(0, 3), [matchingTasks, activeTasks, cleanQuery]);
  const completedCount = tasks.filter((item) => item.completed).length;
  const todayCount = tasks.filter((item) => !item.completed && item.dueDate === taskDateKey()).length;
  const overdueCount = tasks.filter(isOverdueTask).length;
  const focusTask = activeTasks[0];

  const shownMemos = useMemo(
    () =>
      memos
        .filter(
          (item) =>
            !item.archived &&
            [item.title, item.excerpt, item.folder, ...item.tags]
              .join(' ')
              .toLowerCase()
              .includes(cleanQuery),
        )
        .sort((a, b) => (a.pinned === b.pinned ? b.updatedAt - a.updatedAt : a.pinned ? -1 : 1))
        .slice(0, 3),
    [memos, cleanQuery],
  );

  const pinnedCount = memos.filter((item) => !item.archived && item.pinned).length;
  const modeTitle =
    mode === 'tasks'
      ? l('Agenda terdekat', 'Upcoming plan')
      : pinnedCount > 0
        ? l('Disematkan', 'Pinned notes')
        : l('Catatan terbaru', 'Recent notes');

  if (!isReady) return <HomeLoading />;

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top']}>
      <TabFadeWrapper>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 10) + 108 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <FadeSlideIn distance={6}>
            <View style={styles.greeting}>
              <ScalePressable onPress={() => router.push('/profile-form')} style={[styles.avatar, { backgroundColor: colors.tag }]} accessibilityRole="button" accessibilityLabel={l('Edit profil', 'Edit profile')}>
                <Text style={[styles.avatarText, { color: colors.primaryStrong }]}>{profile.initials}</Text>
              </ScalePressable>
              <View style={styles.greetingCopy}>
                <Text style={[styles.hello, { color: colors.muted }]}>{greetingByHour(language)}</Text>
                <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>{profile.name || t('hello')}</Text>
              </View>
              <ScalePressable onPress={() => router.push('/settings')} style={[styles.setting, { backgroundColor: colors.surfaceSoft }]} accessibilityRole="button" accessibilityLabel={l('Pengaturan', 'Settings')}>
                <Feather name="settings" color={colors.text} size={18} />
              </ScalePressable>
            </View>
          </FadeSlideIn>

          <FadeSlideIn delay={35} distance={6}>
            <View style={[styles.search, { backgroundColor: colors.surfaceSoft }]}>
              <Feather name="search" size={17} color={colors.muted} />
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
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityRole="button" accessibilityLabel={l('Hapus pencarian', 'Clear search')}>
                  <Feather name="x-circle" size={16} color={colors.muted} />
                </Pressable>
              )}
            </View>
          </FadeSlideIn>

          <FadeSlideIn delay={60} distance={6}>
            <AnimatedSegmentedControl
              value={mode}
              onChange={(next) => {
                triggerLayoutMotion(180);
                setMode(next);
              }}
              colors={colors}
              style={styles.switcher}
              options={[
                { value: 'tasks', label: t('tasks'), icon: <Feather name="check-square" size={13} color={mode === 'tasks' ? colors.primary : colors.muted} /> },
                { value: 'memos', label: t('memos'), icon: <Feather name="book-open" size={13} color={mode === 'memos' ? colors.primary : colors.muted} /> },
              ]}
            />
          </FadeSlideIn>

          {mode === 'tasks' && !cleanQuery && (
            <FadeSlideIn delay={85} distance={8}>
              <DailyFocus
                task={focusTask}
                completedCount={completedCount}
                totalCount={tasks.length}
                todayCount={todayCount}
                overdueCount={overdueCount}
                colors={colors}
                isDark={isDark}
                language={language}
              />
            </FadeSlideIn>
          )}

          <View style={styles.contentHeader}>
            <Text style={[styles.contentTitle, { color: colors.text }]}>{modeTitle}</Text>
            <ScalePressable
              onPress={() => {
                const trimmed = query.trim();
                router.push(
                  mode === 'tasks'
                    ? { pathname: '/tasks', params: trimmed ? { q: trimmed } : {} }
                    : { pathname: '/memos', params: trimmed ? { q: trimmed } : {} },
                );
              }}
              style={styles.seeAllBtn}
              accessibilityRole="button"
              accessibilityLabel={l('Lihat semua', 'See all')}
            >
              <Text style={[styles.seeAllText, { color: colors.primary }]}>{l('Lihat semua', 'See all')}</Text>
              <Feather name="chevron-right" size={14} color={colors.primary} />
            </ScalePressable>
          </View>

          {mode === 'tasks' ? (
            <View>
              {shownTasks.map((task, idx) => (
                <FadeSlideIn key={task.id} delay={idx * 40} distance={6}>
                  <TaskCard
                    task={task}
                    onToggle={() => toggleTask(task.id)}
                    onPress={() => router.push({ pathname: '/task-detail', params: { id: task.id } })}
                  />
                </FadeSlideIn>
              ))}
              {shownTasks.length === 0 && (
                <EmptyHome
                  mode="tasks"
                  query={cleanQuery}
                  completedAll={tasks.length > 0 && activeTasks.length === 0}
                  onPress={() => router.push('/task-form')}
                />
              )}
            </View>
          ) : (
            <View>
              {shownMemos.map((memo, idx) => (
                <FadeSlideIn key={memo.id} delay={idx * 40} distance={6}>
                  <MemoCard
                    memo={memo}
                    compact
                    onPress={() => router.push({ pathname: '/memo-detail', params: { id: memo.id } })}
                    onPin={() => toggleMemoPin(memo.id)}
                    onFavorite={() => toggleMemoFavorite(memo.id)}
                  />
                </FadeSlideIn>
              ))}
              {shownMemos.length === 0 && (
                <EmptyHome mode="memos" query={cleanQuery} completedAll={false} onPress={() => router.push('/memo-form')} />
              )}
            </View>
          )}
        </ScrollView>
      </TabFadeWrapper>
    </SafeAreaView>
  );
}

function DailyFocus({
  task,
  completedCount,
  totalCount,
  todayCount,
  overdueCount,
  colors,
  isDark,
  language,
}: {
  task?: Task;
  completedCount: number;
  totalCount: number;
  todayCount: number;
  overdueCount: number;
  colors: ReturnType<typeof useMemoa>['colors'];
  isDark: boolean;
  language: 'id' | 'en';
}) {
  const l = (indonesian: string, english: string) => (language === 'en' ? english : indonesian);
  const progress = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;
  return (
    <View style={[styles.focusCard, cardElevation(isDark, colors.shadow), { backgroundColor: colors.surface }]}>
      <View style={styles.focusHead}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.focusEyebrow, { color: colors.primary }]}>{l('FOKUS HARI INI', "TODAY'S FOCUS")}</Text>
          <Text style={[styles.focusTitle, { color: colors.text }]}>
            {task ? l('Satu langkah paling dekat', 'Closest next step') : l('Hari yang lapang', 'A clear day ahead')}
          </Text>
        </View>
        <View style={[styles.focusProgress, { backgroundColor: colors.tag }]}>
          <Text style={[styles.focusProgressText, { color: colors.primary }]}>{progress}%</Text>
        </View>
      </View>

      <AnimatedProgressBar progress={progress} trackColor={colors.surfaceSoft} fillColor={colors.success} height={6} style={{ marginTop: 14 }} />

      {task ? (
        <ScalePressable
          onPress={() => router.push({ pathname: '/task-detail', params: { id: task.id } })}
          style={[styles.focusTask, { backgroundColor: colors.surfaceSoft }]}
          accessibilityRole="button"
          accessibilityLabel={`${task.title}, ${formatTaskDate(task.dueDate, language)} ${task.time}`}
        >
          <View style={[styles.focusTaskIcon, { backgroundColor: task.priority === 'high' ? `${colors.danger}22` : colors.tag }]}>
            <Feather name={task.priority === 'high' ? 'flag' : 'check-square'} size={15} color={task.priority === 'high' ? colors.danger : colors.primary} />
          </View>
          <View style={styles.focusTaskCopy}>
            <Text numberOfLines={1} style={[styles.focusTaskTitle, { color: colors.text }]}>{task.title}</Text>
            <Text style={[styles.focusTaskMeta, { color: colors.muted }]}>{formatTaskDate(task.dueDate, language)} · {task.time}</Text>
          </View>
          <Feather name="chevron-right" size={16} color={colors.muted} />
        </ScalePressable>
      ) : (
        <Text style={[styles.focusEmpty, { color: colors.muted }]}>
          {l('Belum ada tugas aktif. Tambahkan satu hal kecil saat kamu siap.', 'No active task yet. Add one small thing when you are ready.')}
        </Text>
      )}

      <View style={styles.focusFooter}>
        <Text style={[styles.focusSummary, { color: colors.muted }]}>
          {todayCount} {l('hari ini', 'today')}
          {overdueCount > 0 ? ` · ${overdueCount} ${l('terlewat', 'overdue')}` : ''}
        </Text>
        <View style={styles.quickActions}>
          <ScalePressable onPress={() => router.push('/task-form')} style={[styles.quickAction, { backgroundColor: colors.primary }]} accessibilityRole="button" accessibilityLabel={l('Tugas', 'Task')}>
            <Feather name="plus" size={13} color={colors.onPrimary} />
            <Text style={[styles.quickActionText, { color: colors.onPrimary }]}>{l('Tugas', 'Task')}</Text>
          </ScalePressable>
          <ScalePressable onPress={() => router.push('/memo-form')} style={[styles.quickAction, { backgroundColor: colors.tag }]} accessibilityRole="button" accessibilityLabel={l('Memo', 'Memo')}>
            <Feather name="edit-3" size={12} color={colors.primary} />
            <Text style={[styles.quickActionText, { color: colors.primary }]}>{l('Memo', 'Memo')}</Text>
          </ScalePressable>
        </View>
      </View>
    </View>
  );
}

function EmptyHome({ mode, query, completedAll, onPress }: { mode: HomeMode; query: string; completedAll: boolean; onPress: () => void }) {
  const { colors, isDark, language } = useMemoa();
  const isEnglish = language === 'en';
  const title = query
    ? isEnglish ? 'Nothing matched your search' : 'Belum ada yang cocok'
    : mode === 'tasks' && completedAll
      ? isEnglish ? 'All done for now' : 'Semua sudah selesai'
      : mode === 'tasks' ? (isEnglish ? 'A calm day starts here' : 'Hari tenang dimulai di sini') : isEnglish ? 'Keep your ideas close' : 'Simpan ide tetap dekat';
  const body = query
    ? isEnglish ? 'Try another word or clear the search.' : 'Coba kata lain atau hapus pencarian.'
    : mode === 'tasks' && completedAll
      ? isEnglish ? 'You checked off everything on your list.' : 'Semua tugas di daftarmu sudah selesai.'
      : mode === 'tasks' ? (isEnglish ? 'Add one small task when ready.' : 'Tambahkan satu tugas kecil saat siap.') : isEnglish ? 'Write a thought, note, or quick reminder.' : 'Tulis catatan, ide, atau pengingat kecil.';
  const action = mode === 'tasks' ? (isEnglish ? 'Add a task' : 'Tambah tugas') : isEnglish ? 'Write a note' : 'Tulis catatan';
  return (
    <View style={[styles.empty, cardElevation(isDark, colors.shadow), { backgroundColor: colors.surface }]}>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.emptyBody, { color: colors.muted }]}>{body}</Text>
      {!query && (
        <ScalePressable onPress={onPress} style={[styles.emptyButton, { backgroundColor: colors.primary }]} accessibilityRole="button" accessibilityLabel={action}>
          <Text style={[styles.emptyButtonText, { color: colors.onPrimary }]}>{action}</Text>
        </ScalePressable>
      )}
    </View>
  );
}

function HomeLoading() {
  const { colors } = useMemoa();
  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top']} />;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { paddingHorizontal: 24, paddingTop: 20 },
  greeting: { flexDirection: 'row', alignItems: 'center', marginBottom: 18, gap: 12 },
  greetingCopy: { flex: 1, minWidth: 0 },
  avatar: { height: 50, width: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 21, fontWeight: '800' },
  hello: { fontSize: 12.5, fontWeight: '600' },
  name: { fontSize: 20, fontWeight: '800', marginTop: 1, letterSpacing: -0.3 },
  setting: { height: 40, width: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  search: { height: 46, borderRadius: 16, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, marginBottom: 14 },
  searchInput: { flex: 1, fontSize: 14, marginLeft: 10, fontWeight: '500', paddingVertical: 0 },
  switcher: { marginBottom: 18 },
  focusCard: { borderRadius: 24, padding: 18, marginBottom: 20 },
  focusHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  focusEyebrow: { fontSize: 10, letterSpacing: 0.7, fontWeight: '800' },
  focusTitle: { fontSize: 16, fontWeight: '800', marginTop: 3 },
  focusProgress: { minWidth: 44, height: 28, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  focusProgressText: { fontSize: 11, fontWeight: '800' },
  focusTask: { minHeight: 54, borderRadius: 15, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 11, marginTop: 14 },
  focusTaskIcon: { height: 32, width: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  focusTaskCopy: { flex: 1, minWidth: 0 },
  focusTaskTitle: { fontSize: 13, fontWeight: '700' },
  focusTaskMeta: { fontSize: 10.5, fontWeight: '600', marginTop: 2 },
  focusEmpty: { fontSize: 12, lineHeight: 18, marginTop: 12 },
  focusFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 14 },
  focusSummary: { flex: 1, fontSize: 11, fontWeight: '600' },
  quickActions: { flexDirection: 'row', gap: 7 },
  quickAction: { height: 32, borderRadius: 12, paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4 },
  quickActionText: { fontSize: 11, fontWeight: '800' },
  contentHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  contentTitle: { fontSize: 16, fontWeight: '800' },
  seeAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 4 },
  seeAllText: { fontSize: 12, fontWeight: '700' },
  empty: { alignItems: 'center', borderRadius: 24, paddingHorizontal: 24, paddingVertical: 26, marginBottom: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  emptyBody: { fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 6 },
  emptyButton: { minHeight: 38, borderRadius: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', marginTop: 15 },
  emptyButtonText: { fontSize: 12, fontWeight: '800' },
});
