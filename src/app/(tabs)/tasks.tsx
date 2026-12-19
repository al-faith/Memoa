import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { FolderFilter } from '../../components/FolderFilter';
import { AnimatedProgressBar, FadeSlideIn, ScalePressable, TabFadeWrapper, triggerLayoutMotion } from '../../components/Motion';
import { TaskCard } from '../../components/TaskCard';
import { useMemoa } from '../../context/MemoaContext';
import { cardElevation } from '../../theme/tokens';
import { isOverdueTask, sortTasks } from '../../utils/task';

type Scope = 'active' | 'completed' | 'all';

export default function TasksScreen() {
  const { tasks, toggleTask, colors, isDark, language, t } = useMemoa();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ q?: string }>();
  const paramQuery = typeof params.q === 'string' ? params.q : '';
  const [searchOpen, setSearchOpen] = useState(Boolean(paramQuery));
  const [query, setQuery] = useState(paramQuery);
  const [folder, setFolder] = useState('__all__');
  const [scope, setScope] = useState<Scope>('active');
  const [appliedParam, setAppliedParam] = useState(paramQuery);
  const l = (indonesian: string, english: string) => (language === 'en' ? english : indonesian);

  if (paramQuery !== appliedParam) {
    setAppliedParam(paramQuery);
    if (paramQuery) {
      setQuery(paramQuery);
      setSearchOpen(true);
    }
  }
  const folders = useMemo(() => [...new Set(tasks.map((task) => task.folder).filter(Boolean))], [tasks]);
  const active = tasks.filter((task) => !task.completed).length;
  const completed = tasks.length - active;
  const overdue = tasks.filter(isOverdueTask).length;
  const pct = tasks.length ? (completed / tasks.length) * 100 : 0;

  const shownTasks = useMemo(
    () =>
      sortTasks(tasks).filter((task) => {
        const searchable = [task.title, task.folder, task.time, task.notes].join(' ').toLowerCase();
        const matchesSearch = searchable.includes(query.trim().toLowerCase());
        const matchesFolder = folder === '__all__' || task.folder === folder;
        const matchesScope = scope === 'all' ? true : scope === 'active' ? !task.completed : task.completed;
        return matchesSearch && matchesFolder && matchesScope;
      }),
    [tasks, folder, query, scope],
  );

  const scopes: { value: Scope; label: string; count: number }[] = [
    { value: 'active', label: l('Aktif', 'Active'), count: active },
    { value: 'completed', label: l('Selesai', 'Done'), count: completed },
    { value: 'all', label: l('Semua', 'All'), count: tasks.length },
  ];
  const fabBottom = Math.max(insets.bottom, 10) + 94;

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top']}>
      <TabFadeWrapper>
        <View style={styles.header}>
          {searchOpen ? (
            <View style={[styles.searchBox, { backgroundColor: colors.surfaceSoft }]}>
              <Feather name="search" size={16} color={colors.muted} />
              <TextInput
                autoFocus
                value={query}
                onChangeText={setQuery}
                placeholder={t('searchTasks')}
                placeholderTextColor={colors.muted}
                style={[styles.searchInput, { color: colors.text }]}
                accessibilityLabel={t('searchTasks')}
              />
            </View>
          ) : (
            <Text style={[styles.heading, { color: colors.text }]}>{t('tasks')}</Text>
          )}
          <View style={styles.headerButtons}>
            <RoundIcon
              name={searchOpen ? 'x' : 'search'}
              onPress={() => {
                triggerLayoutMotion(180);
                setSearchOpen(!searchOpen);
                if (searchOpen) setQuery('');
              }}
              colors={colors}
              label={searchOpen ? l('Tutup pencarian', 'Close search') : t('searchTasks')}
            />
            <RoundIcon name="settings" onPress={() => router.push('/settings')} colors={colors} label={l('Pengaturan', 'Settings')} />
          </View>
        </View>

        <FlatList
          data={shownTasks}
          keyExtractor={(task) => task.id}
          contentContainerStyle={[styles.content, { paddingBottom: fabBottom + 86 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={9}
          removeClippedSubviews
          ListHeaderComponent={
            <>
              <FadeSlideIn distance={6}>
                <View style={[styles.progressCard, cardElevation(isDark, colors.shadow), { backgroundColor: colors.surface }]}>
                  <View style={styles.progressHead}>
                    <View>
                      <Text style={[styles.progressTitle, { color: colors.text }]}>{l('Ritme harimu', 'Daily rhythm')}</Text>
                      <Text style={[styles.progressCopy, { color: colors.muted }]}>{completed}/{tasks.length || 0} {l('selesai', 'done')}</Text>
                    </View>
                    <View style={[styles.progressValue, { backgroundColor: colors.tag }]}>
                      <Text style={[styles.progressValueText, { color: colors.primary }]}>{Math.round(pct)}%</Text>
                    </View>
                  </View>
                  <AnimatedProgressBar progress={pct} trackColor={colors.surfaceSoft} fillColor={colors.success} height={6} style={{ marginTop: 14 }} />
                </View>
              </FadeSlideIn>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scopeRow} style={styles.scopeScroll}>
                {scopes.map((item) => {
                  const selected = scope === item.value;
                  return (
                    <ScalePressable
                      key={item.value}
                      onPress={() => {
                        triggerLayoutMotion(180);
                        setScope(item.value);
                      }}
                      style={[
                        styles.scopePill,
                        { backgroundColor: selected ? colors.primary : colors.surfaceSoft },
                      ]}
                      accessibilityRole="tab"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`${item.label}, ${item.count}`}
                    >
                      <Text style={[styles.scopeText, { color: selected ? colors.onPrimary : colors.muted }]}>{item.label}</Text>
                      <Text style={[styles.scopeCount, { color: selected ? colors.onPrimary : colors.muted }]}>{item.count}</Text>
                    </ScalePressable>
                  );
                })}
              </ScrollView>

              {folders.length > 0 && (
                <View style={styles.folderBar}>
                  <FolderFilter
                    folders={folders}
                    selected={folder}
                    onSelect={(next) => {
                      triggerLayoutMotion(180);
                      setFolder(next);
                    }}
                    colors={colors}
                    allLabel={t('all')}
                  />
                </View>
              )}

              {overdue > 0 && scope !== 'completed' && (
                <FadeSlideIn distance={6}>
                  <View style={[styles.overdue, { backgroundColor: `${colors.danger}16` }]}>
                    <Feather name="alert-circle" size={16} color={colors.danger} />
                    <Text style={[styles.overdueTitle, { color: colors.text }]}>
                      {overdue} {l('tugas melewati jadwal', 'overdue task')}{overdue > 1 ? l('', 's') : ''}
                    </Text>
                  </View>
                </FadeSlideIn>
              )}
            </>
          }
          renderItem={({ item: task, index: idx }) => (
            <FadeSlideIn delay={Math.min(idx * 35, 200)} distance={6}>
              <TaskCard
                task={task}
                onToggle={() => toggleTask(task.id)}
                onPress={() => router.push({ pathname: '/task-detail', params: { id: task.id } })}
              />
            </FadeSlideIn>
          )}
          ListEmptyComponent={
            <EmptyTasks scope={scope} hasQuery={Boolean(query.trim())} onCreate={() => router.push('/task-form')} colors={colors} isDark={isDark} language={language} />
          }
        />

        <ScalePressable
          onPress={() => router.push('/task-form')}
          containerStyle={[styles.fabHost, { bottom: fabBottom }]}
          style={[styles.fab, { backgroundColor: colors.primary, shadowColor: colors.shadow }]}
          accessibilityRole="button"
          accessibilityLabel={t('addTask')}
        >
          <Feather name="plus" size={30} color={colors.onPrimary} />
        </ScalePressable>
      </TabFadeWrapper>
    </SafeAreaView>
  );
}

function RoundIcon({ name, onPress, colors, label }: { name: 'search' | 'settings' | 'x'; onPress: () => void; colors: ReturnType<typeof useMemoa>['colors']; label: string }) {
  return (
    <ScalePressable onPress={onPress} style={[styles.roundIcon, { backgroundColor: colors.surfaceSoft }]} accessibilityRole="button" accessibilityLabel={label}>
      <Feather name={name} color={colors.text} size={17} />
    </ScalePressable>
  );
}

function EmptyTasks({ scope, hasQuery, onCreate, colors, isDark, language }: { scope: Scope; hasQuery: boolean; onCreate: () => void; colors: ReturnType<typeof useMemoa>['colors']; isDark: boolean; language: 'id' | 'en' }) {
  const copy =
    language === 'en'
      ? hasQuery
        ? ['No matching task', 'Try another word or clear your search.']
        : scope === 'completed'
          ? ['Nothing completed yet', 'Check off a task to see it here.']
          : ['Your plan is open', 'Add one clear task for today.']
      : hasQuery
        ? ['Tugas tidak ditemukan', 'Coba kata lain atau hapus pencarian.']
        : scope === 'completed'
          ? ['Belum ada yang selesai', 'Centang tugas yang selesai agar tampil di sini.']
          : ['Rencanamu masih terbuka', 'Tambahkan satu tugas kecil untuk hari ini.'];
  return (
    <View style={[styles.empty, cardElevation(isDark, colors.shadow), { backgroundColor: colors.surface }]}>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{copy[0]}</Text>
      <Text style={[styles.emptyBody, { color: colors.muted }]}>{copy[1]}</Text>
      {!hasQuery && scope !== 'completed' && (
        <ScalePressable onPress={onCreate} style={[styles.emptyCta, { backgroundColor: colors.primary }]} accessibilityRole="button">
          <Text style={[styles.emptyCtaText, { color: colors.onPrimary }]}>{language === 'en' ? 'Add a task' : 'Tambah tugas'}</Text>
        </ScalePressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: { minHeight: 68, paddingHorizontal: 24, paddingTop: 10, paddingBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 10 },
  heading: { fontSize: 28, fontWeight: '800', flex: 1, letterSpacing: -0.4 },
  searchBox: { flex: 1, height: 40, borderRadius: 14, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600', paddingVertical: 0 },
  headerButtons: { flexDirection: 'row', gap: 8 },
  roundIcon: { height: 38, width: 38, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24, paddingTop: 8 },
  progressCard: { borderRadius: 24, padding: 17, marginBottom: 14 },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  progressTitle: { fontSize: 15, fontWeight: '800' },
  progressCopy: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  progressValue: { minWidth: 44, height: 28, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  progressValueText: { fontSize: 11, fontWeight: '800' },
  scopeScroll: { marginHorizontal: -24 },
  scopeRow: { paddingHorizontal: 24, gap: 7, paddingBottom: 12 },
  scopePill: { height: 33, borderRadius: 16, paddingHorizontal: 13, alignItems: 'center', flexDirection: 'row', gap: 6 },
  scopeText: { fontSize: 12, fontWeight: '700' },
  scopeCount: { fontSize: 10.5, fontWeight: '800', opacity: 0.8 },
  folderBar: { marginBottom: 12 },
  overdue: { borderRadius: 15, paddingHorizontal: 13, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 12 },
  overdueTitle: { fontSize: 12, fontWeight: '700', flex: 1 },
  fabHost: { position: 'absolute', right: 24 },
  fab: { height: 56, width: 56, borderRadius: 19, alignItems: 'center', justifyContent: 'center', elevation: 7, shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } },
  empty: { alignItems: 'center', borderRadius: 24, paddingHorizontal: 24, paddingVertical: 26, marginTop: 4 },
  emptyTitle: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  emptyBody: { fontSize: 12, lineHeight: 18, marginTop: 6, textAlign: 'center' },
  emptyCta: { minHeight: 38, borderRadius: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', marginTop: 15 },
  emptyCtaText: { fontSize: 12, fontWeight: '800' },
});
