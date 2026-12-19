import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { createElement } from 'react';
import { Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, type TextStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useMemoa } from '../context/MemoaContext';
import type { ThemeColors } from '../theme/tokens';
import type {
  MemoAudioBlock,
  MemoBlock,
  MemoDividerBlock,
  MemoDrawingBlock,
  MemoImageBlock,
  MemoListBlock,
  MemoQuoteBlock,
  MemoTableBlock,
  MemoTaskBlock,
  MemoTextBlock,
  MemoVideoBlock,
} from '../types';
import { DRAWING_VIEWBOX_HEIGHT, DRAWING_VIEWBOX_WIDTH, drawingPathFromPoints, resolveFontFamily } from '../utils/memoBlocks';
import { AnimatedProgressBar, FadeSlideIn } from './Motion';

export type MemoBlockViewerProps = {
  blocks: MemoBlock[];
  colors: ThemeColors;
  language: 'id' | 'en';
  onToggleTaskItem?: (blockId: string, itemId: string) => void;
  onAudioPlay?: (blockId: string, uri: string) => void;
};

export function MemoBlockViewer({ blocks, colors, language, onToggleTaskItem, onAudioPlay }: MemoBlockViewerProps) {
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  const { mediaUri } = useMemoa();

  if (!blocks.length) return null;

  return (
    <View style={styles.wordPaper}>
      {blocks.map((block, index) => {
        const hasSideText = Boolean(block.wrap && block.wrap !== 'none' && block.type !== 'text' && block.type !== 'divider');
        const widthPct = Math.max(34, Math.min(100, block.width || 100));
        return (
          <FadeSlideIn key={block.id} delay={Math.min(index * 45, 280)} distance={8}>
            {hasSideText ? (
              <View style={[styles.sideRow, block.wrap === 'right' && styles.sideRowReverse]}>
                <View style={{ width: `${Math.min(68, widthPct)}%` }}>
                  {renderBlock(block, colors, l, mediaUri, onToggleTaskItem, onAudioPlay)}
                </View>
                <View style={styles.sideCopyCol}>
                  <Text style={[styles.sideCopyText, { color: colors.text }]}>{block.sideText || ''}</Text>
                </View>
              </View>
            ) : (
              <View style={{ width: `${widthPct}%`, alignSelf: widthPct < 98 ? 'center' : 'stretch' }}>
                {renderBlock(block, colors, l, mediaUri, onToggleTaskItem, onAudioPlay)}
              </View>
            )}
          </FadeSlideIn>
        );
      })}
    </View>
  );
}

function renderBlock(
  block: MemoBlock,
  colors: ThemeColors,
  l: (id: string, en: string) => string,
  mediaUri: <T extends string | null | undefined>(uri: T) => T,
  onToggleTaskItem?: (blockId: string, itemId: string) => void,
  onAudioPlay?: (blockId: string, uri: string) => void,
) {
  switch (block.type) {
    case 'text':
      return <TextBlock block={block} colors={colors} />;
    case 'list':
      return <ListBlock block={block} colors={colors} />;
    case 'table':
      return <TableBlock block={block} colors={colors} />;
    case 'image':
      return <ImageBlock block={block} colors={colors} l={l} mediaUri={mediaUri} />;
    case 'video':
      return <VideoBlock block={block} colors={colors} l={l} mediaUri={mediaUri} />;
    case 'audio':
      return <AudioBlock block={block} colors={colors} l={l} mediaUri={mediaUri} onPlay={onAudioPlay} />;
    case 'drawing':
      return <DrawingBlock block={block} colors={colors} l={l} />;
    case 'task':
      return <TaskBlock block={block} colors={colors} l={l} onToggle={onToggleTaskItem} />;
    case 'quote':
      return <QuoteBlock block={block} colors={colors} />;
    case 'divider':
      return <DividerBlock block={block} colors={colors} />;
    default:
      return null;
  }
}

function TextBlock({ block, colors }: { block: MemoTextBlock; colors: ThemeColors }) {
  const s = block.style;
  const decoration =
    s?.underline && s?.strikethrough
      ? 'underline line-through'
      : s?.underline
        ? 'underline'
        : s?.strikethrough
          ? 'line-through'
          : 'none';
  return (
    <View style={[styles.textCard, { backgroundColor: s?.highlight || colors.surface, borderColor: colors.border }]}>
      <Text
        style={[
          styles.bodyText,
          {
            color: s?.color || colors.text,
            textAlign: s?.align ?? 'left',
            fontWeight: s?.bold ? '800' : '500',
            fontStyle: s?.italic ? 'italic' : 'normal',
            textDecorationLine: decoration,
            fontSize: s?.fontSize ?? 15,
            lineHeight: Math.round((s?.fontSize ?? 15) * 1.55),
            fontFamily: resolveFontFamily(s?.fontFamily),
          } as TextStyle,
        ]}
      >
        {block.text || '—'}
      </Text>
    </View>
  );
}

function ListBlock({ block, colors }: { block: MemoListBlock; colors: ThemeColors }) {
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {block.items.map((item, idx) => (
        <View key={item.id} style={styles.listRow}>
          <Text style={[styles.listMarker, { color: colors.primary }]}>
            {block.listStyle === 'numbered' ? `${idx + 1}.` : '•'}
          </Text>
          <Text style={[styles.listText, { color: colors.text }]}>{item.text || '—'}</Text>
        </View>
      ))}
    </View>
  );
}

function TableBlock({ block, colors }: { block: MemoTableBlock; colors: ThemeColors }) {
  return (
    <View style={[styles.tableCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View>
          {block.rows.map((row, rIdx) => {
            const isHeader = block.hasHeader && rIdx === 0;
            return (
              <View
                key={rIdx}
                style={[
                  styles.tableRow,
                  {
                    backgroundColor: isHeader ? colors.tag : rIdx % 2 === 1 ? colors.surface : colors.input,
                    borderBottomColor: colors.border,
                    borderBottomWidth: rIdx < block.rows.length - 1 ? 1 : 0,
                  },
                ]}
              >
                {row.map((cell, cIdx) => (
                  <Text
                    key={cIdx}
                    style={[
                      styles.tableCell,
                      {
                        color: colors.text,
                        fontWeight: isHeader ? '800' : '500',
                        borderRightColor: colors.border,
                        borderRightWidth: cIdx < row.length - 1 ? 1 : 0,
                      },
                    ]}
                  >
                    {cell || '—'}
                  </Text>
                ))}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

function ImageBlock({ block, colors, l, mediaUri }: { block: MemoImageBlock; colors: ThemeColors; l: (id: string, en: string) => string; mediaUri: <T extends string | null | undefined>(uri: T) => T }) {
  return (
    <View style={[styles.mediaCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.mediaPreview, { height: Math.max(170, Math.min(360, block.height || 220)), backgroundColor: colors.tag }]}>
        {block.uri ? (
          <Image source={{ uri: mediaUri(block.uri) || block.uri }} resizeMode="cover" style={styles.mediaImage} accessibilityLabel={block.caption || l('Foto dalam catatan', 'Photo in note')} />
        ) : (
          <>
            <Feather name="image" size={30} color={colors.primary} />
            <Text style={[styles.mediaLabel, { color: colors.primary }]}>{l('Ruang gambar', 'Image space')}</Text>
          </>
        )}
      </View>
      {block.caption ? <Text style={[styles.caption, { color: colors.text }]}>{block.caption}</Text> : null}
    </View>
  );
}

function VideoBlock({ block, colors, l, mediaUri }: { block: MemoVideoBlock; colors: ThemeColors; l: (id: string, en: string) => string; mediaUri: <T extends string | null | undefined>(uri: T) => T }) {
  const displayUri = mediaUri(block.uri) || block.uri;
  return (
    <View style={[styles.mediaCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {block.uri ? (
        Platform.OS === 'web' ? (
          <View style={[styles.mediaPreview, { height: 220, backgroundColor: '#0E1712' }]}>
            {createElement('video', { src: displayUri || block.uri, controls: true, playsInline: true, style: { width: '100%', height: '100%', objectFit: 'contain' } })}
          </View>
        ) : (
          <Pressable
            onPress={() => displayUri && Linking.openURL(displayUri).catch(() => undefined)}
            style={[styles.mediaPreview, { height: 190, backgroundColor: colors.primaryStrong }]}
          >
            <View style={[styles.videoPlayBtn, { backgroundColor: colors.surface }]}>
              <Feather name="play" size={22} color={colors.primaryStrong} />
            </View>
            <Text style={[styles.mediaLabel, { color: colors.onPrimary }]}>{l('Ketuk untuk memutar video', 'Tap to play video')}</Text>
          </Pressable>
        )
      ) : (
        <View style={[styles.mediaPreview, { height: 150, backgroundColor: colors.tag }]}>
          <Feather name="video" size={30} color={colors.primary} />
          <Text style={[styles.mediaLabel, { color: colors.primary }]}>{l('Ruang video', 'Video space')}</Text>
        </View>
      )}
      {block.caption ? <Text style={[styles.caption, { color: colors.text }]}>{block.caption}</Text> : null}
    </View>
  );
}

function AudioBlock({ block, colors, l, mediaUri, onPlay }: { block: MemoAudioBlock; colors: ThemeColors; l: (id: string, en: string) => string; mediaUri: <T extends string | null | undefined>(uri: T) => T; onPlay?: (blockId: string, uri: string) => void }) {
  const duration =
    typeof block.durationMillis === 'number' && block.durationMillis > 0
      ? `${Math.floor(block.durationMillis / 60000)}:${String(Math.floor((block.durationMillis % 60000) / 1000)).padStart(2, '0')}`
      : l('Catatan suara', 'Voice note');
  const canPlay = Boolean(block.uri && onPlay);
  return (
    <Pressable
      disabled={!canPlay}
      onPress={() => {
        const uri = mediaUri(block.uri) || block.uri;
        if (uri) onPlay?.(block.id, uri);
      }}
      accessibilityRole={canPlay ? 'button' : undefined}
      style={({ pressed }) => [styles.audioCard, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && canPlay && styles.pressed]}
    >
      <View style={[styles.audioIcon, { backgroundColor: colors.tag }]}>
        <Feather name={block.uri ? 'play' : 'mic'} size={18} color={colors.primary} />
      </View>
      <View style={styles.audioCopy}>
        <Text style={[styles.audioTitle, { color: colors.text }]} numberOfLines={1}>{block.label || l('Catatan suara', 'Voice note')}</Text>
        <Text style={[styles.audioMeta, { color: colors.muted }]}>{duration}</Text>
        <View style={styles.waveRow}>
          {[0.35, 0.62, 0.86, 0.47, 0.72, 0.4, 0.91, 0.58, 0.74, 0.45, 0.67].map((height, index) => (
            <View key={index} style={[styles.wave, { height: 4 + height * 16, backgroundColor: colors.primary }]} />
          ))}
        </View>
      </View>
      <Feather name={block.uri ? 'volume-2' : 'mic'} size={17} color={colors.muted} />
    </Pressable>
  );
}

function DrawingBlock({ block, colors, l }: { block: MemoDrawingBlock; colors: ThemeColors; l: (id: string, en: string) => string }) {
  const strokes = Array.isArray(block.strokes) ? block.strokes : [];
  return (
    <View style={[styles.drawingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.drawingHeader}>
        <View style={[styles.drawingBadge, { backgroundColor: colors.tag }]}><Feather name="edit-3" size={14} color={colors.primary} /></View>
        <Text style={[styles.drawingTitle, { color: colors.text }]}>{l('Coretan', 'Doodle')}</Text>
      </View>
      <View style={[styles.paper, { borderColor: colors.border, backgroundColor: colors.input }]}>
        {strokes.length ? (
          <Svg width="100%" height="164" viewBox={`0 0 ${DRAWING_VIEWBOX_WIDTH} ${DRAWING_VIEWBOX_HEIGHT}`} preserveAspectRatio="none">
            {strokes.map((stroke, index) => (
              <Path
                key={stroke.id || index}
                d={drawingPathFromPoints(stroke.points ?? [])}
                fill="none"
                stroke={stroke.color || block.color || colors.primary}
                strokeWidth={stroke.width || 3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </Svg>
        ) : (
          <View style={styles.emptyDrawing}>
            <Feather name="edit-3" size={24} color={colors.primary} />
            <Text style={[styles.emptyDrawingText, { color: colors.muted }]}>{l('Belum ada coretan', 'No doodle yet')}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function TaskBlock({ block, colors, l, onToggle }: { block: MemoTaskBlock; colors: ThemeColors; l: (id: string, en: string) => string; onToggle?: (blockId: string, itemId: string) => void }) {
  const items = block.items ?? [];
  const completed = items.filter((item) => item.completed).length;
  const pct = items.length ? (completed / items.length) * 100 : 0;
  return (
    <View style={[styles.taskCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.taskHeader}>
        <View>
          <Text style={[styles.taskTitle, { color: colors.text }]}>{block.title || l('Daftar tugas', 'Task list')}</Text>
          <Text style={[styles.taskProgress, { color: colors.muted }]}>{completed}/{items.length} {l('selesai', 'complete')}</Text>
        </View>
        <View style={[styles.taskCount, { backgroundColor: colors.tag }]}>
          <MaterialCommunityIcons name="format-list-checks" size={18} color={colors.primary} />
        </View>
      </View>
      <AnimatedProgressBar progress={pct} trackColor={colors.surfaceSoft} fillColor={colors.success} height={6} style={{ marginTop: 14, marginBottom: 7 }} />
      {items.map((item) => (
        <Pressable key={item.id} onPress={() => onToggle?.(block.id, item.id)} disabled={!onToggle} style={styles.taskRow} accessibilityRole={onToggle ? 'checkbox' : undefined} accessibilityState={{ checked: item.completed }}>
          <View style={[styles.taskCheck, { backgroundColor: item.completed ? colors.primary : colors.input, borderColor: item.completed ? colors.primary : colors.border }]}>
            {item.completed && <Feather name="check" size={13} color={colors.onPrimary} />}
          </View>
          <Text style={[styles.taskText, { color: colors.text, textDecorationLine: item.completed ? 'line-through' : 'none', opacity: item.completed ? 0.58 : 1 }]}>{item.text}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function QuoteBlock({ block, colors }: { block: MemoQuoteBlock; colors: ThemeColors }) {
  return (
    <View style={[styles.quoteCard, { backgroundColor: colors.tag, borderLeftColor: block.accentColor || colors.primary }]}>
      <Text style={[styles.quoteText, { color: colors.text, fontFamily: resolveFontFamily('serif') }]}>{block.text || '—'}</Text>
    </View>
  );
}

function DividerBlock({ block, colors }: { block: MemoDividerBlock; colors: ThemeColors }) {
  return <View style={{ marginVertical: 6, borderTopWidth: 1.5, borderColor: colors.border, borderStyle: block.lineStyle === 'dashed' ? 'dashed' : 'solid' }} />;
}

const styles = StyleSheet.create({
  wordPaper: { gap: 12, marginTop: 18 },
  sideRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  sideRowReverse: { flexDirection: 'row-reverse' },
  sideCopyCol: { flex: 1, minWidth: 80, paddingTop: 2 },
  sideCopyText: { fontSize: 14, lineHeight: 23, fontWeight: '500' },
  pressed: { opacity: 0.86, transform: [{ scale: 0.99 }] },
  card: { borderWidth: 1.2, borderRadius: 18, padding: 14, gap: 8 },
  textCard: { paddingHorizontal: 2, paddingVertical: 4 },
  bodyText: { lineHeight: 25 },
  listRow: { flexDirection: 'row', gap: 9, alignItems: 'flex-start' },
  listMarker: { fontSize: 14, fontWeight: '800', minWidth: 18 },
  listText: { flex: 1, fontSize: 14, lineHeight: 21 },
  tableCard: { borderWidth: 1.2, borderRadius: 20, overflow: 'hidden' },
  tableRow: { flexDirection: 'row' },
  tableCell: { width: 118, paddingHorizontal: 12, paddingVertical: 10, fontSize: 12 },
  mediaCard: { borderWidth: 1.2, borderRadius: 23, overflow: 'hidden' },
  mediaPreview: { padding: 20, alignItems: 'center', justifyContent: 'center', gap: 9, overflow: 'hidden' },
  mediaImage: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, width: '100%', height: '100%' },
  mediaLabel: { fontSize: 11, fontWeight: '800' },
  videoPlayBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  caption: { paddingHorizontal: 16, paddingVertical: 12, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  audioCard: { minHeight: 98, borderWidth: 1.2, borderRadius: 23, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  audioIcon: { height: 42, width: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  audioCopy: { flex: 1, minWidth: 0 },
  audioTitle: { fontSize: 13, fontWeight: '800' },
  audioMeta: { fontSize: 10, fontWeight: '600', marginTop: 2 },
  waveRow: { height: 22, marginTop: 7, flexDirection: 'row', alignItems: 'center', gap: 3 },
  wave: { width: 3, borderRadius: 3, opacity: 0.8 },
  drawingCard: { borderWidth: 1.2, borderRadius: 23, padding: 15 },
  drawingHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  drawingBadge: { height: 29, width: 29, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  drawingTitle: { fontSize: 13, fontWeight: '800' },
  paper: { height: 166, borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  emptyDrawing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyDrawingText: { fontSize: 11, fontWeight: '700' },
  taskCard: { borderWidth: 1.2, borderRadius: 23, padding: 16 },
  taskHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  taskTitle: { fontSize: 15, fontWeight: '800' },
  taskProgress: { fontSize: 10, fontWeight: '600', marginTop: 3 },
  taskCount: { height: 37, width: 37, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9 },
  taskCheck: { height: 21, width: 21, borderRadius: 7, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  taskText: { fontSize: 13, lineHeight: 18, flex: 1 },
  quoteCard: { borderLeftWidth: 4, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14 },
  quoteText: { fontSize: 15, fontStyle: 'italic', lineHeight: 24 },
});
