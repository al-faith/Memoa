import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { FolderFilter } from '../../components/FolderFilter';
import { MemoCard } from '../../components/MemoCard';
import { useMemoa } from '../../context/MemoaContext';
import { Memo } from '../../types';

type Scope = 'all' | 'pinned' | 'favorite' | 'archived';

export default function MemosScreen() {
  const { memos, folders, memoPreferences, toggleMemoPin, toggleMemoFavorite, colors, language, t } = useMemoa();
  const insets = useSafeAreaInsets();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [folder, setFolder] = useState('__all__');
  const [scope, setScope] = useState<Scope>('all');
  const l = (id: string, en: string) => language === 'en' ? en : id;
  const scopes: { value: Scope; id: string; en: string; icon: React.ComponentProps<typeof Feather>['name'] }[] = [
    { value: 'all', id: 'Semua', en: 'All', icon: 'grid' },
    { value: 'pinned', id: 'Pin', en: 'Pinned', icon: 'bookmark' },
    { value: 'favorite', id: 'Favorit', en: 'Favorites', icon: 'heart' },
    { value: 'archived', id: 'Arsip', en: 'Archive', icon: 'archive' },
  ];
  const categories = useMemo(() => [...new Set([...folders.map((item) => item.name), ...memos.map((memo) => memo.folder)].filter(Boolean))], [folders, memos]);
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
      const searchable = [memo.title, memo.excerpt, memo.folder, ...memo.tags, ...memo.checklist.map((item) => item.text)].join(' ').toLowerCase();
      return matchesScope(memo) && (folder === '__all__' || memo.folder === folder) && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
    return items.sort((a, b) => {
      if (scope === 'all' && a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (memoPreferences.sort === 'oldest') return a.updatedAt - b.updatedAt;
      if (memoPreferences.sort === 'title') return a.title.localeCompare(b.title);
      return b.updatedAt - a.updatedAt;
    });
  }, [memos, scope, folder, query, memoPreferences.sort]);
  const visibleTotal = memos.filter((memo) => scope === 'archived' ? memo.archived : !memo.archived).length;
  const sortLabel = memoPreferences.sort === 'newest' ? l('Terbaru', 'Newest') : memoPreferences.sort === 'oldest' ? l('Terlama', 'Oldest') : 'A–Z';
  const fabBottom = Math.max(insets.bottom, 10) + 92;

  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top']}>
    <View style={[styles.header, { borderColor: colors.border }]}>
      <View style={[styles.headerIcon, { backgroundColor: colors.tag }]}><MaterialCommunityIcons name="message-text-outline" size={27} color={colors.text} /></View>
      {searchOpen ? <TextInput autoFocus value={query} onChangeText={setQuery} placeholder={t('searchMemos')} placeholderTextColor={colors.muted} style={[styles.searchInput, { color: colors.text }]} /> : <View><Text style={[styles.heading, { color: colors.text }]}>{t('memos')}</Text><Text style={[styles.headerHint, { color: colors.muted }]}>{visibleTotal} {l('ruang tersimpan', 'saved notes')}</Text></View>}
      <View style={styles.headerButtons}>
        <RoundIcon name="folder" onPress={() => router.push('/folders')} colors={colors} label={l('Kelola folder', 'Manage folders')} />
        <RoundIcon name={searchOpen ? 'x' : 'search'} onPress={() => { setSearchOpen(!searchOpen); if (searchOpen) setQuery(''); }} colors={colors} label={searchOpen ? l('Tutup pencarian', 'Close search') : l('Cari memo', 'Search memos')} />
      </View>
    </View>

    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: fabBottom + 86 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scopeRow} style={styles.scopeScroll}>
        {scopes.map((item) => <Pressable key={item.value} onPress={() => setScope(item.value)} style={[styles.scopePill, { borderColor: colors.border, backgroundColor: colors.surface }, scope === item.value && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
          <Feather name={item.icon} size={13} color={scope === item.value ? colors.onPrimary : colors.muted} />
          <Text style={[styles.scopeText, { color: colors.text }, scope === item.value && { color: colors.onPrimary }]}>{language === 'en' ? item.en : item.id}</Text>
        </Pressable>)}
      </ScrollView>

      <View style={styles.filters}>
        <FolderFilter folders={categories} selected={folder} onSelect={setFolder} colors={colors} allLabel={t('all')} />
        <View style={[styles.count, { backgroundColor: colors.primary }]}><Text style={[styles.countText, { color: colors.onPrimary }]}>{shownMemos.length} {scope === 'archived' ? l('arsip', 'archived') : t('memoTotal')}</Text></View>
      </View>

      {scope === 'all' && shownMemos.some((memo) => memo.pinned) && <View style={styles.subheading}><Feather name="bookmark" size={14} color={colors.primary} /><Text style={[styles.subheadingText, { color: colors.text }]}>{l('Disematkan lebih dulu', 'Pinned first')}</Text></View>}
      {shownMemos.map((memo) => <MemoCard key={memo.id} memo={memo} compact={memoPreferences.compact} onPress={() => router.push({ pathname: '/memo-detail', params: { id: memo.id } })} onPin={() => toggleMemoPin(memo.id)} onFavorite={() => toggleMemoFavorite(memo.id)} />)}
      {shownMemos.length === 0 && <EmptyScope scope={scope} query={query} onCreate={() => router.push('/memo-form')} colors={colors} language={language} />}
      <Text style={[styles.sortHint, { color: colors.muted }]}>{l('Urutan diatur dari Pengaturan Memoa', 'Order is set from Memoa settings')}: {sortLabel}</Text>
    </ScrollView>

    <Pressable onPress={() => router.push('/memo-form')} style={({ pressed }) => [styles.fab, { backgroundColor: colors.primary, bottom: fabBottom }, pressed && styles.fabPressed]} accessibilityRole="button" accessibilityLabel={t('addMemo')}><Feather name="plus" size={36} color={colors.onPrimary} /></Pressable>
  </SafeAreaView>;
}

function RoundIcon({ name, onPress, colors, label }: { name: 'search' | 'folder' | 'x'; onPress: () => void; colors: ReturnType<typeof useMemoa>['colors']; label: string }) {
  return <Pressable onPress={onPress} style={[styles.roundIcon, { borderColor: colors.border }]} accessibilityLabel={label}><Feather name={name} color={colors.text} size={18} /></Pressable>;
}

function EmptyScope({ scope, query, onCreate, colors, language }: { scope: Scope; query: string; onCreate: () => void; colors: ReturnType<typeof useMemoa>['colors']; language: 'id' | 'en' }) {
  const copy = language === 'en'
    ? (query ? ['No matching memo', 'Try another word or clear the search.'] : scope === 'archived' ? ['No archived memo', 'Archive a memo when you no longer need it in your main space.'] : scope === 'favorite' ? ['No favorites yet', 'Mark the memos you return to most often.'] : scope === 'pinned' ? ['Nothing pinned yet', 'Pin a memo to keep it at the top.'] : ['Your memo space is empty', 'Capture an idea, a story, or a small reminder.'])
    : (query ? ['Memo tidak ditemukan', 'Coba kata lain atau hapus pencarian.'] : scope === 'archived' ? ['Belum ada memo arsip', 'Arsipkan memo yang tidak ingin tampil di ruang utama.'] : scope === 'favorite' ? ['Belum ada memo favorit', 'Tandai memo yang paling sering ingin kamu buka.'] : scope === 'pinned' ? ['Belum ada memo disematkan', 'Sematkan memo agar selalu berada di bagian atas.'] : ['Ruang memomu masih kosong', 'Tangkap ide, cerita, atau pengingat kecil.']);
  return <View style={styles.emptyWrap}><View style={[styles.emptyIcon, { backgroundColor: colors.tag }]}><Feather name="edit-3" size={21} color={colors.primary} /></View><Text style={[styles.emptyTitle, { color: colors.text }]}>{copy[0]}</Text><Text style={[styles.emptyBody, { color: colors.muted }]}>{copy[1]}</Text>{scope === 'all' && !query && <Pressable onPress={onCreate} style={[styles.emptyCta, { backgroundColor: colors.primary }]}><Text style={[styles.emptyCtaText, { color: colors.onPrimary }]}>{language === 'en' ? 'Write a memo' : 'Tulis memo'}</Text></Pressable>}</View>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: { minHeight: 101, borderBottomWidth: 1, paddingHorizontal: 31, flexDirection: 'row', alignItems: 'center' },
  headerIcon: { width: 59, height: 59, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: 15 },
  heading: { fontSize: 25, fontWeight: '800' },
  headerHint: { fontSize: 10, fontWeight: '600', marginTop: 2 },
  searchInput: { flex: 1, fontSize: 18, fontWeight: '700' },
  headerButtons: { marginLeft: 'auto', flexDirection: 'row', gap: 8 },
  roundIcon: { height: 34, width: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 31, paddingTop: 14 },
  scopeScroll: { marginHorizontal: -31 },
  scopeRow: { paddingHorizontal: 31, gap: 8, paddingBottom: 13 },
  scopePill: { height: 33, borderWidth: 1, borderRadius: 17, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 5 },
  scopeText: { fontSize: 11, fontWeight: '800' },
  filters: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  count: { height: 31, borderRadius: 16, paddingHorizontal: 13, justifyContent: 'center' },
  countText: { fontSize: 10, fontWeight: '800' },
  subheading: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  subheadingText: { fontSize: 12, fontWeight: '800' },
  sortHint: { textAlign: 'center', fontSize: 9, lineHeight: 13, marginTop: 5 },
  fab: { position: 'absolute', right: 30, height: 59, width: 59, borderRadius: 19, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#21352A', shadowOpacity: 0.16, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  fabPressed: { opacity: 0.75 },
  emptyWrap: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 31 },
  emptyIcon: { height: 53, width: 53, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 16, fontWeight: '800', marginTop: 13 },
  emptyBody: { fontSize: 11, textAlign: 'center', lineHeight: 16, marginTop: 5 },
  emptyCta: { height: 37, borderRadius: 19, marginTop: 15, paddingHorizontal: 17, alignItems: 'center', justifyContent: 'center' },
  emptyCtaText: { fontSize: 11, fontWeight: '800' },
});
