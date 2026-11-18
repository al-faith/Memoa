import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMemoa } from '../context/MemoaContext';

export default function MemoDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { memos, colors, language, deleteMemo, toggleMemoPin, toggleMemoFavorite, toggleMemoArchive, toggleChecklistItem, duplicateMemo, t } = useMemoa();
  const memo = memos.find((item) => item.id === id);
  if (!memo) return <Missing />;
  const l = (idText: string, enText: string) => language === 'en' ? enText : idText;
  const done = memo.checklist.filter((item) => item.completed).length;
  const updated = new Date(memo.updatedAt).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'short' });
  const reminderLabel = memo.reminder === 'tomorrow' ? l('Besok', 'Tomorrow') : memo.reminder === 'week' ? l('Minggu ini', 'This week') : memo.reminder;
  const remove = () => Alert.alert(t('deleteMemo'), t('deleteMemoBody'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('delete'), style: 'destructive', onPress: () => { deleteMemo(memo.id); router.back(); } },
  ]);
  const archive = () => {
    toggleMemoArchive(memo.id);
    if (!memo.archived) router.back();
  };

  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
    <View style={styles.topbar}>
      <Pressable onPress={() => router.back()} style={[styles.iconButton, { borderColor: colors.border }]} accessibilityLabel={t('back')}><Feather name="arrow-left" size={20} color={colors.text} /></Pressable>
      <View style={styles.actions}>
        <Pressable onPress={() => router.push({ pathname: '/memo-form', params: { id: memo.id } })} style={[styles.iconButton, { borderColor: colors.border }]} accessibilityLabel={l('Edit memo', 'Edit memo')}><Feather name="edit-3" size={18} color={colors.text} /></Pressable>
        <Pressable onPress={remove} style={[styles.iconButton, { borderColor: colors.border }]} accessibilityLabel={t('deleteMemo')}><Feather name="trash-2" size={18} color={colors.danger} /></Pressable>
      </View>
    </View>

    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.badgeRow}>
        <View style={[styles.kind, { backgroundColor: colors.tag }]}><Feather name="folder" size={14} color={colors.primary} /><Text style={[styles.kindText, { color: colors.text }]}>{memo.folder}</Text></View>
        {memo.archived && <View style={[styles.archived, { backgroundColor: colors.surfaceSoft }]}><Feather name="archive" size={12} color={colors.muted} /><Text style={[styles.archivedText, { color: colors.muted }]}>{l('Diarsipkan', 'Archived')}</Text></View>}
      </View>
      {memo.tags.length > 0 && <View style={styles.tagRow}>{memo.tags.map((tag) => <View key={tag} style={[styles.tag, { borderColor: colors.border }]}><Text style={[styles.tagText, { color: colors.muted }]}>#{tag}</Text></View>)}</View>}

      <Text style={[styles.title, { color: colors.text }]}>{memo.title}</Text>
      <View style={styles.meta}><Text style={[styles.date, { color: colors.muted }]}>{memo.createdAt}</Text><View style={[styles.dot, { backgroundColor: colors.border }]} /><Text style={[styles.date, { color: colors.muted }]}>{l('Diperbarui', 'Updated')} {updated}</Text></View>

      <View style={styles.actionRow}>
        <Action icon={memo.pinned ? 'bookmark' : 'bookmark'} label={memo.pinned ? l('Lepas pin', 'Unpin') : l('Sematkan', 'Pin')} active={memo.pinned} onPress={() => toggleMemoPin(memo.id)} colors={colors} />
        <Action icon={memo.favorite ? 'heart' : 'heart'} label={memo.favorite ? l('Favorit', 'Favorite') : l('Favorit', 'Favorite')} active={memo.favorite} favorite onPress={() => toggleMemoFavorite(memo.id)} colors={colors} />
        <Action icon={memo.archived ? 'inbox' : 'archive'} label={memo.archived ? l('Pulihkan', 'Restore') : l('Arsip', 'Archive')} active={memo.archived} onPress={archive} colors={colors} />
        <Action icon="copy" label={l('Duplikat', 'Copy')} onPress={() => duplicateMemo(memo.id)} colors={colors} />
      </View>

      {reminderLabel && <View style={[styles.reminder, { backgroundColor: colors.tag }]}><Feather name="bell" size={15} color={colors.primary} /><View><Text style={[styles.reminderLabel, { color: colors.text }]}>{l('Pengingat lokal', 'Local reminder')}</Text><Text style={[styles.reminderText, { color: colors.muted }]}>{reminderLabel}</Text></View></View>}

      {memo.checklist.length > 0 && <View style={[styles.checklistCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.checklistHead}><View><Text style={[styles.checklistTitle, { color: colors.text }]}>{l('Checklist', 'Checklist')}</Text><Text style={[styles.checklistProgress, { color: colors.muted }]}>{done}/{memo.checklist.length} {l('selesai', 'completed')}</Text></View><View style={[styles.progressRing, { backgroundColor: done === memo.checklist.length ? colors.success : colors.tag }]}><MaterialCommunityIcons name={done === memo.checklist.length ? 'check' : 'format-list-checks'} size={18} color={done === memo.checklist.length ? colors.onPrimary : colors.primary} /></View></View>
        <View style={[styles.progressTrack, { backgroundColor: colors.surfaceSoft }]}><View style={[styles.progressFill, { backgroundColor: colors.success, width: `${(done / memo.checklist.length) * 100}%` }]} /></View>
        {memo.checklist.map((item) => <Pressable key={item.id} onPress={() => toggleChecklistItem(memo.id, item.id)} style={styles.checkRow}><View style={[styles.checkBox, { borderColor: item.completed ? colors.primary : colors.border, backgroundColor: item.completed ? colors.primary : colors.input }]}>{item.completed && <Feather name="check" size={14} color={colors.onPrimary} />}</View><Text style={[styles.checkText, { color: colors.text, textDecorationLine: item.completed ? 'line-through' : 'none', opacity: item.completed ? 0.58 : 1 }]}>{item.text}</Text></Pressable>)}
      </View>}

      <View style={[styles.line, { backgroundColor: colors.border }]} />
      <Text style={[styles.body, { color: colors.text }]}>{memo.excerpt}</Text>
    </ScrollView>
  </SafeAreaView>;
}

function Action({ icon, label, active = false, favorite = false, onPress, colors }: { icon: React.ComponentProps<typeof Feather>['name']; label: string; active?: boolean; favorite?: boolean; onPress: () => void; colors: ReturnType<typeof useMemoa>['colors'] }) {
  const tone = favorite && active ? colors.danger : active ? colors.primary : colors.text;
  return <Pressable onPress={onPress} style={[styles.action, { borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.tag : colors.surface }]}><Feather name={icon} size={16} color={tone} /><Text numberOfLines={1} style={[styles.actionText, { color: tone }]}>{label}</Text></Pressable>;
}

function Missing() {
  const { colors, t } = useMemoa();
  return <SafeAreaView style={[styles.missing, { backgroundColor: colors.background }]}><Text style={[styles.missingTitle, { color: colors.text }]}>{t('memoMissing')}</Text><Pressable onPress={() => router.back()}><Text style={[styles.backText, { color: colors.primary }]}>{t('back')}</Text></Pressable></SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  topbar: { height: 72, paddingHorizontal: 27, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actions: { flexDirection: 'row', gap: 10 },
  iconButton: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 31, paddingTop: 19, paddingBottom: 48 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, alignSelf: 'flex-start', borderRadius: 12 },
  kindText: { fontSize: 12, fontWeight: '800' },
  archived: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12 },
  archivedText: { fontSize: 10, fontWeight: '700' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  tag: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  tagText: { fontSize: 10, fontWeight: '700' },
  title: { fontSize: 29, lineHeight: 37, fontWeight: '800', marginTop: 20 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 9 },
  date: { fontSize: 11, fontWeight: '600' },
  dot: { height: 3, width: 3, borderRadius: 2 },
  actionRow: { flexDirection: 'row', gap: 7, marginTop: 23 },
  action: { flex: 1, minWidth: 0, height: 58, borderWidth: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 3 },
  actionText: { fontSize: 9, fontWeight: '800' },
  reminder: { marginTop: 20, borderRadius: 16, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  reminderLabel: { fontSize: 12, fontWeight: '800' },
  reminderText: { fontSize: 10, marginTop: 2 },
  checklistCard: { borderWidth: 1.2, borderRadius: 25, padding: 17, marginTop: 22 },
  checklistHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  checklistTitle: { fontSize: 16, fontWeight: '800' },
  checklistProgress: { fontSize: 11, marginTop: 3 },
  progressRing: { height: 35, width: 35, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  progressTrack: { height: 6, borderRadius: 4, overflow: 'hidden', marginTop: 14, marginBottom: 9 },
  progressFill: { height: '100%', borderRadius: 4 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9 },
  checkBox: { height: 21, width: 21, borderRadius: 7, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  checkText: { fontSize: 13, lineHeight: 18, flex: 1 },
  line: { height: 1, marginVertical: 25 },
  body: { fontSize: 16, lineHeight: 26 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 15 },
  missingTitle: { fontWeight: '800', fontSize: 20 },
  backText: { fontWeight: '800' },
});
