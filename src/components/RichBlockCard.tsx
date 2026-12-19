import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { createElement, useEffect, useRef, useState } from 'react';
import {
  Animated,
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
  MemoWrapMode,
} from '../types';
import {
  DRAWING_VIEWBOX_HEIGHT,
  DRAWING_VIEWBOX_WIDTH,
  MAX_CHECKLIST_ITEMS,
  MAX_DRAWING_POINTS,
  MAX_DRAWING_STROKES,
  MAX_LIST_ITEMS,
  MAX_TABLE_COLS,
  MAX_TABLE_ROWS,
  drawingPathFromPoints,
  drawingPointFromTouch,
  makeMemoBlockId,
  resolveFontFamily,
} from '../utils/memoBlocks';
import { AnimatedProgressBar, triggerLayoutMotion } from './Motion';

type Language = 'id' | 'en';
type MediaSource = 'gallery' | 'camera';

type RichBlockCardProps = {
  block: MemoBlock;
  index: number;
  total: number;
  selected: boolean;
  colors: ThemeColors;
  language: Language;
  recording: boolean;
  onSelect: () => void;
  onChange: (next: MemoBlock) => void;
  onResizeStateChange?: (resizing: boolean) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onRequestImage: (blockId: string, source: MediaSource) => void;
  onRequestVideo: (blockId: string, source: MediaSource) => void;
  onRequestRecording: (blockId: string) => void;
  onAudioPress: (blockId: string) => void;
};

const PEN_COLORS = ['#243A2E', '#5A816A', '#D4543B', '#D48C1F', '#5C8299', '#8B79B0'];
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function RichBlockCard({
  block,
  index,
  total,
  selected,
  colors,
  language,
  recording,
  onSelect,
  onChange,
  onResizeStateChange,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
  onRequestImage,
  onRequestVideo,
  onRequestRecording,
  onAudioPress,
}: RichBlockCardProps) {
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  const { mediaUri } = useMemoa();
  const isResizableElement =
    block.type === 'image' ||
    block.type === 'video' ||
    block.type === 'audio' ||
    block.type === 'drawing' ||
    block.type === 'table' ||
    block.type === 'task' ||
    block.type === 'quote';

  const rowWidthRef = useRef(320);
  const [resizing, setResizing] = useState(false);

  // Keep latest props in a ref updated via effect so PanResponder is created ONCE and NEVER breaks mid-drag!
  const latestRef = useRef({ block, onChange, onSelect, onResizeStateChange });
  useEffect(() => {
    latestRef.current = { block, onChange, onSelect, onResizeStateChange };
  });

  const dragOriginRef = useRef({ width: 100, height: 200, wrap: 'none' as MemoWrapMode });
  const [resizePanHandlers, setResizePanHandlers] = useState<ReturnType<typeof PanResponder.create>['panHandlers'] | null>(null);

  useEffect(() => {
    const responder = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        const cur = latestRef.current.block;
        dragOriginRef.current = {
          width: clamp(cur.width || 100, 30, 100),
          height: clamp(cur.height || 200, 76, 560),
          wrap: (cur.wrap as MemoWrapMode) || 'none',
        };
        latestRef.current.onSelect();
        setResizing(true);
        latestRef.current.onResizeStateChange?.(true);
      },
      onPanResponderMove: (_evt, gesture) => {
        const cur = latestRef.current.block;
        const safeRowWidth = Math.max(180, rowWidthRef.current);
        const effectiveDx = dragOriginRef.current.wrap === 'right' ? -gesture.dx : gesture.dx;
        const nextWidth = Math.round(clamp(dragOriginRef.current.width + (effectiveDx / safeRowWidth) * 100, 30, 100));
        const nextHeight = Math.round(clamp(dragOriginRef.current.height + gesture.dy, 76, 560));

        let nextWrap: MemoWrapMode = (cur.wrap as MemoWrapMode) || 'none';
        if (nextWidth <= 76 && nextWrap === 'none') nextWrap = 'left';
        else if (nextWidth >= 88 && nextWrap !== 'none') nextWrap = 'none';

        latestRef.current.onChange({ ...cur, width: nextWidth, height: nextHeight, wrap: nextWrap });
      },
      onPanResponderRelease: (_evt, gesture) => {
        const cur = latestRef.current.block;
        const safeRowWidth = Math.max(180, rowWidthRef.current);
        const effectiveDx = dragOriginRef.current.wrap === 'right' ? -gesture.dx : gesture.dx;
        const nextWidth = Math.round(clamp(dragOriginRef.current.width + (effectiveDx / safeRowWidth) * 100, 30, 100));
        const nextHeight = Math.round(clamp(dragOriginRef.current.height + gesture.dy, 76, 560));

        let nextWrap: MemoWrapMode = (cur.wrap as MemoWrapMode) || 'none';
        if (nextWidth <= 76 && nextWrap === 'none') nextWrap = 'left';
        else if (nextWidth >= 88 && nextWrap !== 'none') nextWrap = 'none';

        latestRef.current.onChange({ ...cur, width: nextWidth, height: nextHeight, wrap: nextWrap });
        setResizing(false);
        latestRef.current.onResizeStateChange?.(false);
      },
      onPanResponderTerminate: () => {
        setResizing(false);
        latestRef.current.onResizeStateChange?.(false);
      },
    });
    setResizePanHandlers(responder.panHandlers);
  }, []);

  const widthPct = clamp(block.width || 100, 30, 100);
  const wrap: MemoWrapMode = isResizableElement && (block.wrap === 'left' || block.wrap === 'right') ? block.wrap : 'none';
  const showSideText = isResizableElement && wrap !== 'none';

  const setWrapMode = (nextWrap: MemoWrapMode) => {
    triggerLayoutMotion(180);
    const nextWidth = nextWrap === 'none' ? 100 : Math.min(widthPct, 52);
    onChange({ ...block, wrap: nextWrap, width: nextWidth });
  };

  const onRowLayout = (event: LayoutChangeEvent) => {
    const w = event.nativeEvent.layout.width;
    if (w > 0) rowWidthRef.current = w;
  };

  // Pure freeform open-page text — NO card, NO capsule, NO chrome!
  if (block.type === 'text') {
    return (
      <View style={styles.freeTextWrap}>
        <RichTextBlock block={block} colors={colors} language={language} onFocus={onSelect} onChange={onChange} />
      </View>
    );
  }

  const isFramelessMedia = block.type === 'image' || block.type === 'video';

  return (
    <View onLayout={onRowLayout} style={styles.blockRowOuter}>
      {/* Compact floating bar ONLY when this non-text element is tapped */}
      {selected && (
        <View style={[styles.floatingBar, { backgroundColor: colors.surfaceElevated, borderColor: colors.borderSubtle }]}>
          {isResizableElement && (
            <View style={styles.wrapGroup}>
              <WrapBtn active={wrap === 'left'} icon="align-left" label={l('Kiri', 'Left')} onPress={() => setWrapMode('left')} colors={colors} />
              <WrapBtn active={wrap === 'none'} icon="maximize-2" label={l('Penuh', 'Full')} onPress={() => setWrapMode('none')} colors={colors} />
              <WrapBtn active={wrap === 'right'} icon="align-right" label={l('Kanan', 'Right')} onPress={() => setWrapMode('right')} colors={colors} />
            </View>
          )}
          <View style={styles.controlRight}>
            <Pressable disabled={index === 0} onPress={onMoveUp} style={[styles.ctrlIcon, index === 0 && styles.disabled]}><Feather name="chevron-up" size={14} color={colors.text} /></Pressable>
            <Pressable disabled={index === total - 1} onPress={onMoveDown} style={[styles.ctrlIcon, index === total - 1 && styles.disabled]}><Feather name="chevron-down" size={14} color={colors.text} /></Pressable>
            <Pressable onPress={onDuplicate} style={styles.ctrlIcon}><Feather name="copy" size={12} color={colors.muted} /></Pressable>
            <Pressable onPress={onDelete} style={styles.ctrlIcon}><Feather name="trash-2" size={13} color={colors.danger} /></Pressable>
          </View>
        </View>
      )}

      {/* Element + Optional Side-by-Side Free Text */}
      <View style={[styles.flowRow, showSideText && (wrap === 'right' ? styles.flowRowReverse : styles.flowRowSide)]}>
        <Pressable
          onPress={onSelect}
          style={[
            styles.elementBox,
            {
              width: `${widthPct}%`,
              borderColor: resizing || selected ? colors.primary : isFramelessMedia || block.type === 'divider' || block.type === 'list' ? 'transparent' : colors.borderSubtle,
              backgroundColor: isFramelessMedia || block.type === 'divider' || block.type === 'list' ? 'transparent' : colors.surface,
              borderWidth: resizing || selected ? 1.5 : isFramelessMedia || block.type === 'divider' || block.type === 'list' ? 0 : 1,
            },
          ]}
        >
          <View style={isFramelessMedia ? styles.bodyFrameless : styles.body}>
            {block.type === 'list' && (
              <RichListBlock block={block} colors={colors} language={language} onFocus={onSelect} onChange={onChange} />
            )}
            {block.type === 'table' && (
              <RichTableBlock block={block} colors={colors} language={language} onFocus={onSelect} onChange={onChange} />
            )}
            {block.type === 'image' && (
              <RichImageBlock block={block} colors={colors} language={language} mediaUri={mediaUri} onChange={onChange} onRequestImage={onRequestImage} />
            )}
            {block.type === 'video' && (
              <RichVideoBlock block={block} colors={colors} language={language} mediaUri={mediaUri} onChange={onChange} onRequestVideo={onRequestVideo} />
            )}
            {block.type === 'audio' && (
              <RichAudioBlock
                block={block}
                colors={colors}
                language={language}
                recording={recording}
                onChange={onChange}
                onRequestRecording={onRequestRecording}
                onAudioPress={onAudioPress}
              />
            )}
            {block.type === 'drawing' && (
              <RichDrawingBlock block={block} colors={colors} language={language} onChange={onChange} />
            )}
            {block.type === 'task' && (
              <RichTaskBlock block={block} colors={colors} language={language} onChange={onChange} />
            )}
            {block.type === 'quote' && (
              <RichQuoteBlock block={block} colors={colors} language={language} onFocus={onSelect} onChange={onChange} />
            )}
            {block.type === 'divider' && (
              <RichDividerBlock block={block} colors={colors} language={language} onChange={onChange} />
            )}
          </View>

          {/* Always-working Draggable Bottom-Right Corner Resize Handle */}
          {isResizableElement && (
            <View
              {...(resizePanHandlers ?? {})}
              hitSlop={10}
              style={[
                styles.cornerHandle,
                {
                  backgroundColor: resizing || selected ? colors.primary : `${colors.surfaceElevated}E8`,
                  borderColor: resizing || selected ? colors.primary : colors.border,
                },
              ]}
              accessibilityLabel={l('Seret sudut kanan bawah untuk mengubah ukuran', 'Drag bottom-right corner to resize')}
            >
              <Feather
                name="maximize-2"
                size={13}
                color={resizing || selected ? colors.onPrimary : colors.primary}
                style={styles.handleIcon}
              />
            </View>
          )}

          {resizing && (
            <View pointerEvents="none" style={[styles.liveSizeBadge, { backgroundColor: colors.primaryStrong }]}>
              <Text style={[styles.liveSizeText, { color: colors.onPrimary }]}>
                {Math.round(widthPct)}% × {Math.round(block.height || 200)}
              </Text>
            </View>
          )}
        </Pressable>

        {/* Freeform Word Text Right Beside the Element */}
        {showSideText && (
          <View style={styles.sideTextCol}>
            <TextInput
              value={block.sideText ?? ''}
              onFocus={onSelect}
              onChangeText={(sideText) => onChange({ ...block, sideText })}
              multiline
              textAlignVertical="top"
              placeholder={l('Tulis di samping…', 'Write beside…')}
              placeholderTextColor={colors.muted}
              style={[styles.sideTextInput, { color: colors.text }]}
            />
          </View>
        )}
      </View>
    </View>
  );
}

function WrapBtn({
  active,
  icon,
  label,
  onPress,
  colors,
}: {
  active: boolean;
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  onPress: () => void;
  colors: ThemeColors;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.wrapBtn, { backgroundColor: active ? colors.primary : colors.surfaceSoft }]}>
      <Feather name={icon} size={11} color={active ? colors.onPrimary : colors.muted} />
      <Text style={[styles.wrapBtnText, { color: active ? colors.onPrimary : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

function RichTextBlock({
  block,
  colors,
  language,
  onFocus,
  onChange,
}: {
  block: MemoTextBlock;
  colors: ThemeColors;
  language: Language;
  onFocus: () => void;
  onChange: (next: MemoBlock) => void;
}) {
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  const decoration =
    block.style.underline && block.style.strikethrough
      ? 'underline line-through'
      : block.style.underline
        ? 'underline'
        : block.style.strikethrough
          ? 'line-through'
          : 'none';

  return (
    <View
      style={[
        styles.textWrap,
        block.style.highlight ? { backgroundColor: block.style.highlight, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 } : null,
      ]}
    >
      <TextInput
        value={block.text}
        onFocus={onFocus}
        onChangeText={(text) => onChange({ ...block, text })}
        multiline
        textAlignVertical="top"
        placeholder={l('Tulis catatanmu di sini…', 'Write your note here…')}
        placeholderTextColor={colors.muted}
        style={[
          styles.textInput,
          {
            color: block.style.color || colors.text,
            fontWeight: block.style.bold ? '800' : '500',
            fontStyle: block.style.italic ? 'italic' : 'normal',
            textDecorationLine: decoration,
            fontSize: block.style.fontSize || 16,
            lineHeight: Math.round((block.style.fontSize || 16) * 1.56),
            fontFamily: resolveFontFamily(block.style.fontFamily),
            textAlign: block.style.align || 'left',
          },
        ]}
      />
    </View>
  );
}

function RichListBlock({
  block,
  colors,
  language,
  onFocus,
  onChange,
}: {
  block: MemoListBlock;
  colors: ThemeColors;
  language: Language;
  onFocus: () => void;
  onChange: (next: MemoBlock) => void;
}) {
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  const { notify } = useMemoa();
  const updateItem = (id: string, text: string) => {
    onChange({ ...block, items: block.items.map((it) => (it.id === id ? { ...it, text } : it)) });
  };
  const addItem = () => {
    if (block.items.length >= MAX_LIST_ITEMS) {
      notify(l(`Maksimal ${MAX_LIST_ITEMS} poin per daftar.`, `Maximum ${MAX_LIST_ITEMS} items per list.`));
      return;
    }
    triggerLayoutMotion(150);
    onChange({ ...block, items: [...block.items, { id: makeMemoBlockId('li'), text: '' }] });
  };
  const removeItem = (id: string) => {
    if (block.items.length <= 1) return;
    triggerLayoutMotion(150);
    onChange({ ...block, items: block.items.filter((it) => it.id !== id) });
  };

  return (
    <View style={styles.listCard}>
      {block.items.map((item, idx) => (
        <View key={item.id} style={styles.listRow}>
          <Pressable onPress={() => onChange({ ...block, listStyle: block.listStyle === 'bullet' ? 'numbered' : 'bullet' })} hitSlop={6}>
            <Text style={[styles.listMarker, { color: colors.primary }]}>{block.listStyle === 'numbered' ? `${idx + 1}.` : '•'}</Text>
          </Pressable>
          <TextInput
            value={item.text}
            onFocus={onFocus}
            onChangeText={(text) => updateItem(item.id, text)}
            onSubmitEditing={addItem}
            placeholder={l('Tulis poin…', 'List item…')}
            placeholderTextColor={colors.muted}
            style={[styles.listInput, { color: colors.text }]}
          />
          {block.items.length > 1 && (
            <Pressable onPress={() => removeItem(item.id)} hitSlop={8}>
              <Feather name="x" size={14} color={colors.muted} />
            </Pressable>
          )}
        </View>
      ))}
      <Pressable onPress={addItem} style={styles.quietAdd}>
        <Feather name="plus" size={13} color={colors.primary} />
        <Text style={[styles.quietAddText, { color: colors.primary }]}>{l('Tambah baris', 'Add item')}</Text>
      </Pressable>
    </View>
  );
}

function RichTableBlock({
  block,
  colors,
  language,
  onFocus,
  onChange,
}: {
  block: MemoTableBlock;
  colors: ThemeColors;
  language: Language;
  onFocus: () => void;
  onChange: (next: MemoBlock) => void;
}) {
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  const { notify } = useMemoa();
  const colCount = Math.max(1, block.rows[0]?.length ?? 2);

  const updateCell = (rIdx: number, cIdx: number, val: string) => {
    const nextRows = block.rows.map((row, ri) => (ri === rIdx ? row.map((cell, ci) => (ci === cIdx ? val : cell)) : row));
    onChange({ ...block, rows: nextRows });
  };
  const addRow = () => {
    if (block.rows.length >= MAX_TABLE_ROWS) {
      notify(l(`Maksimal ${MAX_TABLE_ROWS} baris tabel.`, `Maximum ${MAX_TABLE_ROWS} table rows.`));
      return;
    }
    triggerLayoutMotion(150);
    onChange({ ...block, rows: [...block.rows, Array.from({ length: colCount }, () => '')] });
  };
  const removeRow = () => {
    if (block.rows.length <= 1) return;
    triggerLayoutMotion(150);
    onChange({ ...block, rows: block.rows.slice(0, -1) });
  };
  const addCol = () => {
    if (colCount >= MAX_TABLE_COLS) {
      notify(l(`Maksimal ${MAX_TABLE_COLS} kolom tabel.`, `Maximum ${MAX_TABLE_COLS} table columns.`));
      return;
    }
    triggerLayoutMotion(150);
    onChange({ ...block, rows: block.rows.map((row, ri) => [...row, ri === 0 && block.hasHeader ? `${l('Kolom', 'Col')} ${colCount + 1}` : '']) });
  };
  const removeCol = () => {
    if (colCount <= 2) return;
    triggerLayoutMotion(150);
    onChange({ ...block, rows: block.rows.map((row) => row.slice(0, -1)) });
  };

  return (
    <View style={styles.tableWrap}>
      <View style={styles.tableToolbar}>
        <Pressable onPress={() => onChange({ ...block, hasHeader: !block.hasHeader })} style={[styles.miniChip, { backgroundColor: block.hasHeader ? colors.primary : colors.surfaceSoft }]}>
          <Text style={[styles.miniChipText, { color: block.hasHeader ? colors.onPrimary : colors.muted }]}>Header</Text>
        </Pressable>
        <Pressable onPress={addRow} style={[styles.miniChip, { backgroundColor: colors.tag }]}><Text style={[styles.miniChipText, { color: colors.primary }]}>+ {l('Baris', 'Row')}</Text></Pressable>
        <Pressable onPress={removeRow} disabled={block.rows.length <= 1} style={[styles.miniChip, { backgroundColor: colors.surfaceSoft }, block.rows.length <= 1 && styles.disabled]}><Text style={[styles.miniChipText, { color: colors.muted }]}>− {l('Baris', 'Row')}</Text></Pressable>
        <Pressable onPress={addCol} disabled={colCount >= MAX_TABLE_COLS} style={[styles.miniChip, { backgroundColor: colors.tag }, colCount >= MAX_TABLE_COLS && styles.disabled]}><Text style={[styles.miniChipText, { color: colors.primary }]}>+ {l('Kolom', 'Col')}</Text></Pressable>
        <Pressable onPress={removeCol} disabled={colCount <= 2} style={[styles.miniChip, { backgroundColor: colors.surfaceSoft }, colCount <= 2 && styles.disabled]}><Text style={[styles.miniChipText, { color: colors.muted }]}>− {l('Kolom', 'Col')}</Text></Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={[styles.tableGrid, { borderColor: colors.border }]}>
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
                  <TextInput
                    key={cIdx}
                    value={cell}
                    onFocus={onFocus}
                    onChangeText={(text) => updateCell(rIdx, cIdx, text)}
                    placeholder={isHeader ? `${l('Judul', 'Title')} ${cIdx + 1}` : '—'}
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.tableCell,
                      {
                        color: colors.text,
                        fontWeight: isHeader ? '800' : '500',
                        borderRightColor: colors.border,
                        borderRightWidth: cIdx < row.length - 1 ? 1 : 0,
                      },
                    ]}
                  />
                ))}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

function RichImageBlock({
  block,
  colors,
  language,
  mediaUri,
  onChange,
  onRequestImage,
}: {
  block: MemoImageBlock;
  colors: ThemeColors;
  language: Language;
  mediaUri: <T extends string | null | undefined>(uri: T) => T;
  onChange: (next: MemoBlock) => void;
  onRequestImage: (blockId: string, source: MediaSource) => void;
}) {
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  const imgHeight = clamp(block.height || 210, 76, 560);
  const displayUri = mediaUri(block.uri);

  return (
    <View style={styles.mediaBlock}>
      {block.uri ? (
        <View style={[styles.mediaFrame, { height: imgHeight, backgroundColor: colors.surfaceSoft }]}>
          <Image source={{ uri: displayUri || block.uri }} resizeMode="cover" style={styles.fullMedia} />
          <Pressable onPress={() => onRequestImage(block.id, 'gallery')} style={[styles.overlayChip, { backgroundColor: `${colors.surface}E6` }]}>
            <Feather name="image" size={11} color={colors.primary} />
            <Text style={[styles.overlayChipText, { color: colors.text }]}>{l('Ganti', 'Replace')}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={[styles.mediaEmpty, { height: imgHeight, backgroundColor: colors.tag }]}>
          <Feather name="image" size={20} color={colors.primary} />
          <View style={styles.mediaBtnRow}>
            <Pressable onPress={() => onRequestImage(block.id, 'gallery')} style={[styles.mediaActionBtn, { backgroundColor: colors.surface }]}>
              <Text style={[styles.mediaActionText, { color: colors.text }]}>{l('Galeri', 'Gallery')}</Text>
            </Pressable>
            <Pressable onPress={() => onRequestImage(block.id, 'camera')} style={[styles.mediaActionBtn, { backgroundColor: colors.primary }]}>
              <Text style={[styles.mediaActionText, { color: colors.onPrimary }]}>{l('Kamera', 'Cam')}</Text>
            </Pressable>
          </View>
        </View>
      )}
      <TextInput
        value={block.caption ?? ''}
        onChangeText={(caption) => onChange({ ...block, caption })}
        placeholder={l('Keterangan…', 'Caption…')}
        placeholderTextColor={colors.muted}
        style={[styles.captionInput, { color: colors.muted }]}
      />
    </View>
  );
}

function RichVideoBlock({
  block,
  colors,
  language,
  mediaUri,
  onChange,
  onRequestVideo,
}: {
  block: MemoVideoBlock;
  colors: ThemeColors;
  language: Language;
  mediaUri: <T extends string | null | undefined>(uri: T) => T;
  onChange: (next: MemoBlock) => void;
  onRequestVideo: (blockId: string, source: MediaSource) => void;
}) {
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  const videoHeight = clamp(block.height || 210, 96, 520);
  const duration = formatDuration(block.durationMillis);
  const displayUri = mediaUri(block.uri);

  return (
    <View style={styles.mediaBlock}>
      {block.uri ? (
        Platform.OS === 'web' ? (
          <View style={[styles.mediaFrame, { height: videoHeight, backgroundColor: '#0E1712' }]}>
            {createElement('video', {
              src: displayUri || block.uri,
              controls: true,
              playsInline: true,
              style: { width: '100%', height: '100%', objectFit: 'cover', borderRadius: 12 },
            })}
          </View>
        ) : (
          <Pressable
            onPress={() => {
              const target = displayUri || block.uri;
              if (target) Linking.openURL(target).catch(() => undefined);
            }}
            style={[styles.videoNativeCard, { height: videoHeight, backgroundColor: colors.primaryStrong }]}
          >
            <View style={[styles.playCircle, { backgroundColor: colors.surface }]}>
              <Feather name="play" size={20} color={colors.primaryStrong} />
            </View>
            <Text numberOfLines={1} style={[styles.videoTitle, { color: colors.onPrimary }]}>{block.caption || 'Video'}</Text>
            {duration ? <Text style={[styles.videoMeta, { color: colors.onPrimary }]}>{duration}</Text> : null}
          </Pressable>
        )
      ) : (
        <View style={[styles.mediaEmpty, { height: videoHeight, backgroundColor: colors.tag }]}>
          <Feather name="video" size={20} color={colors.primary} />
          <View style={styles.mediaBtnRow}>
            <Pressable onPress={() => onRequestVideo(block.id, 'gallery')} style={[styles.mediaActionBtn, { backgroundColor: colors.surface }]}>
              <Text style={[styles.mediaActionText, { color: colors.text }]}>{l('Galeri', 'Gallery')}</Text>
            </Pressable>
            <Pressable onPress={() => onRequestVideo(block.id, 'camera')} style={[styles.mediaActionBtn, { backgroundColor: colors.primary }]}>
              <Text style={[styles.mediaActionText, { color: colors.onPrimary }]}>{l('Rekam', 'Rec')}</Text>
            </Pressable>
          </View>
        </View>
      )}
      <TextInput
        value={block.caption ?? ''}
        onChangeText={(caption) => onChange({ ...block, caption })}
        placeholder={l('Keterangan…', 'Caption…')}
        placeholderTextColor={colors.muted}
        style={[styles.captionInput, { color: colors.muted }]}
      />
    </View>
  );
}

function RichAudioBlock({
  block,
  colors,
  language,
  recording,
  onChange,
  onRequestRecording,
  onAudioPress,
}: {
  block: MemoAudioBlock;
  colors: ThemeColors;
  language: Language;
  recording: boolean;
  onChange: (next: MemoBlock) => void;
  onRequestRecording: (blockId: string) => void;
  onAudioPress: (blockId: string) => void;
}) {
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  const [pulse] = useState(() => new Animated.Value(1));
  const duration = formatDuration(block.durationMillis);
  const canPlay = Boolean(block.uri) && !recording;

  useEffect(() => {
    if (!recording) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.12, duration: 550, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 550, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, recording]);

  return (
    <View style={[styles.audioCard, { minHeight: clamp(block.height || 86, 76, 200), backgroundColor: recording ? `${colors.danger}1C` : colors.tag }]}>
      <Animated.View style={{ transform: [{ scale: pulse }] }}>
        <Pressable
          onPress={() => (recording || !block.uri ? onRequestRecording(block.id) : onAudioPress(block.id))}
          style={[styles.audioBtn, { backgroundColor: recording ? colors.danger : colors.primary }]}
        >
          <Feather name={recording ? 'square' : canPlay ? 'play' : 'mic'} size={17} color={colors.onPrimary} />
        </Pressable>
      </Animated.View>
      <View style={styles.audioCopy}>
        <TextInput
          value={block.label}
          onChangeText={(label) => onChange({ ...block, label })}
          placeholder={l('Catatan suara', 'Voice note')}
          placeholderTextColor={colors.muted}
          style={[styles.audioTitle, { color: colors.text }]}
        />
        <Text numberOfLines={1} style={[styles.audioMeta, { color: colors.muted }]}>
          {recording ? l('Merekam…', 'Recording…') : duration || l('Ketuk mikrofon', 'Tap mic')}
        </Text>
      </View>
    </View>
  );
}

function RichDrawingBlock({
  block,
  colors,
  language,
  onChange,
}: {
  block: MemoDrawingBlock;
  colors: ThemeColors;
  language: Language;
  onChange: (next: MemoBlock) => void;
}) {
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  const { notify } = useMemoa();
  const strokeLimitMessage = language === 'en' ? `Maximum ${MAX_DRAWING_STROKES} strokes per block.` : `Maksimal ${MAX_DRAWING_STROKES} coretan per blok.`;
  const [draft, setDraft] = useState<MemoDrawingStroke | null>(null);
  const draftRef = useRef<MemoDrawingStroke | null>(null);
  const padLayoutRef = useRef({ width: 0, height: 0 });
  const strokeWidth = block.strokeWidth ?? 3;
  const padHeight = clamp(block.height || 180, 100, 460);

  const drawLatestRef = useRef({ block, onChange, color: block.color || colors.primary, strokeWidth });
  useEffect(() => {
    drawLatestRef.current = { block, onChange, color: block.color || colors.primary, strokeWidth };
  });

  const [drawPanHandlers, setDrawPanHandlers] = useState<ReturnType<typeof PanResponder.create>['panHandlers'] | null>(null);

  useEffect(() => {
    const toPoint = (locationX: number, locationY: number) => {
      const layout = padLayoutRef.current;
      return drawingPointFromTouch(locationX, locationY, layout.width, layout.height);
    };
    const responder = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (event) => {
        const pt = toPoint(event.nativeEvent.locationX, event.nativeEvent.locationY);
        const stroke: MemoDrawingStroke = {
          id: makeMemoBlockId('stroke'),
          color: drawLatestRef.current.color,
          width: drawLatestRef.current.strokeWidth,
          points: [pt],
        };
        draftRef.current = stroke;
        setDraft(stroke);
      },
      onPanResponderMove: (event) => {
        if (!draftRef.current) return;
        if (draftRef.current.points.length >= MAX_DRAWING_POINTS) return;
        const pt = toPoint(event.nativeEvent.locationX, event.nativeEvent.locationY);
        const updated = { ...draftRef.current, points: [...draftRef.current.points, pt] };
        draftRef.current = updated;
        setDraft(updated);
      },
      onPanResponderRelease: () => {
        if (draftRef.current && draftRef.current.points.length > 1) {
          const cur = drawLatestRef.current.block;
          if (cur.strokes.length >= MAX_DRAWING_STROKES) {
            notify(strokeLimitMessage);
          } else {
            drawLatestRef.current.onChange({ ...cur, strokes: [...cur.strokes, draftRef.current] });
          }
        }
        draftRef.current = null;
        setDraft(null);
      },
      onPanResponderTerminate: () => {
        draftRef.current = null;
        setDraft(null);
      },
    });
    setDrawPanHandlers(responder.panHandlers);
  }, [notify, strokeLimitMessage]);

  const strokes = draft ? [...block.strokes, draft] : block.strokes;

  return (
    <View style={styles.drawingWrap}>
      <View style={styles.drawingTools}>
        <View style={styles.penColors}>
          {PEN_COLORS.map((tone) => (
            <Pressable
              key={tone}
              onPress={() => onChange({ ...block, color: tone })}
              style={[styles.penDot, { backgroundColor: tone, borderColor: block.color === tone ? colors.text : 'transparent' }]}
            />
          ))}
        </View>
        <View style={styles.penActions}>
          {[2, 4, 7].map((w) => (
            <Pressable key={w} onPress={() => onChange({ ...block, strokeWidth: w })} style={[styles.penSizeBtn, { backgroundColor: strokeWidth === w ? colors.primary : colors.surfaceSoft }]}>
              <View style={{ width: w + 3, height: w + 3, borderRadius: 6, backgroundColor: strokeWidth === w ? colors.onPrimary : colors.text }} />
            </Pressable>
          ))}
          <Pressable disabled={block.strokes.length === 0} onPress={() => onChange({ ...block, strokes: block.strokes.slice(0, -1) })} style={[styles.penSizeBtn, { backgroundColor: colors.surfaceSoft }, block.strokes.length === 0 && styles.disabled]}>
            <Feather name="corner-up-left" size={12} color={colors.text} />
          </Pressable>
          <Pressable disabled={block.strokes.length === 0} onPress={() => onChange({ ...block, strokes: [] })} style={[styles.penSizeBtn, { backgroundColor: `${colors.danger}1A` }, block.strokes.length === 0 && styles.disabled]}>
            <Feather name="trash-2" size={12} color={colors.danger} />
          </Pressable>
        </View>
      </View>

      <View
        style={[styles.drawingPad, { height: padHeight, backgroundColor: colors.input, borderColor: colors.border }]}
        onLayout={(event) => {
          padLayoutRef.current = { width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height };
        }}
        {...(drawPanHandlers ?? {})}
      >
        {strokes.length === 0 && (
          <View pointerEvents="none" style={styles.drawingHint}>
            <MaterialCommunityIcons name="draw" size={20} color={colors.primary} />
            <Text style={[styles.drawingHintText, { color: colors.muted }]}>{l('Coret di sini', 'Draw here')}</Text>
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
    </View>
  );
}

function RichTaskBlock({
  block,
  colors,
  language,
  onChange,
}: {
  block: MemoTaskBlock;
  colors: ThemeColors;
  language: Language;
  onChange: (next: MemoBlock) => void;
}) {
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  const { notify } = useMemoa();
  const completed = block.items.filter((i) => i.completed).length;
  const pct = block.items.length ? (completed / block.items.length) * 100 : 0;

  const updateItem = (itemId: string, patch: Partial<MemoChecklistItem>) => {
    onChange({ ...block, items: block.items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)) });
  };
  const addItem = () => {
    if (block.items.length >= MAX_CHECKLIST_ITEMS) {
      notify(l(`Maksimal ${MAX_CHECKLIST_ITEMS} item checklist.`, `Maximum ${MAX_CHECKLIST_ITEMS} checklist items.`));
      return;
    }
    triggerLayoutMotion(150);
    onChange({ ...block, items: [...block.items, { id: makeMemoBlockId('task'), text: '', completed: false }] });
  };

  return (
    <View style={styles.taskWrap}>
      <View style={styles.taskHead}>
        <TextInput value={block.title} onChangeText={(title) => onChange({ ...block, title })} placeholder={l('Checklist', 'Checklist')} placeholderTextColor={colors.muted} style={[styles.taskTitle, { color: colors.text }]} />
        <Text style={[styles.taskCount, { color: colors.primary }]}>{completed}/{block.items.length}</Text>
      </View>
      <AnimatedProgressBar progress={pct} trackColor={colors.surfaceSoft} fillColor={colors.success} height={4} style={{ marginTop: 6, marginBottom: 4 }} />
      {block.items.map((item) => (
        <View key={item.id} style={styles.taskRow}>
          <Pressable
            onPress={() => updateItem(item.id, { completed: !item.completed })}
            hitSlop={6}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.completed }}
            accessibilityLabel={item.text || l('Item checklist', 'Checklist item')}
            style={[styles.taskCheck, { borderColor: item.completed ? colors.primary : colors.border, backgroundColor: item.completed ? colors.primary : colors.input }]}
          >
            {item.completed && <Feather name="check" size={11} color={colors.onPrimary} />}
          </Pressable>
          <TextInput
            value={item.text}
            onChangeText={(text) => updateItem(item.id, { text })}
            onSubmitEditing={addItem}
            placeholder={l('Item…', 'Item…')}
            placeholderTextColor={colors.muted}
            style={[styles.taskInput, { color: colors.text, textDecorationLine: item.completed ? 'line-through' : 'none', opacity: item.completed ? 0.56 : 1 }]}
          />
          <Pressable onPress={() => { triggerLayoutMotion(150); onChange({ ...block, items: block.items.filter((i) => i.id !== item.id) }); }} hitSlop={8}>
            <Feather name="x" size={13} color={colors.muted} />
          </Pressable>
        </View>
      ))}
      <Pressable onPress={addItem} style={styles.quietAdd}>
        <Feather name="plus" size={12} color={colors.primary} />
        <Text style={[styles.quietAddText, { color: colors.primary }]}>{l('Tambah', 'Add')}</Text>
      </Pressable>
    </View>
  );
}

function RichQuoteBlock({
  block,
  colors,
  language,
  onFocus,
  onChange,
}: {
  block: MemoQuoteBlock;
  colors: ThemeColors;
  language: Language;
  onFocus: () => void;
  onChange: (next: MemoBlock) => void;
}) {
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  return (
    <View style={[styles.quoteCard, { borderLeftColor: block.accentColor || colors.primary }]}>
      <TextInput
        value={block.text}
        onFocus={onFocus}
        onChangeText={(text) => onChange({ ...block, text })}
        multiline
        placeholder={l('Tulis kutipan…', 'Write a quote…')}
        placeholderTextColor={colors.muted}
        style={[styles.quoteInput, { color: colors.text, fontFamily: resolveFontFamily('serif') }]}
      />
    </View>
  );
}

function RichDividerBlock({
  block,
  colors,
  language,
  onChange,
}: {
  block: MemoDividerBlock;
  colors: ThemeColors;
  language: Language;
  onChange: (next: MemoBlock) => void;
}) {
  const l = (id: string, en: string) => (language === 'en' ? en : id);
  return (
    <Pressable onPress={() => onChange({ ...block, lineStyle: block.lineStyle === 'dashed' ? 'solid' : 'dashed' })} style={styles.dividerWrap} accessibilityLabel={l('Ubah garis pemisah', 'Toggle divider')}>
      <View style={[styles.dividerLine, { borderColor: colors.border, borderStyle: block.lineStyle === 'dashed' ? 'dashed' : 'solid' }]} />
    </Pressable>
  );
}

function formatDuration(ms: number) {
  if (!ms) return '';
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  freeTextWrap: { width: '100%', marginBottom: 4 },
  blockRowOuter: { marginVertical: 8 },
  floatingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 6,
    gap: 6,
  },
  wrapGroup: { flexDirection: 'row', gap: 4 },
  wrapBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 8 },
  wrapBtnText: { fontSize: 10, fontWeight: '800' },
  controlRight: { flexDirection: 'row', alignItems: 'center', gap: 2, marginLeft: 'auto' },
  ctrlIcon: { width: 25, height: 25, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.35 },
  flowRow: { width: '100%' },
  flowRowSide: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  flowRowReverse: { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 12 },
  elementBox: { borderRadius: 14, position: 'relative', overflow: 'visible' },
  body: { padding: 8 },
  bodyFrameless: { padding: 0 },
  cornerHandle: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 32,
    height: 32,
    borderTopLeftRadius: 14,
    borderBottomRightRadius: 14,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    elevation: 4,
  },
  handleIcon: { transform: [{ rotate: '90deg' }] },
  liveSizeBadge: {
    position: 'absolute',
    right: 34,
    bottom: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    zIndex: 22,
  },
  liveSizeText: { fontSize: 9, fontWeight: '800' },
  sideTextCol: { flex: 1, minWidth: 80, paddingTop: 2 },
  sideTextInput: { flex: 1, fontSize: 15, lineHeight: 24, fontWeight: '500', minHeight: 90, paddingVertical: 2 },
  textWrap: { width: '100%' },
  textInput: { width: '100%', paddingVertical: 2, paddingHorizontal: 0, minHeight: 32 },
  listCard: { gap: 4, paddingVertical: 2 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 30 },
  listMarker: { fontSize: 15, fontWeight: '800', minWidth: 18, textAlign: 'center' },
  listInput: { flex: 1, fontSize: 15, paddingVertical: 2 },
  quietAdd: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, alignSelf: 'flex-start' },
  quietAddText: { fontSize: 11, fontWeight: '700' },
  tableWrap: { gap: 7 },
  tableToolbar: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  miniChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  miniChipText: { fontSize: 10, fontWeight: '800' },
  tableGrid: { borderWidth: 1, borderRadius: 10, overflow: 'hidden', minWidth: '100%' },
  tableRow: { flexDirection: 'row' },
  tableCell: { width: 106, minHeight: 34, paddingHorizontal: 8, paddingVertical: 5, fontSize: 12 },
  mediaBlock: { width: '100%' },
  mediaFrame: { width: '100%', borderRadius: 12, overflow: 'hidden', position: 'relative' },
  fullMedia: { width: '100%', height: '100%' },
  overlayChip: { position: 'absolute', right: 7, top: 7, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 9 },
  overlayChipText: { fontSize: 9, fontWeight: '800' },
  mediaEmpty: { width: '100%', borderRadius: 12, alignItems: 'center', justifyContent: 'center', padding: 10, gap: 8 },
  mediaBtnRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center' },
  mediaActionBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 },
  mediaActionText: { fontSize: 10, fontWeight: '800' },
  captionInput: { fontSize: 11, fontWeight: '600', paddingHorizontal: 2, paddingTop: 4 },
  videoNativeCard: { width: '100%', borderRadius: 12, alignItems: 'center', justifyContent: 'center', padding: 12 },
  playCircle: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  videoTitle: { fontSize: 12, fontWeight: '800', textAlign: 'center' },
  videoMeta: { fontSize: 10, opacity: 0.8, marginTop: 2 },
  audioCard: { borderRadius: 12, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  audioBtn: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  audioCopy: { flex: 1, minWidth: 0 },
  audioTitle: { fontSize: 13, fontWeight: '800', padding: 0 },
  audioMeta: { fontSize: 10, fontWeight: '600', marginTop: 2 },
  drawingWrap: { gap: 6 },
  drawingTools: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 5 },
  penColors: { flexDirection: 'row', gap: 5 },
  penDot: { width: 17, height: 17, borderRadius: 9, borderWidth: 2 },
  penActions: { flexDirection: 'row', gap: 4 },
  penSizeBtn: { width: 23, height: 23, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  drawingPad: { borderRadius: 12, borderWidth: 1, overflow: 'hidden', position: 'relative' },
  drawingHint: { position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', gap: 5 },
  drawingHintText: { fontSize: 10, fontWeight: '700' },
  taskWrap: { gap: 2 },
  taskHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  taskTitle: { flex: 1, fontSize: 13, fontWeight: '800', padding: 0 },
  taskCount: { fontSize: 10, fontWeight: '800' },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 30 },
  taskCheck: { width: 17, height: 17, borderRadius: 5, borderWidth: 1.2, alignItems: 'center', justifyContent: 'center' },
  taskInput: { flex: 1, fontSize: 13, paddingVertical: 2 },
  quoteCard: { borderLeftWidth: 3.5, paddingLeft: 12, paddingVertical: 4 },
  quoteInput: { fontSize: 15, fontStyle: 'italic', lineHeight: 22, padding: 0 },
  dividerWrap: { paddingVertical: 12, justifyContent: 'center' },
  dividerLine: { borderTopWidth: 1.5, width: '100%' },
});
