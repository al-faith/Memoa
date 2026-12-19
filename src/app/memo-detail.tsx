import { Feather } from '@expo/vector-icons';
import { useAudioPlayer } from 'expo-audio';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MemoBlockViewer } from '../components/MemoBlockViewer';
import { FadeSlideIn, ScalePressable } from '../components/Motion';
import { useMemoa } from '../context/MemoaContext';
import { memoColorTone } from '../theme/tokens';
import { showAlert } from '../utils/alert';
import { memoPlainTextExport, memoWordCount } from '../utils/memoBlocks';

export default function MemoDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    memos,
    colors,
    isDark,
    language,
    deleteMemo,
    toggleMemoPin,
    toggleMemoFavorite,
    toggleMemoArchive,
    toggleChecklistItem,
    duplicateMemo,
    t,
  } = useMemoa();
  const memo = memos.find((item) => item.id === id);
  const player = useAudioPlayer(null);
  const [playingBlockId, setPlayingBlockId] = useState<string | null>(null);
  if (!memo) return <Missing />;

  const l = (idText: string, enText: string) => (language === 'en' ? enText : idText);
  const tone = memoColorTone(memo.color, isDark);
  const updated = new Date(memo.updatedAt).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'short' });
  const words = memoWordCount(memo.blocks);
  const reminderLabel = memo.reminder === 'tomorrow' ? l('Besok', 'Tomorrow') : memo.reminder === 'week' ? l('Minggu ini', 'This week') : memo.reminder;

  const remove = () =>
    showAlert(t('deleteMemo'), t('deleteMemoBody'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          deleteMemo(memo.id);
          router.back();
        },
      },
    ]);

  const archive = () => {
    toggleMemoArchive(memo.id);
    if (!memo.archived) router.back();
  };

  const shareNote = async () => {
    try {
      await Share.share({
        title: memo.title,
        message: memoPlainTextExport(memo.title, memo.blocks),
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const playAudio = (blockId: string, uri: string) => {
    try {
      if (playingBlockId === blockId && player.playing) {
        player.pause();
        return;
      }
      player.replace(uri);
      player.play();
      setPlayingBlockId(blockId);
    } catch {
      showAlert(l('Audio belum bisa diputar', 'Could not play audio'), l('File audio tidak ditemukan.', 'Audio file unavailable.'));
    }
  };

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: tone.bg }]} edges={['top', 'bottom']}>
      <View style={styles.topbar}>
        <ScalePressable onPress={() => router.back()} style={[styles.iconButton, { backgroundColor: colors.surfaceSoft }]} accessibilityRole="button" accessibilityLabel={t('back')}>
          <Feather name="arrow-left" size={19} color={colors.text} />
        </ScalePressable>
        <View style={styles.actions}>
          <ScalePressable onPress={() => void shareNote()} style={[styles.iconButton, { backgroundColor: colors.surfaceSoft }]} accessibilityRole="button" accessibilityLabel={l('Bagikan memo', 'Share memo')}>
            <Feather name="share-2" size={17} color={colors.text} />
          </ScalePressable>
          <ScalePressable onPress={() => router.push({ pathname: '/memo-form', params: { id: memo.id } })} style={[styles.iconButton, { backgroundColor: colors.surfaceSoft }]} accessibilityRole="button" accessibilityLabel={l('Edit memo', 'Edit memo')}>
            <Feather name="edit-3" size={17} color={colors.text} />
          </ScalePressable>
          <ScalePressable onPress={remove} style={[styles.iconButton, { backgroundColor: colors.surfaceSoft }]} accessibilityRole="button" accessibilityLabel={t('deleteMemo')}>
            <Feather name="trash-2" size={17} color={colors.danger} />
          </ScalePressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <FadeSlideIn distance={8}>
          <View style={styles.badgeRow}>
            <View style={[styles.kind, { backgroundColor: tone.tint }]}>
              <Feather name="folder" size={14} color={tone.swatch} />
              <Text style={[styles.kindText, { color: colors.text }]}>{memo.folder}</Text>
            </View>
            <View style={[styles.archived, { backgroundColor: colors.surfaceSoft }]}>
              <Text style={[styles.archivedText, { color: colors.muted }]}>
                {words} {l('kata', 'words')} · {memo.blocks.length} {l('blok', 'blocks')}
              </Text>
            </View>
            {memo.archived && (
              <View style={[styles.archived, { backgroundColor: colors.surfaceSoft }]}>
                <Feather name="archive" size={12} color={colors.muted} />
                <Text style={[styles.archivedText, { color: colors.muted }]}>{l('Diarsipkan', 'Archived')}</Text>
              </View>
            )}
          </View>

          {memo.tags.length > 0 && (
            <View style={styles.tagRow}>
              {memo.tags.map((tag) => (
                <View key={tag} style={[styles.tag, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                  <Text style={[styles.tagText, { color: colors.muted }]}>#{tag}</Text>
                </View>
              ))}
            </View>
          )}

          <Text style={[styles.title, { color: colors.text }]}>{memo.title}</Text>
          <View style={styles.meta}>
            <Text style={[styles.date, { color: colors.muted }]}>{memo.createdAt}</Text>
            <View style={[styles.dot, { backgroundColor: colors.border }]} />
            <Text style={[styles.date, { color: colors.muted }]}>{l('Diperbarui', 'Updated')} {updated}</Text>
          </View>

          <View style={styles.actionRow}>
            <Action icon="bookmark" label={memo.pinned ? l('Lepas pin', 'Unpin') : l('Sematkan', 'Pin')} active={memo.pinned} onPress={() => toggleMemoPin(memo.id)} colors={colors} />
            <Action icon="heart" label={l('Favorit', 'Favorite')} active={memo.favorite} favorite onPress={() => toggleMemoFavorite(memo.id)} colors={colors} />
            <Action icon={memo.archived ? 'inbox' : 'archive'} label={memo.archived ? l('Pulihkan', 'Restore') : l('Arsip', 'Archive')} active={memo.archived} onPress={archive} colors={colors} />
            <Action icon="copy" label={l('Duplikat', 'Copy')} onPress={() => duplicateMemo(memo.id)} colors={colors} />
          </View>

          {reminderLabel && (
            <View style={[styles.reminder, { backgroundColor: colors.tag }]}>
              <Feather name="bell" size={15} color={colors.primary} />
              <View>
                <Text style={[styles.reminderLabel, { color: colors.text }]}>{l('Pengingat', 'Reminder')}</Text>
                <Text style={[styles.reminderText, { color: colors.muted }]}>{reminderLabel}</Text>
              </View>
            </View>
          )}
        </FadeSlideIn>

        <MemoBlockViewer
          blocks={memo.blocks}
          colors={colors}
          language={language}
          onToggleTaskItem={(_blockId, itemId) => toggleChecklistItem(memo.id, itemId)}
          onAudioPlay={(blockId, uri) => playAudio(blockId, uri)}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function Action({
  icon,
  label,
  active = false,
  favorite = false,
  onPress,
  colors,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  active?: boolean;
  favorite?: boolean;
  onPress: () => void;
  colors: ReturnType<typeof useMemoa>['colors'];
}) {
  const tone = favorite && active ? colors.danger : active ? colors.primary : colors.text;
  return (
    <ScalePressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      containerStyle={styles.actionWrap}
      style={[
        styles.action,
        {
          backgroundColor: active ? colors.tag : colors.surface,
        },
      ]}
    >
      <Feather name={icon} size={16} color={tone} />
      <Text numberOfLines={1} style={[styles.actionText, { color: tone }]}>{label}</Text>
    </ScalePressable>
  );
}

function Missing() {
  const { colors, t } = useMemoa();
  return (
    <SafeAreaView style={[styles.missing, { backgroundColor: colors.background }]}>
      <Text style={[styles.missingTitle, { color: colors.text }]}>{t('memoMissing')}</Text>
      <Pressable onPress={() => router.back()} accessibilityRole="button">
        <Text style={[styles.backText, { color: colors.primary }]}>{t('back')}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  topbar: { height: 70, paddingHorizontal: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actions: { flexDirection: 'row', gap: 8 },
  iconButton: { width: 38, height: 38, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 26, paddingTop: 14, paddingBottom: 48 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  kindText: { fontSize: 12, fontWeight: '800' },
  archived: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12 },
  archivedText: { fontSize: 10, fontWeight: '700' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  tag: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  tagText: { fontSize: 10, fontWeight: '700' },
  title: { fontSize: 28, lineHeight: 36, fontWeight: '800', marginTop: 18 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 9 },
  date: { fontSize: 11, fontWeight: '600' },
  dot: { height: 3, width: 3, borderRadius: 2 },
  actionRow: { flexDirection: 'row', gap: 7, marginTop: 22 },
  actionWrap: { flex: 1 },
  action: { height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 3 },
  actionText: { fontSize: 9, fontWeight: '800' },
  reminder: { marginTop: 18, borderRadius: 16, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  reminderLabel: { fontSize: 12, fontWeight: '800' },
  reminderText: { fontSize: 10, marginTop: 2 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 15 },
  missingTitle: { fontWeight: '800', fontSize: 20 },
  backText: { fontWeight: '800' },
});
