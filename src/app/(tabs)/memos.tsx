import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { FolderFilter } from '../../components/FolderFilter';
import { MemoCard } from '../../components/MemoCard';
import { FadeSlideIn, ScalePressable, TabFadeWrapper, triggerLayoutMotion } from '../../components/Motion';
import { useMemoa } from '../../context/MemoaContext';
import { Memo } from '../../types';

type Scope = 'all' | 'pinned' | 'favorite' | 'archived';

export default function MemosScreen() {
  const { memos, folders, memoPreferences, toggleMemoPin, toggleMemoFavorite, colors, language, t } = useMemoa();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ q?: string }>();
  const paramQuery = typeof params.q === 'string' ? params.q : '';
  const [searchOpen, setSearchOpen] = useState(Boolean(paramQuery));
  const [query, setQuery] = useState(paramQuery);
  const [folder, setFolder] = useState('__all__');
  const [scope, setScope] = useState<Scope>('all');
  const [appliedParam, setAppliedParam] = useState(paramQuery);
  const l = (id: string, en: string) => (language === 'en' ? en : id);

  if (paramQuery !== appliedParam) {
    setAppliedParam(paramQuery);
    if (paramQuery) {
      setQuery(paramQuery);
      setSearchOpen(true);
    }
  }

  const scopes: { value: Scope; id: string; en: string }[] = [
    { value: 'all', id: 'Semua', en: 'All' },
    { value: 'pinned', id: 'Pin', en: 'Pinned' },
    { value: 'favorite', id: 'Favorit', en: 'Favorites' },
    { value: 'archived', id: 'Arsip', en: 'Archive' },
  ];

  const categories = useMemo(
    () => [...new Set([...folders.map((item) => item.name), ...memos.map((memo) => memo.folder)].filter(Boolean))],
    [folders, memos],
  );

  const shownMemos = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const matchesScope = (memo: Memo) => {
      if (scope === 'archived') return memo.archived;
      if (memo.archived) return false;
      if (scope === 'pinned') return memo.pinned;
      if (scope === 'favorite') return memo.favorite;
      return true;
    };
    const items = memos.filter((memo) => {
      const searchable = [memo.title, memo.excerpt, memo.folder, ...memo.tags].join(' ').toLowerCase();
      return matchesScope(memo) && (folder === '__all__' || memo.folder === folder) && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
    return items.sort((a, b) => {
      if (scope === 'all' && a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (memoPreferences.sort === 'oldest') return a.updatedAt - b.updatedAt;
      if (memoPreferences.sort === 'title') return a.title.localeCompare(b.title);
      return b.updatedAt - a.updatedAt;
    });
  }, [memos, scope, folder, query, memoPreferences.sort]);

  const fabBottom = Math.max(insets.bottom, 10) + 94;

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top']}>
      <TabFadeWrapper>
        {/* Minimal, Clean Header */}
        <View style={styles.header}>
          {searchOpen ? (
            <View style={[styles.searchBox, { backgroundColor: colors.surfaceSoft }]}>
              <Feather name="search" size={16} color={colors.muted} />
              <TextInput
                autoFocus
                value={query}
                onChangeText={setQuery}
                placeholder={t('searchMemos')}
                placeholderTextColor={colors.muted}
                style={[styles.searchInput, { color: colors.text }]}
                accessibilityLabel={t('searchMemos')}
              />
            </View>
          ) : (
            <Text style={[styles.heading, { color: colors.text }]}>{t('memos')}</Text>
          )}
          <View style={styles.headerButtons}>
            <RoundIcon name="folder" onPress={() => router.push('/folders')} colors={colors} label={l('Kelola folder', 'Manage folders')} />
            <RoundIcon
              name={searchOpen ? 'x' : 'search'}
              onPress={() => {
                triggerLayoutMotion(180);
                setSearchOpen(!searchOpen);
                if (searchOpen) setQuery('');
              }}
              colors={colors}
              label={searchOpen ? l('Tutup pencarian', 'Close search') : l('Cari memo', 'Search memos')}
            />
          </View>
        </View>

        <FlatList
          data={shownMemos}
          keyExtractor={(memo) => memo.id}
          contentContainerStyle={[styles.content, { paddingBottom: fabBottom + 86 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={9}
          removeClippedSubviews
          ListHeaderComponent={
            <>
              {/* Single Clean Scope Row */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scopeRow} style={styles.scopeScroll}>
                {scopes.map((item) => {
                  const active = scope === item.value;
                  const label = language === 'en' ? item.en : item.id;
                  return (
                    <ScalePressable
                      key={item.value}
                      onPress={() => {
                        triggerLayoutMotion(180);
                        setScope(item.value);
                      }}
                      style={[
                        styles.scopePill,
                        { backgroundColor: active ? colors.primary : colors.surfaceSoft },
                      ]}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={label}
                    >
                      <Text style={[styles.scopeText, { color: active ? colors.onPrimary : colors.muted }]}>
                        {label}
                      </Text>
                    </ScalePressable>
                  );
                })}
              </ScrollView>

              {/* Subtle Folder Filter */}
              {categories.length > 0 && (
                <View style={styles.folderBar}>
                  <FolderFilter
                    folders={categories}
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
            </>
          }
          renderItem={({ item: memo, index: idx }) => (
            <FadeSlideIn delay={Math.min(idx * 35, 200)} distance={8}>
              <MemoCard
                memo={memo}
                compact={memoPreferences.compact}
                onPress={() => router.push({ pathname: '/memo-detail', params: { id: memo.id } })}
                onPin={() => toggleMemoPin(memo.id)}
                onFavorite={() => toggleMemoFavorite(memo.id)}
              />
            </FadeSlideIn>
          )}
          ListEmptyComponent={
            <EmptyScope scope={scope} query={query} onCreate={() => router.push('/memo-form')} colors={colors} language={language} />
          }
        />

        <ScalePressable
          onPress={() => router.push('/memo-form')}
          containerStyle={[styles.fabHost, { bottom: fabBottom }]}
          style={[styles.fab, { backgroundColor: colors.primary, shadowColor: colors.shadow }]}
          accessibilityRole="button"
          accessibilityLabel={t('addMemo')}
        >
          <Feather name="plus" size={30} color={colors.onPrimary} />
        </ScalePressable>
      </TabFadeWrapper>
    </SafeAreaView>
  );
}

function RoundIcon({ name, onPress, colors, label }: { name: 'search' | 'folder' | 'x'; onPress: () => void; colors: ReturnType<typeof useMemoa>['colors']; label: string }) {
  return (
    <ScalePressable onPress={onPress} style={[styles.roundIcon, { backgroundColor: colors.surfaceSoft }]} accessibilityRole="button" accessibilityLabel={label}>
      <Feather name={name} color={colors.text} size={17} />
    </ScalePressable>
  );
}

function EmptyScope({ scope, query, onCreate, colors, language }: { scope: Scope; query: string; onCreate: () => void; colors: ReturnType<typeof useMemoa>['colors']; language: 'id' | 'en' }) {
  const copy =
    language === 'en'
      ? query
        ? ['No matching note', 'Try another word or clear the search.']
        : scope === 'archived'
          ? ['No archived notes', 'Archived notes will appear here.']
          : scope === 'favorite'
            ? ['No favorites yet', 'Heart a note to keep it close.']
            : scope === 'pinned'
              ? ['Nothing pinned yet', 'Pin a note to keep it on top.']
              : ['No notes yet', 'Tap + to write your first note.']
      : query
        ? ['Catatan tidak ditemukan', 'Coba kata lain atau hapus pencarian.']
        : scope === 'archived'
          ? ['Belum ada arsip', 'Catatan yang diarsipkan akan tampil di sini.']
          : scope === 'favorite'
            ? ['Belum ada favorit', 'Tandai catatan favoritmu agar mudah dibuka.']
            : scope === 'pinned'
              ? ['Belum ada yang disematkan', 'Sematkan catatan penting agar tetap di atas.']
              : ['Belum ada catatan', 'Ketuk + untuk mulai menulis.'];
  return (
    <View style={styles.emptyWrap}>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{copy[0]}</Text>
      <Text style={[styles.emptyBody, { color: colors.muted }]}>{copy[1]}</Text>
      {scope === 'all' && !query && (
        <ScalePressable onPress={onCreate} style={[styles.emptyCta, { backgroundColor: colors.primary }]} accessibilityRole="button">
          <Text style={[styles.emptyCtaText, { color: colors.onPrimary }]}>{language === 'en' ? 'New note' : 'Tulis catatan'}</Text>
        </ScalePressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: { minHeight: 70, paddingHorizontal: 24, paddingTop: 10, paddingBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 10 },
  heading: { fontSize: 28, fontWeight: '800', flex: 1 },
  searchBox: { flex: 1, height: 40, borderRadius: 14, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600', paddingVertical: 0 },
  headerButtons: { flexDirection: 'row', gap: 8 },
  roundIcon: { height: 38, width: 38, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24, paddingTop: 8 },
  scopeScroll: { marginHorizontal: -24 },
  scopeRow: { paddingHorizontal: 24, gap: 7, paddingBottom: 12 },
  scopePill: { height: 32, borderRadius: 16, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  scopeText: { fontSize: 12, fontWeight: '700' },
  folderBar: { marginBottom: 12 },
  fabHost: { position: 'absolute', right: 24 },
  fab: { height: 56, width: 56, borderRadius: 19, alignItems: 'center', justifyContent: 'center', elevation: 7, shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } },
  emptyWrap: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 48 },
  emptyTitle: { fontSize: 16, fontWeight: '800' },
  emptyBody: { fontSize: 12, textAlign: 'center', lineHeight: 18, marginTop: 6 },
  emptyCta: { height: 38, borderRadius: 19, marginTop: 16, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  emptyCtaText: { fontSize: 12, fontWeight: '800' },
});
