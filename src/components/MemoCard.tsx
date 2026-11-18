import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMemoa } from '../context/MemoaContext';
import { Memo } from '../types';

type MemoCardProps = {
  memo: Memo;
  compact?: boolean;
  onPress?: () => void;
  onPin?: () => void;
  onFavorite?: () => void;
};

export function MemoCard({ memo, compact = false, onPress, onPin, onFavorite }: MemoCardProps) {
  const { colors, language } = useMemoa();
  const l = (id: string, en: string) => language === 'en' ? en : id;
  const completed = memo.checklist.filter((item) => item.completed).length;
  const checklistTotal = memo.checklist.length;
  const tags = memo.tags.slice(0, 2);
  const reminderLabel = memo.reminder === 'tomorrow' ? l('Besok', 'Tomorrow') : memo.reminder === 'week' ? l('Minggu ini', 'This week') : memo.reminder;
  const accent = memo.color === 'peach'
    ? `${colors.warning}26`
    : memo.color === 'lavender'
      ? '#A88CD426'
      : memo.color === 'cream'
        ? colors.surfaceSoft
        : colors.tag;

  return <Pressable
    onPress={onPress}
    disabled={!onPress}
    style={({ pressed }) => [
      styles.card,
      compact && styles.cardCompact,
      { borderColor: colors.border, backgroundColor: colors.surface, opacity: memo.archived ? 0.72 : 1 },
      pressed && onPress && styles.pressed,
    ]}
  >
    <View style={styles.titleRow}>
      <View style={[styles.bookIcon, { backgroundColor: accent }]}>
        <Feather name="book-open" size={15} color={colors.primary} />
      </View>
      <Text numberOfLines={compact ? 1 : 2} style={[styles.title, { color: colors.text }]}>{memo.title}</Text>
      <View style={styles.actions}>
        {memo.archived && <MaterialCommunityIcons name="archive-outline" size={18} color={colors.muted} />}
        {onPin ? <Pressable onPress={(event) => { event.stopPropagation(); onPin(); }} hitSlop={8} accessibilityRole="button" accessibilityLabel={memo.pinned ? l('Lepas sematan memo', 'Unpin memo') : l('Sematkan memo', 'Pin memo')}>
          <MaterialCommunityIcons name={memo.pinned ? 'bookmark' : 'bookmark-outline'} size={20} color={memo.pinned ? colors.primary : colors.muted} />
        </Pressable> : memo.pinned ? <MaterialCommunityIcons name="bookmark" size={20} color={colors.primary} /> : null}
        {onFavorite ? <Pressable onPress={(event) => { event.stopPropagation(); onFavorite(); }} hitSlop={8} accessibilityRole="button" accessibilityLabel={memo.favorite ? l('Hapus dari favorit', 'Remove from favorites') : l('Tambah ke favorit', 'Add to favorites')}>
          <MaterialCommunityIcons name={memo.favorite ? 'heart' : 'heart-outline'} size={20} color={memo.favorite ? colors.danger : colors.muted} />
        </Pressable> : memo.favorite ? <MaterialCommunityIcons name="heart" size={19} color={colors.danger} /> : null}
      </View>
    </View>

    <View style={styles.metaRow}>
      <View style={[styles.folder, { backgroundColor: accent }]}>
        <Text numberOfLines={1} style={[styles.folderText, { color: colors.text }]}>{memo.folder}</Text>
      </View>
      {tags.map((tag) => <View key={tag} style={[styles.tag, { borderColor: colors.border }]}>
        <Text numberOfLines={1} style={[styles.tagText, { color: colors.muted }]}>#{tag}</Text>
      </View>)}
    </View>

    {checklistTotal > 0 && <View style={[styles.checklist, { backgroundColor: colors.surfaceSoft }]}>
      <MaterialCommunityIcons name={completed === checklistTotal ? 'check-circle' : 'checkbox-marked-outline'} size={14} color={completed === checklistTotal ? colors.success : colors.primary} />
      <Text style={[styles.checklistText, { color: colors.text }]}>{completed}/{checklistTotal} {l('checklist', 'checklist')}</Text>
      <View style={[styles.progress, { backgroundColor: colors.border }]}>
        <View style={[styles.progressFill, { backgroundColor: colors.success, width: `${(completed / checklistTotal) * 100}%` }]} />
      </View>
    </View>}

    {!compact && <Text numberOfLines={3} style={[styles.excerpt, { color: colors.muted }]}>{memo.excerpt}</Text>}
    <View style={styles.footer}>
      {reminderLabel ? <View style={styles.reminder}><Feather name="clock" size={11} color={colors.primary} /><Text style={[styles.reminderText, { color: colors.muted }]} numberOfLines={1}>{reminderLabel}</Text></View> : <View />}
      <Text style={[styles.date, { color: colors.muted }]}>{memo.createdAt}</Text>
    </View>
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { borderWidth: 1.3, borderRadius: 30, padding: 19, marginBottom: 13 },
  cardCompact: { paddingVertical: 15 },
  pressed: { transform: [{ scale: 0.99 }], opacity: 0.87 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  bookIcon: { width: 29, height: 29, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 14, lineHeight: 19, fontWeight: '800' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 24 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 11 },
  folder: { maxWidth: 112, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  folderText: { fontSize: 9, fontWeight: '800' },
  tag: { maxWidth: 92, borderWidth: 1, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 3 },
  tagText: { fontSize: 9, fontWeight: '700' },
  checklist: { marginTop: 11, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 7, flexDirection: 'row', alignItems: 'center', gap: 6 },
  checklistText: { fontSize: 10, fontWeight: '700' },
  progress: { flex: 1, height: 5, borderRadius: 4, overflow: 'hidden', marginLeft: 2 },
  progressFill: { height: '100%', borderRadius: 4 },
  excerpt: { fontSize: 11, lineHeight: 16, marginTop: 11 },
  footer: { minHeight: 14, marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  reminder: { maxWidth: '65%', flexDirection: 'row', alignItems: 'center', gap: 4 },
  reminderText: { flexShrink: 1, fontSize: 9, fontWeight: '600' },
  date: { fontSize: 9, fontWeight: '600', marginLeft: 'auto' },
});
