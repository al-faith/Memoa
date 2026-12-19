import { Platform } from 'react-native';
import {
  MemoBlock,
  MemoChecklistItem,
  MemoDividerBlock,
  MemoDrawingPoint,
  MemoDrawingStroke,
  MemoFontFamily,
  MemoImageBlock,
  MemoListBlock,
  MemoListItem,
  MemoQuoteBlock,
  MemoTableBlock,
  MemoTaskBlock,
  MemoTextBlock,
  MemoTextStyle,
  MemoVideoBlock,
  MemoWrapMode,
} from '../types';

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const asNumber = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);
const asText = (value: unknown, fallback = '') => (typeof value === 'string' ? value : fallback);

export const MAX_MEMO_BLOCKS = 200;
export const MAX_CHECKLIST_ITEMS = 200;
export const MAX_LIST_ITEMS = 200;
export const MAX_TABLE_ROWS = 200;
export const MAX_TABLE_COLS = 12;
export const MAX_TAGS = 24;
export const MAX_DRAWING_STROKES = 128;
export const MAX_DRAWING_POINTS = 3000;
export const DRAWING_VIEWBOX_WIDTH = 320;
export const DRAWING_VIEWBOX_HEIGHT = 164;

export const makeMemoBlockId = (prefix = 'block') => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function drawingPointFromTouch(locationX: number, locationY: number, layoutWidth: number, layoutHeight: number): MemoDrawingPoint {
  if (layoutWidth <= 0 || layoutHeight <= 0) return { x: 0, y: 0 };
  return {
    x: Number(clamp((locationX / layoutWidth) * DRAWING_VIEWBOX_WIDTH, 0, DRAWING_VIEWBOX_WIDTH).toFixed(2)),
    y: Number(clamp((locationY / layoutHeight) * DRAWING_VIEWBOX_HEIGHT, 0, DRAWING_VIEWBOX_HEIGHT).toFixed(2)),
  };
}

export function drawingPathFromPoints(points: MemoDrawingPoint[]): string {
  if (!points.length) return '';
  const [first, ...rest] = points;
  const start = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  if (!rest.length) return `${start} L ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  return `${start} ${rest.map((point) => `L ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ')}`;
}

export const defaultTextStyle: MemoTextStyle = {
  bold: false,
  italic: false,
  underline: false,
  strikethrough: false,
  fontSize: 16,
  fontFamily: 'sans',
  align: 'left',
  color: '',
  highlight: null,
};

export function resolveFontFamily(family?: MemoFontFamily): string | undefined {
  if (!family || family === 'sans') return undefined;
  if (family === 'serif') return Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });
  if (family === 'mono') return Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });
  if (family === 'rounded') return Platform.select({ ios: 'Avenir Next', android: 'sans-serif-medium', default: 'system-ui, sans-serif' });
  return undefined;
}

function normalizedLayout(source: Partial<MemoBlock>, fallbackY: number, defaults: { width: number; height: number }) {
  const width = clamp(asNumber(source.width, defaults.width), 30, 100);
  const wrap: MemoWrapMode = source.wrap === 'left' || source.wrap === 'right' ? source.wrap : 'none';
  return {
    id: asText(source.id, makeMemoBlockId()),
    x: clamp(asNumber(source.x, 4), 0, Math.max(0, 100 - width)),
    y: clamp(asNumber(source.y, fallbackY), 0, 20000),
    width,
    height: clamp(asNumber(source.height, defaults.height), 48, 1200),
    wrap,
    sideText: typeof source.sideText === 'string' ? source.sideText : '',
  };
}

export function normalizeChecklistItems(input: unknown): MemoChecklistItem[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((item): item is Partial<MemoChecklistItem> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: asText(item.id, makeMemoBlockId('task')),
      text: asText(item.text).trim(),
      completed: Boolean(item.completed),
    }))
    .filter((item) => Boolean(item.text))
    .slice(0, MAX_CHECKLIST_ITEMS);
}

function normalizeListItems(input: unknown): MemoListItem[] {
  if (!Array.isArray(input)) return [{ id: makeMemoBlockId('li'), text: '' }];
  const parsed = input
    .filter((item): item is Partial<MemoListItem> => Boolean(item && typeof item === 'object'))
    .map((item) => ({ id: asText(item.id, makeMemoBlockId('li')), text: asText(item.text) }))
    .slice(0, MAX_LIST_ITEMS);
  return parsed.length ? parsed : [{ id: makeMemoBlockId('li'), text: '' }];
}

function normalizeTableRows(input: unknown): string[][] {
  if (!Array.isArray(input) || input.length === 0) {
    return [
      ['Kolom 1', 'Kolom 2'],
      ['', ''],
    ];
  }
  const rows = input
    .filter((row): row is unknown[] => Array.isArray(row))
    .slice(0, MAX_TABLE_ROWS)
    .map((row) => row.slice(0, MAX_TABLE_COLS).map((cell) => asText(cell)));
  if (!rows.length) return [['Kolom 1', 'Kolom 2'], ['', '']];
  const colCount = Math.min(MAX_TABLE_COLS, Math.max(2, ...rows.map((r) => r.length)));
  return rows.map((row) => Array.from({ length: colCount }, (_, idx) => row[idx] ?? ''));
}

function normalizePoints(input: unknown): MemoDrawingPoint[] {
  if (!Array.isArray(input)) return [];
  const raw = input
    .filter((point): point is Partial<MemoDrawingPoint> => Boolean(point && typeof point === 'object'))
    .slice(0, MAX_DRAWING_POINTS)
    .map((point) => ({ x: Math.max(0, asNumber(point.x, 0)), y: Math.max(0, asNumber(point.y, 0)) }));
  if (!raw.length) return [];
  const maxX = Math.max(...raw.map((point) => point.x));
  const maxY = Math.max(...raw.map((point) => point.y));
  const scaleX = maxX > DRAWING_VIEWBOX_WIDTH ? DRAWING_VIEWBOX_WIDTH / maxX : 1;
  const scaleY = maxY > DRAWING_VIEWBOX_HEIGHT ? DRAWING_VIEWBOX_HEIGHT / maxY : 1;
  return raw.map((point) => ({
    x: Number(clamp(point.x * scaleX, 0, DRAWING_VIEWBOX_WIDTH).toFixed(2)),
    y: Number(clamp(point.y * scaleY, 0, DRAWING_VIEWBOX_HEIGHT).toFixed(2)),
  }));
}

function normalizeStrokes(input: unknown): MemoDrawingStroke[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((stroke): stroke is Partial<MemoDrawingStroke> => Boolean(stroke && typeof stroke === 'object'))
    .map((stroke) => ({
      id: asText(stroke.id, makeMemoBlockId('stroke')),
      color: asText(stroke.color, '#5A816A'),
      width: clamp(asNumber(stroke.width, 3), 1, 14),
      points: normalizePoints(stroke.points),
    }))
    .filter((stroke) => stroke.points.length > 0)
    .slice(0, MAX_DRAWING_STROKES);
}

export function createTextBlock(text = '', y = 16, styleOverrides?: Partial<MemoTextStyle>): MemoTextBlock {
  return {
    ...normalizedLayout({}, y, { width: 92, height: 140 }),
    type: 'text',
    text,
    style: { ...defaultTextStyle, ...styleOverrides },
  };
}

export function createListBlock(listStyle: 'bullet' | 'numbered' = 'bullet', y = 174): MemoListBlock {
  return {
    ...normalizedLayout({}, y, { width: 92, height: 154 }),
    type: 'list',
    listStyle,
    items: [
      { id: makeMemoBlockId('li'), text: '' },
      { id: makeMemoBlockId('li'), text: '' },
    ],
  };
}

export function createTableBlock(y = 174): MemoTableBlock {
  return {
    ...normalizedLayout({}, y, { width: 94, height: 196 }),
    type: 'table',
    hasHeader: true,
    rows: [
      ['Item', 'Keterangan', 'Status'],
      ['', '', ''],
      ['', '', ''],
    ],
  };
}

export function createImageBlock(source: 'gallery' | 'camera' | 'placeholder' = 'placeholder', y = 174): MemoImageBlock {
  return {
    ...normalizedLayout({}, y, { width: 92, height: 220 }),
    type: 'image',
    uri: null,
    caption: source === 'camera' ? 'Foto baru' : source === 'gallery' ? 'Foto dari galeri' : 'Ruang gambar',
    source,
  };
}

export function createVideoBlock(source: 'gallery' | 'camera' | 'placeholder' = 'placeholder', y = 174): MemoVideoBlock {
  return {
    ...normalizedLayout({}, y, { width: 92, height: 224 }),
    type: 'video',
    uri: null,
    caption: source === 'camera' ? 'Video baru' : source === 'gallery' ? 'Video dari galeri' : 'Ruang video',
    durationMillis: 0,
    source,
  };
}

export function createAudioBlock(y = 174): Extract<MemoBlock, { type: 'audio' }> {
  return {
    ...normalizedLayout({}, y, { width: 92, height: 122 }),
    type: 'audio',
    uri: null,
    label: 'Rekaman suara',
    durationMillis: 0,
  };
}

export function createDrawingBlock(y = 174): Extract<MemoBlock, { type: 'drawing' }> {
  return {
    ...normalizedLayout({}, y, { width: 92, height: 210 }),
    type: 'drawing',
    strokes: [],
    color: '#5A816A',
    strokeWidth: 3,
  };
}

export function createTaskBlock(items: MemoChecklistItem[] = [], y = 174): MemoTaskBlock {
  return {
    ...normalizedLayout({}, y, { width: 92, height: 158 }),
    type: 'task',
    title: 'Checklist',
    items: normalizeChecklistItems(items),
  };
}

export function createQuoteBlock(text = '', y = 174): MemoQuoteBlock {
  return {
    ...normalizedLayout({}, y, { width: 92, height: 112 }),
    type: 'quote',
    text,
  };
}

export function createDividerBlock(y = 174): MemoDividerBlock {
  return {
    ...normalizedLayout({}, y, { width: 92, height: 52 }),
    type: 'divider',
    lineStyle: 'solid',
  };
}

export function normalizeMemoBlock(input: unknown, index = 0): MemoBlock | null {
  if (!input || typeof input !== 'object') return null;
  const source = input as Partial<MemoBlock>;
  const fallbackY = 16 + index * 156;

  if (source.type === 'text') {
    const inputStyle: Partial<MemoTextStyle> = source.style && typeof source.style === 'object' ? source.style : {};
    const align = inputStyle.align === 'center' || inputStyle.align === 'right' ? inputStyle.align : 'left';
    const fontFamily: MemoFontFamily =
      inputStyle.fontFamily === 'serif' || inputStyle.fontFamily === 'mono' || inputStyle.fontFamily === 'rounded'
        ? inputStyle.fontFamily
        : 'sans';
    return {
      ...normalizedLayout(source, fallbackY, { width: 92, height: 140 }),
      type: 'text',
      text: asText(source.text),
      style: {
        bold: Boolean(inputStyle.bold),
        italic: Boolean(inputStyle.italic),
        underline: Boolean(inputStyle.underline),
        strikethrough: Boolean(inputStyle.strikethrough),
        fontSize: clamp(asNumber(inputStyle.fontSize, defaultTextStyle.fontSize), 12, 34),
        fontFamily,
        align,
        color: asText(inputStyle.color, ''),
        highlight: typeof inputStyle.highlight === 'string' && inputStyle.highlight ? inputStyle.highlight : null,
      },
    };
  }
  if (source.type === 'list') {
    const listSource = source as Partial<MemoListBlock>;
    return {
      ...normalizedLayout(source, fallbackY, { width: 92, height: 154 }),
      type: 'list',
      listStyle: listSource.listStyle === 'numbered' ? 'numbered' : 'bullet',
      items: normalizeListItems(listSource.items),
      style: listSource.style,
    };
  }
  if (source.type === 'table') {
    const tableSource = source as Partial<MemoTableBlock>;
    return {
      ...normalizedLayout(source, fallbackY, { width: 94, height: 196 }),
      type: 'table',
      rows: normalizeTableRows(tableSource.rows),
      hasHeader: tableSource.hasHeader !== false,
    };
  }
  if (source.type === 'image') {
    const imgSource = source as Partial<MemoImageBlock>;
    const sourceType = imgSource.source === 'camera' || imgSource.source === 'gallery' ? imgSource.source : 'placeholder';
    return {
      ...normalizedLayout(source, fallbackY, { width: 92, height: 220 }),
      type: 'image',
      uri: typeof imgSource.uri === 'string' && imgSource.uri ? imgSource.uri : null,
      caption: asText(imgSource.caption, sourceType === 'placeholder' ? 'Ruang gambar' : 'Gambar'),
      source: sourceType,
    };
  }
  if (source.type === 'video') {
    const vidSource = source as Partial<MemoVideoBlock>;
    const sourceType = vidSource.source === 'camera' || vidSource.source === 'gallery' ? vidSource.source : 'placeholder';
    return {
      ...normalizedLayout(source, fallbackY, { width: 92, height: 224 }),
      type: 'video',
      uri: typeof vidSource.uri === 'string' && vidSource.uri ? vidSource.uri : null,
      caption: asText(vidSource.caption, sourceType === 'placeholder' ? 'Ruang video' : 'Video'),
      durationMillis: clamp(asNumber(vidSource.durationMillis, 0), 0, 3 * 60 * 60 * 1000),
      source: sourceType,
    };
  }
  if (source.type === 'audio') {
    return {
      ...normalizedLayout(source, fallbackY, { width: 92, height: 122 }),
      type: 'audio',
      uri: typeof source.uri === 'string' && source.uri ? source.uri : null,
      label: asText(source.label, 'Rekaman suara'),
      durationMillis: clamp(asNumber(source.durationMillis, 0), 0, 60 * 60 * 1000),
    };
  }
  if (source.type === 'drawing') {
    return {
      ...normalizedLayout(source, fallbackY, { width: 92, height: 210 }),
      type: 'drawing',
      strokes: normalizeStrokes(source.strokes),
      color: asText(source.color, '#5A816A'),
      strokeWidth: clamp(asNumber(source.strokeWidth, 3), 1, 12),
    };
  }
  if (source.type === 'task') {
    return {
      ...normalizedLayout(source, fallbackY, { width: 92, height: 158 }),
      type: 'task',
      title: asText(source.title, 'Checklist'),
      items: normalizeChecklistItems(source.items),
    };
  }
  if (source.type === 'quote') {
    const qSource = source as Partial<MemoQuoteBlock>;
    return {
      ...normalizedLayout(source, fallbackY, { width: 92, height: 112 }),
      type: 'quote',
      text: asText(qSource.text),
      accentColor: typeof qSource.accentColor === 'string' ? qSource.accentColor : undefined,
    };
  }
  if (source.type === 'divider') {
    const dSource = source as Partial<MemoDividerBlock>;
    return {
      ...normalizedLayout(source, fallbackY, { width: 92, height: 52 }),
      type: 'divider',
      lineStyle: dSource.lineStyle === 'dashed' ? 'dashed' : 'solid',
    };
  }
  return null;
}

export function legacyMemoBlocks(excerpt: string, checklist: MemoChecklistItem[] = []): MemoBlock[] {
  const blocks: MemoBlock[] = [createTextBlock(excerpt || '')];
  const items = normalizeChecklistItems(checklist);
  if (items.length) blocks.push(createTaskBlock(items, 174));
  return blocks;
}

export function normalizeMemoBlocks(input: unknown, excerpt: string, checklist: MemoChecklistItem[] = []): MemoBlock[] {
  if (!Array.isArray(input) || input.length === 0) return legacyMemoBlocks(excerpt, checklist);
  const blocks = input.map((block, index) => normalizeMemoBlock(block, index)).filter((block): block is MemoBlock => Boolean(block));
  if (!blocks.length) blocks.push(createTextBlock(excerpt));
  if (!blocks.some((block) => block.type === 'task') && checklist.length) {
    blocks.push(createTaskBlock(checklist, Math.max(...blocks.map((block) => block.y + block.height), 16) + 16));
  }
  return blocks.slice(0, MAX_MEMO_BLOCKS);
}

export function checklistFromBlocks(blocks: MemoBlock[]): MemoChecklistItem[] {
  return blocks
    .filter((block): block is MemoTaskBlock => block.type === 'task')
    .flatMap((block) => block.items.map((item) => ({ ...item })));
}

export function memoExcerptFromBlocks(blocks: MemoBlock[], fallback = ''): string {
  const parts: string[] = [];
  for (const block of blocks) {
    if (block.type === 'text' && block.text.trim()) parts.push(block.text.trim());
    if (block.sideText && block.sideText.trim()) parts.push(block.sideText.trim());
    if (block.type === 'quote' && block.text.trim()) parts.push(`“${block.text.trim()}”`);
    if (block.type === 'list') {
      const listText = block.items.map((i) => i.text.trim()).filter(Boolean).join(' · ');
      if (listText) parts.push(listText);
    }
    if (block.type === 'table') {
      const flat = block.rows.flat().map((c) => c.trim()).filter(Boolean).slice(0, 6).join(' · ');
      if (flat) parts.push(flat);
    }
  }
  const joined = parts.join(' ').replace(/\s+/g, ' ').trim();
  if (joined) return joined.slice(0, 420);
  const image = blocks.find((block) => block.type === 'image');
  if (image?.caption) return image.caption;
  const video = blocks.find((block) => block.type === 'video');
  if (video?.caption) return `Video: ${video.caption}`;
  const audio = blocks.find((block) => block.type === 'audio');
  if (audio) return `Audio: ${audio.label}`;
  if (blocks.some((block) => block.type === 'drawing')) return 'Coretan visual';
  const task = blocks.find((block) => block.type === 'task');
  if (task) return task.items.map((item) => item.text).join(' · ').slice(0, 420);
  return fallback;
}

export function memoPlainTextExport(title: string, blocks: MemoBlock[]): string {
  const lines: string[] = [title, ''];
  for (const block of blocks) {
    if (block.type === 'text' && block.text.trim()) lines.push(block.text.trim(), '');
    else if (block.type === 'quote' && block.text.trim()) lines.push(`> ${block.text.trim()}`, '');
    else if (block.type === 'list') {
      block.items.forEach((item, idx) => {
        if (item.text.trim()) lines.push(block.listStyle === 'numbered' ? `${idx + 1}. ${item.text.trim()}` : `• ${item.text.trim()}`);
      });
      lines.push('');
    } else if (block.type === 'task') {
      if (block.title) lines.push(block.title);
      block.items.forEach((item) => lines.push(`[${item.completed ? 'x' : ' '}] ${item.text}`));
      lines.push('');
    } else if (block.type === 'table') {
      block.rows.forEach((row) => lines.push(`| ${row.join(' | ')} |`));
      lines.push('');
    } else if (block.type === 'divider') {
      lines.push('──────────', '');
    } else if (block.type === 'image') {
      lines.push(`[Foto: ${block.caption || 'Gambar'}]`, '');
    } else if (block.type === 'video') {
      lines.push(`[Video: ${block.caption || 'Video'}]`, '');
    } else if (block.type === 'audio') {
      lines.push(`[Audio: ${block.label || 'Catatan suara'}]`, '');
    }
  }
  return lines.join('\n').trim();
}

export function memoWordCount(blocks: MemoBlock[]): number {
  const text = memoPlainTextExport('', blocks);
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.length;
}

export function duplicateMemoBlocks(blocks: MemoBlock[]): MemoBlock[] {
  return blocks.map((block) => {
    const id = makeMemoBlockId(block.type);
    if (block.type === 'task') return { ...block, id, items: block.items.map((item) => ({ ...item, id: makeMemoBlockId('task') })) };
    if (block.type === 'list') return { ...block, id, items: block.items.map((item) => ({ ...item, id: makeMemoBlockId('li') })) };
    if (block.type === 'table') return { ...block, id, rows: block.rows.map((row) => [...row]) };
    if (block.type === 'drawing') return { ...block, id, strokes: block.strokes.map((stroke) => ({ ...stroke, id: makeMemoBlockId('stroke'), points: stroke.points.map((point) => ({ ...point })) })) };
    if (block.type === 'text') return { ...block, id, style: { ...block.style } };
    return { ...block, id };
  });
}

export type MemoTemplate = {
  id: string;
  labelId: string;
  labelEn: string;
  icon: 'file-text' | 'users' | 'sun' | 'book-open';
  titleId: string;
  titleEn: string;
  folder: string;
  build: (isEnglish: boolean) => MemoBlock[];
};

export const memoTemplates: MemoTemplate[] = [
  {
    id: 'meeting',
    labelId: 'Rapat',
    labelEn: 'Meeting',
    icon: 'users',
    titleId: 'Catatan Rapat',
    titleEn: 'Meeting Notes',
    folder: 'Pribadi',
    build: (en) => [
      createTextBlock(en ? 'Key discussion points and decisions' : 'Poin diskusi utama dan keputusan penting', 16, { bold: true, fontSize: 18 }),
      createListBlock('bullet', 164),
      createTableBlock(330),
      createTaskBlock([{ id: makeMemoBlockId('task'), text: en ? 'Follow up action item' : 'Tindak lanjut hasil rapat', completed: false }], 540),
    ],
  },
  {
    id: 'journal',
    labelId: 'Jurnal',
    labelEn: 'Journal',
    icon: 'sun',
    titleId: 'Jurnal Hari Ini',
    titleEn: 'Daily Journal',
    folder: 'Cerita',
    build: (en) => [
      createQuoteBlock(en ? 'One gentle thought to carry today…' : 'Satu kalimat tenang untuk hari ini…', 16),
      createTextBlock(en ? 'What went well today?' : 'Hal baik apa yang terjadi hari ini?', 140, { fontFamily: 'serif', fontSize: 17 }),
      createTaskBlock([{ id: makeMemoBlockId('task'), text: en ? 'One small intention for tomorrow' : 'Satu niat kecil untuk besok', completed: false }], 300),
    ],
  },
  {
    id: 'study',
    labelId: 'Belajar',
    labelEn: 'Study',
    icon: 'book-open',
    titleId: 'Ringkasan Materi',
    titleEn: 'Study Summary',
    folder: 'Ide',
    build: (en) => [
      createTextBlock(en ? 'Topic overview' : 'Ringkasan topik utama', 16, { bold: true, fontSize: 20 }),
      createTableBlock(170),
      createListBlock('numbered', 380),
    ],
  },
];
