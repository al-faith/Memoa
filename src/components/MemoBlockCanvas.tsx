import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { createElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  LayoutChangeEvent,
  Linking,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useMemoa } from '../context/MemoaContext';
import { ThemeColors } from '../theme/tokens';
import {
  MemoAudioBlock,
  MemoBlock,
  MemoChecklistItem,
  MemoDividerBlock,
  MemoDrawingBlock,
  MemoDrawingStroke,
  MemoImageBlock,
  MemoListBlock,
  MemoQuoteBlock,
  MemoTableBlock,
  MemoTaskBlock,
  MemoTextBlock,
  MemoVideoBlock,
} from '../types';
import {
  DRAWING_VIEWBOX_HEIGHT,
  DRAWING_VIEWBOX_WIDTH,
  MAX_DRAWING_POINTS,
  MAX_DRAWING_STROKES,
  drawingPathFromPoints,
  drawingPointFromTouch,
  makeMemoBlockId,
  resolveFontFamily,
} from '../utils/memoBlocks';

type Language = 'id' | 'en';
type MediaSource = 'gallery' | 'camera';

type MemoBlockCanvasProps = {
  blocks: MemoBlock[];
  onBlocksChange: (blocks: MemoBlock[]) => void;
  colors: ThemeColors;
  language: Language;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onDragChange?: (dragging: boolean) => void;
  onRequestImage?: (blockId: string, source: MediaSource) => void;
  onRequestVideo?: (blockId: string, source: MediaSource) => void;
  onRequestRecording?: (blockId: string) => void;
  onAudioPress?: (blockId: string) => void;
  recordingBlockId?: string | null;
  onDeleteBlock?: (blockId: string) => void;
  readOnly?: boolean;
  minHeight?: number;
};

const MIN_BLOCK_WIDTH = 132;
const MIN_BLOCK_HEIGHT = 74;
const clamp = (value: number, minimum: number, maximum: number) => Math.max(minimum, Math.min(maximum, value));

export function MemoBlockCanvas({
  blocks,
  onBlocksChange,
  colors,
  language,
  selectedId = null,
  onSelect,
  onDragChange,
  onRequestImage,
  onRequestVideo,
  onRequestRecording,
  onAudioPress,
  recordingBlockId = null,
  onDeleteBlock,
  readOnly = false,
  minHeight = 520,
}: MemoBlockCanvasProps) {
  const [canvasWidth, setCanvasWidth] = useState(0);
  const { mediaUri } = useMemoa();
  const copy = (id: string, en: string) => (language === 'en' ? en : id);
  const canvasHeight = useMemo(
    () => Math.max(minHeight, ...blocks.map((block) => block.y + block.height + 40)),
    [blocks, minHeight],
  );

  const updateBlock = useCallback(
    (id: string, next: MemoBlock) => {
      onBlocksChange(blocks.map((block) => (block.id === id ? next : block)));
    },
    [blocks, onBlocksChange],
  );

  const removeBlock = useCallback(
    (id: string) => {
      if (onDeleteBlock) {
        onDeleteBlock(id);
        return;
      }
      onBlocksChange(blocks.filter((block) => block.id !== id));
      onSelect?.(null);
    },
    [blocks, onBlocksChange, onDeleteBlock, onSelect],
  );

  const onLayout = (event: LayoutChangeEvent) => setCanvasWidth(event.nativeEvent.layout.width);

  return (
    <View
      style={[styles.canvas, { minHeight: canvasHeight, backgroundColor: colors.surfaceSoft, borderColor: colors.border }]}
      onLayout={onLayout}
      accessibilityLabel={copy('Kanvas catatan yang dapat diatur', 'Editable note canvas')}
    >
      <View pointerEvents="none" style={[styles.dotGrid, { opacity: 0.32 }]}>
        {Array.from({ length: 120 }, (_, index) => (
          <View key={index} style={[styles.dot, { backgroundColor: colors.border }]} />
        ))}
      </View>
      {canvasWidth > 0 &&
        blocks.map((block) => (
          <CanvasBlock
            key={block.id}
            block={block}
            canvasWidth={canvasWidth}
            canvasHeight={canvasHeight}
            colors={colors}
            language={language}
            mediaUri={mediaUri}
            selected={selectedId === block.id}
            readOnly={readOnly}
            recording={recordingBlockId === block.id}
            onSelect={() => onSelect?.(block.id)}
            onDragChange={onDragChange}
            onChange={(next) => updateBlock(block.id, next)}
            onRemove={() => removeBlock(block.id)}
            onRequestImage={onRequestImage}
            onRequestVideo={onRequestVideo}
            onRequestRecording={onRequestRecording}
            onAudioPress={onAudioPress}
          />
        ))}
      {!readOnly && blocks.length === 0 && (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.tag }]}>
            <Feather name="plus" size={19} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>{copy('Mulai dari satu blok', 'Start with one block')}</Text>
          <Text style={[styles.emptyHint, { color: colors.muted }]}>
            {copy('Tambahkan teks, foto, video, audio, tabel, list, atau coretan dari bilah bawah.', 'Add text, photos, video, audio, tables, lists, or doodles from the bottom toolbar.')}
          </Text>
        </View>
      )}
    </View>
  );
}

type CanvasBlockProps = {
  block: MemoBlock;
  canvasWidth: number;
  canvasHeight: number;
  colors: ThemeColors;
  language: Language;
  mediaUri: <T extends string | null | undefined>(uri: T) => T;
  selected: boolean;
  readOnly: boolean;
  recording: boolean;
  onSelect: () => void;
  onDragChange?: (dragging: boolean) => void;
  onChange: (block: MemoBlock) => void;
  onRemove: () => void;
  onRequestImage?: (blockId: string, source: MediaSource) => void;
  onRequestVideo?: (blockId: string, source: MediaSource) => void;
  onRequestRecording?: (blockId: string) => void;
  onAudioPress?: (blockId: string) => void;
};

function CanvasBlock({
  block,
  canvasWidth,
  canvasHeight,
  colors,
  language,
  mediaUri,
  selected,
  readOnly,
  recording,
  onSelect,
  onDragChange,
  onChange,
  onRemove,
  onRequestImage,
  onRequestVideo,
  onRequestRecording,
  onAudioPress,
}: CanvasBlockProps) {
  const dragStart = useRef({ x: block.x, y: block.y });
  const resizeStart = useRef({ width: block.width, height: block.height });
  const [dragResponder, setDragResponder] = useState<ReturnType<typeof PanResponder.create> | null>(null);
  const [resizeResponder, setResizeResponder] = useState<ReturnType<typeof PanResponder.create> | null>(null);
  const copy = (id: string, en: string) => (language === 'en' ? en : id);
  const widthPx = canvasWidth * (block.width / 100);
  const blockType = typeMeta(block.type, language);

  const commitMove = useCallback(
    (dx: number, dy: number) => {
      const maxX = Math.max(0, 100 - block.width);
      const nextX = clamp(dragStart.current.x + (dx / canvasWidth) * 100, 0, maxX);
      const nextY = clamp(dragStart.current.y + dy, 0, Math.max(0, canvasHeight - block.height));
      onChange({ ...block, x: nextX, y: nextY });
    },
    [block, canvasHeight, canvasWidth, onChange],
  );

  const commitResize = useCallback(
    (dx: number, dy: number) => {
      const minWidth = Math.min(100, (MIN_BLOCK_WIDTH / canvasWidth) * 100);
      const nextWidth = clamp(resizeStart.current.width + (dx / canvasWidth) * 100, minWidth, Math.max(minWidth, 100 - block.x));
      const nextHeight = clamp(resizeStart.current.height + dy, MIN_BLOCK_HEIGHT, Math.max(MIN_BLOCK_HEIGHT, canvasHeight - block.y));
      onChange({ ...block, width: nextWidth, height: nextHeight });
    },
    [block, canvasHeight, canvasWidth, onChange],
  );

  useEffect(() => {
    setDragResponder(
      PanResponder.create({
        onStartShouldSetPanResponder: () => !readOnly,
        onMoveShouldSetPanResponder: () => !readOnly,
        onPanResponderGrant: () => {
          dragStart.current = { x: block.x, y: block.y };
          onSelect();
          onDragChange?.(true);
        },
        onPanResponderMove: (_event, gesture) => commitMove(gesture.dx, gesture.dy),
        onPanResponderRelease: (_event, gesture) => {
          commitMove(gesture.dx, gesture.dy);
          onDragChange?.(false);
        },
        onPanResponderTerminate: () => onDragChange?.(false),
      }),
    );
  }, [block.x, block.y, commitMove, onDragChange, onSelect, readOnly]);

  useEffect(() => {
    setResizeResponder(
      PanResponder.create({
        onStartShouldSetPanResponder: () => !readOnly,
        onMoveShouldSetPanResponder: () => !readOnly,
        onPanResponderGrant: () => {
          resizeStart.current = { width: block.width, height: block.height };
          onSelect();
          onDragChange?.(true);
        },
        onPanResponderMove: (_event, gesture) => commitResize(gesture.dx, gesture.dy),
        onPanResponderRelease: (_event, gesture) => {
          commitResize(gesture.dx, gesture.dy);
          onDragChange?.(false);
        },
        onPanResponderTerminate: () => onDragChange?.(false),
      }),
    );
  }, [block.width, block.height, commitResize, onDragChange, onSelect, readOnly]);

  return (
    <View
      style={[
        styles.block,
        {
          left: `${block.x}%`,
          top: block.y,
          width: `${block.width}%`,
          height: block.height,
          backgroundColor: colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          shadowColor: colors.shadow,
        },
        selected && styles.blockSelected,
      ]}
    >
      {!readOnly && (
        <View style={[styles.blockHeader, { borderBottomColor: selected ? colors.tag : colors.surfaceSoft }]}>
          <View {...(dragResponder?.panHandlers ?? {})} style={styles.dragGrip}>
            <Feather name="move" size={14} color={colors.muted} />
            <Text numberOfLines={1} style={[styles.blockType, { color: colors.muted }]}>
              {blockType}
            </Text>
          </View>
          <Pressable onPress={onRemove} hitSlop={7} style={styles.removeButton} accessibilityLabel={copy('Hapus blok', 'Delete block')}>
            <Feather name="x" size={14} color={colors.muted} />
          </Pressable>
        </View>
      )}
      <View style={[styles.blockContent, !readOnly && styles.blockContentWithHeader]} onTouchStart={onSelect}>
        <CanvasBlockContent
          block={block}
          colors={colors}
          language={language}
          mediaUri={mediaUri}
          readOnly={readOnly}
          recording={recording}
          onChange={onChange}
          onRequestImage={onRequestImage}
          onRequestVideo={onRequestVideo}
          onRequestRecording={onRequestRecording}
          onAudioPress={onAudioPress}
        />
      </View>
      {!readOnly && (
        <View {...(resizeResponder?.panHandlers ?? {})} style={[styles.resizeHandle, { backgroundColor: colors.primary }]}>
          <Feather name="maximize-2" size={12} color={colors.onPrimary} />
        </View>
      )}
      {!readOnly && selected && (
        <Text pointerEvents="none" style={[styles.sizeLabel, { color: colors.muted }]}>
          {Math.round(widthPx)} × {Math.round(block.height)}
        </Text>
      )}
    </View>
  );
}

function CanvasBlockContent({
  block,
  colors,
  language,
  mediaUri,
  readOnly,
  recording,
  onChange,
  onRequestImage,
  onRequestVideo,
  onRequestRecording,
  onAudioPress,
}: Pick<
  CanvasBlockProps,
  'block' | 'colors' | 'language' | 'mediaUri' | 'readOnly' | 'recording' | 'onChange' | 'onRequestImage' | 'onRequestVideo' | 'onRequestRecording' | 'onAudioPress'
>) {
  if (block.type === 'text') return <TextBlockView block={block} colors={colors} language={language} readOnly={readOnly} onChange={onChange} />;
  if (block.type === 'list') return <ListBlockView block={block} colors={colors} language={language} readOnly={readOnly} onChange={onChange} />;
  if (block.type === 'table') return <TableBlockView block={block} colors={colors} language={language} readOnly={readOnly} onChange={onChange} />;
  if (block.type === 'image') return <ImageBlockView block={block} colors={colors} language={language} mediaUri={mediaUri} readOnly={readOnly} onRequestImage={onRequestImage} />;
  if (block.type === 'video') return <VideoBlockView block={block} colors={colors} language={language} mediaUri={mediaUri} readOnly={readOnly} onRequestVideo={onRequestVideo} />;
  if (block.type === 'audio') return <AudioBlockView block={block} colors={colors} language={language} recording={recording} onRequestRecording={onRequestRecording} onAudioPress={onAudioPress} />;
  if (block.type === 'drawing') return <DrawingBlockView block={block} colors={colors} language={language} readOnly={readOnly} onChange={onChange} />;
  if (block.type === 'quote') return <QuoteBlockView block={block} colors={colors} language={language} readOnly={readOnly} onChange={onChange} />;
  if (block.type === 'divider') return <DividerBlockView block={block} colors={colors} />;
  return <TaskBlockView block={block} colors={colors} language={language} readOnly={readOnly} onChange={onChange} />;
}

function TextBlockView({ block, colors, language, readOnly, onChange }: { block: MemoTextBlock; colors: ThemeColors; language: Language; readOnly: boolean; onChange: (b: MemoBlock) => void }) {
  const copy = (id: string, en: string) => (language === 'en' ? en : id);
  const decoration =
    block.style.underline && block.style.strikethrough
      ? 'underline line-through'
      : block.style.underline
        ? 'underline'
        : block.style.strikethrough
          ? 'line-through'
          : 'none';
  return (
    <TextInput
      value={block.text}
      editable={!readOnly}
      multiline
      textAlignVertical="top"
      onChangeText={(text) => onChange({ ...block, text })}
      placeholder={copy('Tulis sesuatu…', 'Write something…')}
      placeholderTextColor={colors.muted}
      style={[
        styles.textInput,
        {
          color: block.style.color || colors.text,
          backgroundColor: block.style.highlight || 'transparent',
          fontWeight: block.style.bold ? '800' : '500',
          fontStyle: block.style.italic ? 'italic' : 'normal',
          textDecorationLine: decoration,
          fontSize: block.style.fontSize || 15,
          fontFamily: resolveFontFamily(block.style.fontFamily),
          textAlign: block.style.align || 'left',
        },
      ]}
    />
  );
}

function ListBlockView({ block, colors, language, readOnly, onChange }: { block: MemoListBlock; colors: ThemeColors; language: Language; readOnly: boolean; onChange: (b: MemoBlock) => void }) {
  const copy = (id: string, en: string) => (language === 'en' ? en : id);
  return (
    <ScrollView nestedScrollEnabled contentContainerStyle={styles.innerPad}>
      {block.items.map((item, idx) => (
        <View key={item.id} style={styles.listRow}>
          <Text style={[styles.listBullet, { color: colors.primary }]}>{block.listStyle === 'numbered' ? `${idx + 1}.` : '•'}</Text>
          <TextInput
            editable={!readOnly}
            value={item.text}
            onChangeText={(text) => onChange({ ...block, items: block.items.map((i) => (i.id === item.id ? { ...i, text } : i)) })}
            placeholder={copy('Poin…', 'Item…')}
            placeholderTextColor={colors.muted}
            style={[styles.listText, { color: colors.text }]}
          />
        </View>
      ))}
    </ScrollView>
  );
}

function TableBlockView({ block, colors, readOnly, onChange }: { block: MemoTableBlock; colors: ThemeColors; language: Language; readOnly: boolean; onChange: (b: MemoBlock) => void }) {
  return (
    <ScrollView horizontal nestedScrollEnabled>
      <View style={styles.innerPad}>
        {block.rows.map((row, rIdx) => (
          <View key={rIdx} style={[styles.tableRow, { backgroundColor: block.hasHeader && rIdx === 0 ? colors.tag : 'transparent', borderColor: colors.border }]}>
            {row.map((cell, cIdx) => (
              <TextInput
                key={cIdx}
                editable={!readOnly}
                value={cell}
                onChangeText={(text) => {
                  const nextRows = block.rows.map((r, ri) => (ri === rIdx ? r.map((c, ci) => (ci === cIdx ? text : c)) : r));
                  onChange({ ...block, rows: nextRows });
                }}
                style={[styles.tableCell, { color: colors.text, borderColor: colors.border, fontWeight: block.hasHeader && rIdx === 0 ? '800' : '500' }]}
              />
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function ImageBlockView({ block, colors, language, mediaUri, readOnly, onRequestImage }: { block: MemoImageBlock; colors: ThemeColors; language: Language; mediaUri: <T extends string | null | undefined>(uri: T) => T; readOnly: boolean; onRequestImage?: (blockId: string, source: MediaSource) => void }) {
  const copy = (id: string, en: string) => (language === 'en' ? en : id);
  if (block.uri) {
    return (
      <View style={styles.imageWrap}>
        <Image source={{ uri: mediaUri(block.uri) || block.uri }} resizeMode="cover" style={styles.image} />
        {!!block.caption && <Text numberOfLines={1} style={[styles.imageCaption, { color: colors.text, backgroundColor: colors.surface }]}>{block.caption}</Text>}
      </View>
    );
  }
  return (
    <View style={[styles.mediaPlaceholder, { backgroundColor: colors.tag }]}>
      <Feather name="image" size={20} color={colors.primary} />
      <Text style={[styles.placeholderTitle, { color: colors.text }]}>{copy('Ruang gambar', 'Image space')}</Text>
      {!readOnly && (
        <View style={styles.mediaActions}>
          <Pressable onPress={() => onRequestImage?.(block.id, 'gallery')} style={[styles.mediaAction, { backgroundColor: colors.surface }]}><Text style={[styles.mediaActionText, { color: colors.text }]}>{copy('Galeri', 'Gallery')}</Text></Pressable>
          <Pressable onPress={() => onRequestImage?.(block.id, 'camera')} style={[styles.mediaAction, { backgroundColor: colors.primary }]}><Text style={[styles.mediaActionText, { color: colors.onPrimary }]}>{copy('Foto', 'Camera')}</Text></Pressable>
        </View>
      )}
    </View>
  );
}

function VideoBlockView({ block, colors, language, mediaUri, readOnly, onRequestVideo }: { block: MemoVideoBlock; colors: ThemeColors; language: Language; mediaUri: <T extends string | null | undefined>(uri: T) => T; readOnly: boolean; onRequestVideo?: (blockId: string, source: MediaSource) => void }) {
  const copy = (id: string, en: string) => (language === 'en' ? en : id);
  if (block.uri) {
    const displayUri = mediaUri(block.uri) || block.uri;
    if (Platform.OS === 'web') {
      return <View style={styles.imageWrap}>{createElement('video', { src: displayUri, controls: true, style: { width: '100%', height: '100%', objectFit: 'cover' } })}</View>;
    }
    return (
      <Pressable onPress={() => Linking.openURL(displayUri).catch(() => undefined)} style={[styles.mediaPlaceholder, { backgroundColor: colors.primaryStrong }]}>
        <Feather name="play-circle" size={28} color={colors.onPrimary} />
        <Text numberOfLines={1} style={[styles.placeholderTitle, { color: colors.onPrimary }]}>{block.caption || 'Video'}</Text>
      </Pressable>
    );
  }
  return (
    <View style={[styles.mediaPlaceholder, { backgroundColor: colors.tag }]}>
      <Feather name="video" size={20} color={colors.primary} />
      <Text style={[styles.placeholderTitle, { color: colors.text }]}>{copy('Ruang video', 'Video space')}</Text>
      {!readOnly && (
        <View style={styles.mediaActions}>
          <Pressable onPress={() => onRequestVideo?.(block.id, 'gallery')} style={[styles.mediaAction, { backgroundColor: colors.surface }]}><Text style={[styles.mediaActionText, { color: colors.text }]}>{copy('Galeri', 'Gallery')}</Text></Pressable>
          <Pressable onPress={() => onRequestVideo?.(block.id, 'camera')} style={[styles.mediaAction, { backgroundColor: colors.primary }]}><Text style={[styles.mediaActionText, { color: colors.onPrimary }]}>{copy('Rekam', 'Record')}</Text></Pressable>
        </View>
      )}
    </View>
  );
}

function AudioBlockView({ block, colors, language, recording, onRequestRecording, onAudioPress }: { block: MemoAudioBlock; colors: ThemeColors; language: Language; recording: boolean; onRequestRecording?: (blockId: string) => void; onAudioPress?: (blockId: string) => void }) {
  const copy = (id: string, en: string) => (language === 'en' ? en : id);
  const canPlay = Boolean(block.uri) && !recording;
  return (
    <View style={[styles.audioCard, { backgroundColor: recording ? `${colors.danger}1C` : colors.tag }]}>
      <Pressable onPress={() => (recording || !block.uri ? onRequestRecording?.(block.id) : onAudioPress?.(block.id))} style={[styles.audioIcon, { backgroundColor: recording ? colors.danger : colors.primary }]}>
        <Feather name={recording ? 'square' : canPlay ? 'play' : 'mic'} size={16} color={colors.onPrimary} />
      </Pressable>
      <View style={styles.audioCopy}>
        <Text numberOfLines={1} style={[styles.audioTitle, { color: colors.text }]}>{recording ? copy('Merekam…', 'Recording…') : block.label}</Text>
        <Text style={[styles.audioMeta, { color: colors.muted }]}>{block.durationMillis ? `${Math.round(block.durationMillis / 1000)}s` : copy('Ketuk untuk rekam', 'Tap to record')}</Text>
      </View>
    </View>
  );
}

function DrawingBlockView({ block, colors, language, readOnly, onChange }: { block: MemoDrawingBlock; colors: ThemeColors; language: Language; readOnly: boolean; onChange: (b: MemoBlock) => void }) {
  const [draft, setDraft] = useState<MemoDrawingStroke | null>(null);
  const draftRef = useRef<MemoDrawingStroke | null>(null);
  const layoutRef = useRef({ width: 0, height: 0 });
  const latestRef = useRef({ block, onChange, readOnly, color: block.color || colors.primary, strokeWidth: block.strokeWidth ?? 3, language });
  const { notify } = useMemoa();
  const [drawingResponder, setDrawingResponder] = useState<ReturnType<typeof PanResponder.create> | null>(null);
  const copy = (id: string, en: string) => (language === 'en' ? en : id);

  useEffect(() => {
    latestRef.current = { block, onChange, readOnly, color: block.color || colors.primary, strokeWidth: block.strokeWidth ?? 3, language };
  });

  useEffect(() => {
    const toPoint = (locationX: number, locationY: number) => {
      const layout = layoutRef.current;
      return drawingPointFromTouch(locationX, locationY, layout.width, layout.height);
    };
    setDrawingResponder(
      PanResponder.create({
        onStartShouldSetPanResponder: () => !latestRef.current.readOnly,
        onMoveShouldSetPanResponder: () => !latestRef.current.readOnly,
        onPanResponderGrant: (event) => {
          const point = toPoint(event.nativeEvent.locationX, event.nativeEvent.locationY);
          const stroke: MemoDrawingStroke = {
            id: makeMemoBlockId('stroke'),
            color: latestRef.current.color,
            width: latestRef.current.strokeWidth,
            points: [point],
          };
          draftRef.current = stroke;
          setDraft(stroke);
        },
        onPanResponderMove: (event) => {
          if (!draftRef.current) return;
          if (draftRef.current.points.length >= MAX_DRAWING_POINTS) return;
          const point = toPoint(event.nativeEvent.locationX, event.nativeEvent.locationY);
          const next = { ...draftRef.current, points: [...draftRef.current.points, point] };
          draftRef.current = next;
          setDraft(next);
        },
        onPanResponderRelease: () => {
          const current = latestRef.current;
          if (draftRef.current && draftRef.current.points.length > 1) {
            if (current.block.strokes.length >= MAX_DRAWING_STROKES) {
              notify(
                current.language === 'en'
                  ? `Maximum ${MAX_DRAWING_STROKES} strokes per block.`
                  : `Maksimal ${MAX_DRAWING_STROKES} coretan per blok.`,
              );
            } else {
              current.onChange({ ...current.block, strokes: [...current.block.strokes, draftRef.current] });
            }
          }
          draftRef.current = null;
          setDraft(null);
        },
        onPanResponderTerminate: () => {
          draftRef.current = null;
          setDraft(null);
        },
      }),
    );
  }, [notify]);

  const strokes = draft ? [...block.strokes, draft] : block.strokes;
  return (
    <View
      style={[styles.drawing, { backgroundColor: colors.input }]}
      onLayout={(event) => {
        layoutRef.current = { width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height };
      }}
      {...(!readOnly ? (drawingResponder?.panHandlers ?? {}) : {})}
    >
      {strokes.length === 0 && (
        <View pointerEvents="none" style={styles.drawingHint}>
          <MaterialCommunityIcons name="draw" size={20} color={colors.primary} />
          <Text style={[styles.drawingHintText, { color: colors.muted }]}>{copy('Coret di sini', 'Draw here')}</Text>
        </View>
      )}
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${DRAWING_VIEWBOX_WIDTH} ${DRAWING_VIEWBOX_HEIGHT}`}
        preserveAspectRatio="none"
        pointerEvents="none"
      >
        {strokes.map((stroke) => (
          <Path key={stroke.id} d={drawingPathFromPoints(stroke.points)} stroke={stroke.color} strokeWidth={stroke.width} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        ))}
      </Svg>
    </View>
  );
}

function QuoteBlockView({ block, colors, language, readOnly, onChange }: { block: MemoQuoteBlock; colors: ThemeColors; language: Language; readOnly: boolean; onChange: (b: MemoBlock) => void }) {
  const copy = (id: string, en: string) => (language === 'en' ? en : id);
  return (
    <View style={[styles.quoteBox, { backgroundColor: colors.tag, borderLeftColor: colors.primary }]}>
      <TextInput
        editable={!readOnly}
        multiline
        value={block.text}
        onChangeText={(text) => onChange({ ...block, text })}
        placeholder={copy('Kutipan…', 'Quote…')}
        placeholderTextColor={colors.muted}
        style={[styles.quoteText, { color: colors.text, fontFamily: resolveFontFamily('serif') }]}
      />
    </View>
  );
}

function DividerBlockView({ block, colors }: { block: MemoDividerBlock; colors: ThemeColors }) {
  return (
    <View style={styles.dividerBox}>
      <View style={{ width: '90%', borderTopWidth: 1.5, borderColor: colors.border, borderStyle: block.lineStyle === 'dashed' ? 'dashed' : 'solid' }} />
    </View>
  );
}

function TaskBlockView({ block, colors, language, readOnly, onChange }: { block: MemoTaskBlock; colors: ThemeColors; language: Language; readOnly: boolean; onChange: (b: MemoBlock) => void }) {
  const copy = (id: string, en: string) => (language === 'en' ? en : id);
  const updateItem = (itemId: string, patch: Partial<MemoChecklistItem>) =>
    onChange({ ...block, items: block.items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)) });
  return (
    <ScrollView nestedScrollEnabled contentContainerStyle={styles.innerPad}>
      <TextInput editable={!readOnly} value={block.title} onChangeText={(title) => onChange({ ...block, title })} style={[styles.taskTitle, { color: colors.text }]} />
      {block.items.map((item) => (
        <View key={item.id} style={styles.listRow}>
          <Pressable disabled={readOnly} onPress={() => updateItem(item.id, { completed: !item.completed })} style={[styles.taskCheck, { borderColor: colors.primary, backgroundColor: item.completed ? colors.primary : 'transparent' }]}>
            {item.completed && <Feather name="check" size={10} color={colors.onPrimary} />}
          </Pressable>
          <TextInput editable={!readOnly} value={item.text} onChangeText={(text) => updateItem(item.id, { text })} placeholder={copy('Tugas', 'Task')} placeholderTextColor={colors.muted} style={[styles.listText, { color: colors.text, textDecorationLine: item.completed ? 'line-through' : 'none' }]} />
        </View>
      ))}
    </ScrollView>
  );
}

function typeMeta(type: MemoBlock['type'], language: Language) {
  const id: Record<MemoBlock['type'], string> = { text: 'Teks', list: 'List', table: 'Tabel', image: 'Foto', video: 'Video', audio: 'Audio', drawing: 'Coretan', task: 'Tugas', quote: 'Kutipan', divider: 'Garis' };
  const en: Record<MemoBlock['type'], string> = { text: 'Text', list: 'List', table: 'Table', image: 'Photo', video: 'Video', audio: 'Audio', drawing: 'Doodle', task: 'Task', quote: 'Quote', divider: 'Line' };
  return language === 'en' ? en[type] : id[type];
}

const styles = StyleSheet.create({
  canvas: { position: 'relative', borderWidth: 1, borderRadius: 24, overflow: 'hidden' },
  dotGrid: { position: 'absolute', inset: 0, padding: 14, flexDirection: 'row', flexWrap: 'wrap', gap: 22, alignContent: 'flex-start' },
  dot: { width: 2, height: 2, borderRadius: 2 },
  emptyState: { position: 'absolute', left: 28, right: 28, top: 120, alignItems: 'center' },
  emptyIcon: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { marginTop: 12, fontSize: 15, fontWeight: '800' },
  emptyHint: { marginTop: 5, textAlign: 'center', fontSize: 11, lineHeight: 16 },
  block: { position: 'absolute', borderWidth: 1.2, borderRadius: 18, overflow: 'visible', shadowOpacity: 0.09, shadowRadius: 9, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  blockSelected: { borderWidth: 1.8, shadowOpacity: 0.16, elevation: 5 },
  blockHeader: { height: 29, paddingHorizontal: 8, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dragGrip: { minWidth: 74, height: '100%', flexDirection: 'row', alignItems: 'center', gap: 4 },
  blockType: { fontSize: 9, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 },
  removeButton: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  blockContent: { flex: 1, overflow: 'hidden', borderRadius: 17 },
  blockContentWithHeader: { borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  resizeHandle: { position: 'absolute', width: 30, height: 30, right: -1, bottom: -1, borderTopLeftRadius: 18, borderBottomRightRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sizeLabel: { position: 'absolute', right: 34, bottom: 6, fontSize: 8, fontWeight: '700' },
  textInput: { flex: 1, padding: 11, lineHeight: 22 },
  innerPad: { padding: 10, gap: 4 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  listBullet: { fontSize: 12, fontWeight: '800', minWidth: 14 },
  listText: { flex: 1, fontSize: 12, paddingVertical: 2 },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1 },
  tableCell: { width: 84, fontSize: 11, paddingHorizontal: 6, paddingVertical: 4, borderRightWidth: 1 },
  mediaPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 10, gap: 6 },
  placeholderTitle: { fontSize: 12, fontWeight: '800' },
  mediaActions: { flexDirection: 'row', gap: 6, marginTop: 4 },
  mediaAction: { borderRadius: 9, paddingHorizontal: 9, paddingVertical: 5 },
  mediaActionText: { fontSize: 10, fontWeight: '800' },
  imageWrap: { flex: 1, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  imageCaption: { position: 'absolute', left: 6, right: 6, bottom: 6, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 4, fontSize: 9, fontWeight: '700', overflow: 'hidden' },
  audioCard: { flex: 1, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  audioIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  audioCopy: { flex: 1, minWidth: 0 },
  audioTitle: { fontSize: 12, fontWeight: '800' },
  audioMeta: { fontSize: 9, fontWeight: '600', marginTop: 2 },
  drawing: { flex: 1, overflow: 'hidden' },
  drawingHint: { position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', gap: 5 },
  drawingHintText: { fontSize: 10, fontWeight: '700' },
  quoteBox: { flex: 1, borderLeftWidth: 3, padding: 10 },
  quoteText: { flex: 1, fontSize: 13, fontStyle: 'italic' },
  dividerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  taskTitle: { fontSize: 12, fontWeight: '800', marginBottom: 4 },
  taskCheck: { width: 15, height: 15, borderRadius: 5, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
