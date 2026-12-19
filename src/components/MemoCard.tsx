import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMemoa } from '../context/MemoaContext';
import { cardElevation, memoColorTone } from '../theme/tokens';
import { Memo } from '../types';
import { ScalePressable } from './Motion';

type MemoCardProps = {
  memo: Memo;
  compact?: boolean;
  onPress?: () => void;
  onPin?: () => void;
  onFavorite?: () => void;
};

export const MemoCard = memo(function MemoCard({ memo, compact = false, onPress, onPin, onFavorite }: MemoCardProps) {
  const { colors, isDark, language } = useMemoa();
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  const tone = memoColorTone(memo.color, isDark);
  const hasMedia = memo.blocks.some((b) => b.type === 'image' || b.type === 'video' || b.type === 'audio' || b.type === 'table');

  return (
    <ScalePressable
      onPress={onPress}
      disabled={!onPress}
      scaleTo={0.985}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${memo.title}, ${memo.folder}${memo.pinned ? `, ${l('disematkan', 'pinned')}` : ''}${memo.favorite ? `, ${l('favorit', 'favorite')}` : ''}${memo.archived ? `, ${l('arsip', 'archived')}` : ''}`}
      style={[
        styles.card,
        compact && styles.cardCompact,
        cardElevation(isDark, colors.shadow),
        {
          backgroundColor: tone.bg,
          opacity: memo.archived ? 0.68 : 1,
        },
      ]}
    >
      <View style={styles.titleRow}>
        <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
          {memo.title}
        </Text>
        <View style={styles.actions}>
          {onPin && (
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                onPin();
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={memo.pinned ? l('Lepas pin', 'Unpin') : l('Sematkan', 'Pin')}
            >
              <MaterialCommunityIcons
                name={memo.pinned ? 'bookmark' : 'bookmark-outline'}
                size={18}
                color={memo.pinned ? colors.primary : colors.muted}
              />
            </Pressable>
          )}
          {onFavorite && (
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                onFavorite();
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={memo.favorite ? l('Hapus favorit', 'Unfavorite') : l('Favorit', 'Favorite')}
            >
              <MaterialCommunityIcons
                name={memo.favorite ? 'heart' : 'heart-outline'}
                size={18}
                color={memo.favorite ? colors.danger : colors.muted}
              />
            </Pressable>
          )}
        </View>
      </View>

      {!compact && !!memo.excerpt && (
        <Text numberOfLines={2} style={[styles.excerpt, { color: colors.muted }]}>
          {memo.excerpt}
        </Text>
      )}

      <View style={styles.footer}>
        <View style={styles.folderWrap}>
          <View style={[styles.dot, { backgroundColor: tone.swatch }]} />
          <Text numberOfLines={1} style={[styles.folderText, { color: colors.muted }]}>{memo.folder}</Text>
          {hasMedia && <Feather name="paperclip" size={11} color={colors.muted} style={{ marginLeft: 4 }} />}
        </View>
        <Text style={[styles.date, { color: colors.muted }]}>{memo.createdAt}</Text>
      </View>
    </ScalePressable>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 15,
    marginBottom: 11,
  },
  cardCompact: { paddingVertical: 13 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { flex: 1, fontSize: 15, lineHeight: 21, fontWeight: '800' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  excerpt: { fontSize: 12.5, lineHeight: 19, marginTop: 6 },
  footer: { marginTop: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  folderWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  folderText: { fontSize: 11, fontWeight: '600' },
  date: { fontSize: 10.5, fontWeight: '600' },
});
