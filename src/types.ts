export type Priority = 'high' | 'medium' | 'low';

export type Task = {
  id: string;
  title: string;
  folder: string;
  time: string;
  priority: Priority;
  completed: boolean;
};

export type MemoColor = 'sage' | 'cream' | 'peach' | 'lavender';

export type MemoChecklistItem = {
  id: string;
  text: string;
  completed: boolean;
};

export type MemoInput = {
  title: string;
  excerpt: string;
  folder: string;
  tags?: string[];
  pinned?: boolean;
  favorite?: boolean;
  archived?: boolean;
  color?: MemoColor;
  checklist?: MemoChecklistItem[];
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
  checklist: MemoChecklistItem[];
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
