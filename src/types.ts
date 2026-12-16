export type Priority = 'high' | 'medium' | 'low';

export type Task = {
  id: string;
  title: string;
  folder: string;
  time: string;
  priority: Priority;
  completed: boolean;
  /** Local YYYY-MM-DD date, or null when the task has no planned day. */
  dueDate: string | null;
  /** A short private note that adds useful context to a task. */
  notes: string;
};

export type TaskInput = Omit<Task, 'id' | 'completed'>;

export type MemoColor = 'sage' | 'cream' | 'peach' | 'lavender' | 'sky' | 'rose';
export type MemoEditorMode = 'document' | 'canvas';
export type MemoFontFamily = 'sans' | 'serif' | 'mono' | 'rounded';

export type MemoChecklistItem = {
  id: string;
  text: string;
  completed: boolean;
};

export type MemoListItem = {
  id: string;
  text: string;
};

/**
 * Memoa notes are composed from rich independent blocks that work seamlessly
 * in both Document mode (clean vertical note layout with adjustable element
 * sizes) and Canvas mode (freeform positioning & corner resize).
 */
export type MemoWrapMode = 'none' | 'left' | 'right';

export type MemoBlockLayout = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Word-style text wrap: 'left' puts element on left with text beside it on right; 'right' mirrors it. */
  wrap?: MemoWrapMode;
  /** Editable paragraph text displayed beside this element when wrap is 'left' or 'right'. */
  sideText?: string;
};

export type MemoTextStyle = {
  bold: boolean;
  italic: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  fontSize: number;
  fontFamily?: MemoFontFamily;
  align: 'left' | 'center' | 'right';
  color: string;
  highlight?: string | null;
};

export type MemoTextBlock = MemoBlockLayout & {
  type: 'text';
  text: string;
  style: MemoTextStyle;
};

export type MemoListBlock = MemoBlockLayout & {
  type: 'list';
  listStyle: 'bullet' | 'numbered';
  items: MemoListItem[];
  style?: Partial<MemoTextStyle>;
};

export type MemoTableBlock = MemoBlockLayout & {
  type: 'table';
  rows: string[][];
  hasHeader: boolean;
};

export type MemoImageBlock = MemoBlockLayout & {
  type: 'image';
  uri: string | null;
  caption: string;
  source: 'gallery' | 'camera' | 'placeholder';
};

export type MemoVideoBlock = MemoBlockLayout & {
  type: 'video';
  uri: string | null;
  caption: string;
  durationMillis: number;
  source: 'gallery' | 'camera' | 'placeholder';
};

export type MemoAudioBlock = MemoBlockLayout & {
  type: 'audio';
  uri: string | null;
  label: string;
  durationMillis: number;
};

export type MemoDrawingPoint = {
  x: number;
  y: number;
};

export type MemoDrawingStroke = {
  id: string;
  color: string;
  width: number;
  points: MemoDrawingPoint[];
};

export type MemoDrawingBlock = MemoBlockLayout & {
  type: 'drawing';
  strokes: MemoDrawingStroke[];
  color: string;
  strokeWidth?: number;
};

export type MemoTaskBlock = MemoBlockLayout & {
  type: 'task';
  title: string;
  items: MemoChecklistItem[];
};

export type MemoQuoteBlock = MemoBlockLayout & {
  type: 'quote';
  text: string;
  accentColor?: string;
};

export type MemoDividerBlock = MemoBlockLayout & {
  type: 'divider';
  lineStyle?: 'solid' | 'dashed';
};

export type MemoBlock =
  | MemoTextBlock
  | MemoListBlock
  | MemoTableBlock
  | MemoImageBlock
  | MemoVideoBlock
  | MemoAudioBlock
  | MemoDrawingBlock
  | MemoTaskBlock
  | MemoQuoteBlock
  | MemoDividerBlock;

export type MemoInput = {
  title: string;
  excerpt: string;
  folder: string;
  tags?: string[];
  pinned?: boolean;
  favorite?: boolean;
  archived?: boolean;
  color?: MemoColor;
  editorMode?: MemoEditorMode;
  checklist?: MemoChecklistItem[];
  blocks?: MemoBlock[];
  reminder?: string | null;
};

export type Memo = MemoInput & {
  id: string;
  createdAt: string;
  updatedAt: number;
  tags: string[];
  pinned: boolean;
  favorite: boolean;
  archived: boolean;
  color: MemoColor;
  editorMode: MemoEditorMode;
  checklist: MemoChecklistItem[];
  blocks: MemoBlock[];
  reminder: string | null;
};

export type MemoFolder = {
  id: string;
  name: string;
  color: MemoColor;
};

export type MemoSort = 'newest' | 'oldest' | 'title';

export type MemoPreferences = {
  sort: MemoSort;
  compact: boolean;
};

export type NotificationPreferences = {
  reminders: boolean;
  dailyReview: boolean;
  quietHours: boolean;
};

export type UserProfile = {
  name: string;
  email: string;
  initials: string;
};

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
