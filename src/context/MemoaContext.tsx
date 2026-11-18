import AsyncStorage from '@react-native-async-storage/async-storage';
import { PropsWithChildren, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useColorScheme } from 'react-native';
import { AppToast } from '../components/AppToast';
import { copy, type CopyKey } from '../i18n';
import { darkColors, lightColors } from '../theme/tokens';
import { Memo, MemoChecklistItem, MemoColor, MemoFolder, MemoInput, MemoPreferences, NotificationPreferences, Priority, Task, TaskInput, UserProfile } from '../types';
import { isValidTaskDate, normalizeTaskTime, taskDateKey } from '../utils/task';

const STORAGE_KEY = '@memoa:v2';

export type ThemePreference = 'light' | 'dark' | 'system';
export type AppLanguage = 'id' | 'en';

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const colorCycle: MemoColor[] = ['sage', 'cream', 'peach', 'lavender'];
const defaultMemoPreferences: MemoPreferences = { sort: 'newest', compact: false };
const defaultNotificationPreferences: NotificationPreferences = { reminders: true, dailyReview: false, quietHours: false };
const defaultProfile: UserProfile = { name: 'Fattan', email: 'fattan@gmail.com', initials: 'F' };
const defaultFolders: MemoFolder[] = [
  { id: 'folder-private', name: 'Pribadi', color: 'sage' },
  { id: 'folder-ideas', name: 'Ide', color: 'peach' },
  { id: 'folder-stories', name: 'Cerita', color: 'lavender' },
];

const starterTasks: Task[] = [
  { id: '1', title: 'Makan malam bersama pasangan', folder: 'Rumah', time: '18.30', priority: 'high', completed: false, dueDate: taskDateKey(), notes: 'Pilih tempat makan sebelum sore.' },
  { id: '2', title: 'Gaji karyawan dan memberikan bonus', folder: 'Kantor', time: '11.00', priority: 'medium', completed: false, dueDate: taskDateKey(), notes: 'Cek rekap dan persetujuan akhir.' },
  { id: '3', title: 'Olahraga pagi dan workout di GYM. dan membuat sarapan untuk adik', folder: 'Rumah', time: '06.00', priority: 'low', completed: false, dueDate: taskDateKey(1), notes: '' },
];

const starterMemos: Memo[] = [
  {
    id: '1',
    title: 'Cerita kancil yang dimakan seorang buaya',
    excerpt: 'Cerita kancil yang dimakan seorang buaya, cerita malam ini datang kepada kancil yang sedang memakan seekor rusa di tengah sungai. lalu buaya tiba2...',
    folder: 'Cerita',
    createdAt: '2 jam lalu',
    updatedAt: Date.now() - 2 * 60 * 60 * 1000,
    tags: ['Cerita', 'Draft'],
    pinned: true,
    favorite: false,
    archived: false,
    color: 'lavender',
    reminder: null,
    checklist: [
      { id: 'starter-check-1', text: 'Rapikan pembuka cerita', completed: true },
      { id: 'starter-check-2', text: 'Lanjutkan bagian sungai', completed: false },
    ],
  },
];

type PersistedState = {
  tasks?: (Partial<Task> & Pick<Task, 'id' | 'title'>)[];
  memos?: (Partial<Memo> & Pick<Memo, 'id' | 'title' | 'excerpt'>)[];
  folders?: MemoFolder[];
  themePreference?: ThemePreference;
  language?: AppLanguage;
  profile?: UserProfile;
  memoPreferences?: Partial<MemoPreferences>;
  notificationPreferences?: Partial<NotificationPreferences>;
  hasOnboarded?: boolean;
  isSignedIn?: boolean;
};

type MemoaStore = {
  tasks: Task[];
  memos: Memo[];
  folders: MemoFolder[];
  profile: UserProfile;
  memoPreferences: MemoPreferences;
  notificationPreferences: NotificationPreferences;
  isReady: boolean;
  hasOnboarded: boolean;
  isSignedIn: boolean;
  isDark: boolean;
  colors: typeof lightColors;
  themePreference: ThemePreference;
  language: AppLanguage;
  t: (key: CopyKey) => string;
  addTask: (task: TaskInput) => void;
  updateTask: (id: string, task: TaskInput) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  addMemo: (memo: MemoInput) => void;
  updateMemo: (id: string, memo: MemoInput) => void;
  deleteMemo: (id: string) => void;
  toggleMemoPin: (id: string) => void;
  toggleMemoFavorite: (id: string) => void;
  toggleMemoArchive: (id: string) => void;
  toggleChecklistItem: (memoId: string, itemId: string) => void;
  duplicateMemo: (id: string) => void;
  addFolder: (name: string, color?: MemoColor) => boolean;
  renameFolder: (id: string, name: string) => boolean;
  deleteFolder: (id: string) => void;
  updateProfile: (profile: Partial<UserProfile>) => void;
  updateMemoPreferences: (preferences: Partial<MemoPreferences>) => void;
  updateNotificationPreferences: (preferences: Partial<NotificationPreferences>) => void;
  restoreDemoData: () => void;
  clearLocalData: () => void;
  setThemePreference: (theme: ThemePreference) => void;
  setLanguage: (language: AppLanguage) => void;
  completeOnboarding: () => void;
  signIn: () => void;
  signOut: () => void;
  notify: (message: string) => void;
};

const MemoaContext = createContext<MemoaStore | null>(null);

function normalizeTask(input: Partial<Task> & Pick<Task, 'id' | 'title'>): Task {
  const time = normalizeTaskTime(input.time ?? '') ?? '09.00';
  const priority: Priority = input.priority === 'high' || input.priority === 'low' || input.priority === 'medium'
    ? input.priority
    : 'medium';
  return {
    id: input.id,
    title: input.title.trim(),
    folder: input.folder?.trim() || 'Pribadi',
    time,
    priority,
    completed: Boolean(input.completed),
    dueDate: isValidTaskDate(input.dueDate) ? input.dueDate : null,
    notes: input.notes?.trim() || '',
  };
}

function normalizeMemo(input: Partial<Memo> & Pick<Memo, 'id' | 'title' | 'excerpt'>): Memo {
  return {
    id: input.id,
    title: input.title,
    excerpt: input.excerpt,
    folder: input.folder || 'Pribadi',
    createdAt: input.createdAt || 'Baru saja',
    updatedAt: input.updatedAt || Date.now(),
    tags: Array.isArray(input.tags) ? input.tags.filter(Boolean).slice(0, 8) : [],
    pinned: Boolean(input.pinned),
    favorite: Boolean(input.favorite),
    archived: Boolean(input.archived),
    color: input.color || 'sage',
    checklist: Array.isArray(input.checklist)
      ? input.checklist.filter((item): item is MemoChecklistItem => Boolean(item?.text)).map((item) => ({ id: item.id || makeId(), text: item.text, completed: Boolean(item.completed) }))
      : [],
    reminder: input.reminder === 'Besok' ? 'tomorrow' : input.reminder === 'Minggu ini' ? 'week' : input.reminder || null,
  };
}

function demoMemos() {
  return starterMemos.map((memo) => normalizeMemo({ ...memo, id: `demo-${makeId()}` }));
}

export function MemoaProvider({ children }: PropsWithChildren) {
  const deviceScheme = useColorScheme();
  const [tasks, setTasks] = useState<Task[]>(starterTasks);
  const [memos, setMemos] = useState<Memo[]>(starterMemos);
  const [folders, setFolders] = useState<MemoFolder[]>(defaultFolders);
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [memoPreferences, setMemoPreferences] = useState<MemoPreferences>(defaultMemoPreferences);
  const [notificationPreferences, setNotificationPreferences] = useState<NotificationPreferences>(defaultNotificationPreferences);
  const [themePreference, setThemePreference] = useState<ThemePreference>('light');
  const [language, setLanguage] = useState<AppLanguage>('id');
  const [hasOnboarded, setHasOnboarded] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isDark = themePreference === 'system' ? deviceScheme === 'dark' : themePreference === 'dark';
  const colors = isDark ? darkColors : lightColors;
  const t = useCallback((key: CopyKey) => copy(language, key), [language]);

  useEffect(() => {
    async function restore() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw) as PersistedState;
        if (Array.isArray(saved.tasks)) setTasks(saved.tasks.map(normalizeTask).filter((task) => Boolean(task.title)));
        const restoredMemos = Array.isArray(saved.memos) ? saved.memos.map(normalizeMemo) : null;
        if (restoredMemos) setMemos(restoredMemos);
        const restoredFolders = Array.isArray(saved.folders) && saved.folders.length
          ? saved.folders.filter((folder) => folder?.id && folder?.name).map((folder) => ({ ...folder, color: folder.color || 'sage' }))
          : defaultFolders;
        const memoFolderNames = (restoredMemos ?? starterMemos).map((memo) => memo.folder).filter(Boolean);
        const missingFolders = [...new Set(memoFolderNames)].filter((name) => !restoredFolders.some((folder) => folder.name.toLowerCase() === name.toLowerCase()));
        setFolders([...restoredFolders, ...missingFolders.map((name, index) => ({ id: `restored-${index}-${makeId()}`, name, color: colorCycle[index % colorCycle.length] }))]);
        if (saved.themePreference) setThemePreference(saved.themePreference);
        if (saved.language) setLanguage(saved.language);
        if (saved.profile?.name || saved.profile?.email) setProfile({ ...defaultProfile, ...saved.profile, initials: (saved.profile.initials || saved.profile.name || defaultProfile.name).slice(0, 2).toUpperCase() });
        if (saved.memoPreferences) setMemoPreferences({ ...defaultMemoPreferences, ...saved.memoPreferences });
        if (saved.notificationPreferences) setNotificationPreferences({ ...defaultNotificationPreferences, ...saved.notificationPreferences });
        // Older Memoa data predates the local session flags. Treat it as a returning demo user
        // so an update does not unexpectedly send an existing user back through onboarding.
        setHasOnboarded(typeof saved.hasOnboarded === 'boolean' ? saved.hasOnboarded : true);
        setIsSignedIn(typeof saved.isSignedIn === 'boolean' ? saved.isSignedIn : true);
      } catch {
        // Starter data remains available if local storage cannot be read.
      } finally {
        setIsReady(true);
      }
    }
    restore();
    return () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); };
  }, []);

  useEffect(() => {
    if (!isReady) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ tasks, memos, folders, profile, memoPreferences, notificationPreferences, themePreference, language, hasOnboarded, isSignedIn })).catch(() => undefined);
  }, [tasks, memos, folders, profile, memoPreferences, notificationPreferences, themePreference, language, hasOnboarded, isSignedIn, isReady]);

  const notify = useCallback((message: string) => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    setNotice(message);
    noticeTimer.current = setTimeout(() => setNotice(null), 2400);
  }, []);

  const updateMemoItem = useCallback((id: string, patch: Partial<MemoInput>) => {
    setMemos((items) => items.map((item) => item.id === id ? normalizeMemo({ ...item, ...patch, updatedAt: Date.now() }) : item));
  }, []);

  const value = useMemo<MemoaStore>(() => ({
    tasks,
    memos,
    folders,
    profile,
    memoPreferences,
    notificationPreferences,
    isReady,
    hasOnboarded,
    isSignedIn,
    isDark,
    colors,
    themePreference,
    language,
    t,
    addTask: (task) => {
      setTasks((items) => [normalizeTask({ ...task, id: makeId(), completed: false }), ...items]);
      notify(t('newTask'));
    },
    updateTask: (id, task) => {
      setTasks((items) => items.map((item) => item.id === id ? normalizeTask({ ...item, ...task }) : item));
      notify(t('taskUpdated'));
    },
    deleteTask: (id) => {
      setTasks((items) => items.filter((item) => item.id !== id));
      notify(t('taskDeleted'));
    },
    toggleTask: (id) => setTasks((items) => items.map((item) => item.id === id ? { ...item, completed: !item.completed } : item)),
    addMemo: (memo) => {
      const item = normalizeMemo({ ...memo, id: makeId(), createdAt: language === 'en' ? 'Just now' : 'Baru saja', updatedAt: Date.now() });
      setMemos((items) => [item, ...items]);
      if (!folders.some((folder) => folder.name.toLowerCase() === item.folder.toLowerCase())) {
        setFolders((items) => [...items, { id: makeId(), name: item.folder, color: colorCycle[items.length % colorCycle.length] }]);
      }
      notify(t('newMemo'));
    },
    updateMemo: (id, memo) => {
      updateMemoItem(id, memo);
      if (!folders.some((folder) => folder.name.toLowerCase() === memo.folder.toLowerCase())) {
        setFolders((items) => [...items, { id: makeId(), name: memo.folder, color: colorCycle[items.length % colorCycle.length] }]);
      }
      notify(t('memoUpdated'));
    },
    deleteMemo: (id) => {
      setMemos((items) => items.filter((item) => item.id !== id));
      notify(t('memoDeleted'));
    },
    toggleMemoPin: (id) => {
      const memo = memos.find((item) => item.id === id);
      if (!memo) return;
      updateMemoItem(id, { pinned: !memo.pinned });
      notify(memo.pinned ? (language === 'en' ? 'Pin removed' : 'Pin dilepas') : (language === 'en' ? 'Memo pinned' : 'Memo disematkan'));
    },
    toggleMemoFavorite: (id) => {
      const memo = memos.find((item) => item.id === id);
      if (!memo) return;
      updateMemoItem(id, { favorite: !memo.favorite });
      notify(memo.favorite ? (language === 'en' ? 'Removed from favorites' : 'Dihapus dari favorit') : (language === 'en' ? 'Added to favorites' : 'Ditambah ke favorit'));
    },
    toggleMemoArchive: (id) => {
      const memo = memos.find((item) => item.id === id);
      if (!memo) return;
      updateMemoItem(id, { archived: !memo.archived });
      notify(memo.archived ? (language === 'en' ? 'Memo restored' : 'Memo dipulihkan') : (language === 'en' ? 'Memo archived' : 'Memo diarsipkan'));
    },
    toggleChecklistItem: (memoId, itemId) => {
      const memo = memos.find((item) => item.id === memoId);
      if (!memo) return;
      updateMemoItem(memoId, { checklist: memo.checklist.map((item) => item.id === itemId ? { ...item, completed: !item.completed } : item) });
    },
    duplicateMemo: (id) => {
      const memo = memos.find((item) => item.id === id);
      if (!memo) return;
      const suffix = language === 'en' ? ' (copy)' : ' (salinan)';
      const duplicate = normalizeMemo({ ...memo, id: makeId(), title: `${memo.title}${suffix}`, createdAt: language === 'en' ? 'Just now' : 'Baru saja', updatedAt: Date.now(), pinned: false, archived: false, checklist: memo.checklist.map((item) => ({ ...item, id: makeId() })) });
      setMemos((items) => [duplicate, ...items]);
      notify(language === 'en' ? 'Memo duplicated' : 'Memo diduplikasi');
    },
    addFolder: (name, color = 'sage') => {
      const cleanName = name.trim();
      if (!cleanName || folders.some((folder) => folder.name.toLowerCase() === cleanName.toLowerCase())) return false;
      setFolders((items) => [...items, { id: makeId(), name: cleanName, color }]);
      notify(language === 'en' ? 'Folder created' : 'Folder dibuat');
      return true;
    },
    renameFolder: (id, name) => {
      const cleanName = name.trim();
      const current = folders.find((folder) => folder.id === id);
      if (!current || !cleanName || folders.some((folder) => folder.id !== id && folder.name.toLowerCase() === cleanName.toLowerCase())) return false;
      setFolders((items) => items.map((folder) => folder.id === id ? { ...folder, name: cleanName } : folder));
      setMemos((items) => items.map((memo) => memo.folder === current.name ? { ...memo, folder: cleanName, updatedAt: Date.now() } : memo));
      notify(language === 'en' ? 'Folder renamed' : 'Folder diubah');
      return true;
    },
    deleteFolder: (id) => {
      const current = folders.find((folder) => folder.id === id);
      if (!current) return;
      const fallback = current.name === 'Pribadi' ? 'Umum' : 'Pribadi';
      setFolders((items) => {
        const next = items.filter((folder) => folder.id !== id);
        return next.some((folder) => folder.name === fallback) ? next : [...next, { id: makeId(), name: fallback, color: 'sage' }];
      });
      setMemos((items) => items.map((memo) => memo.folder === current.name ? { ...memo, folder: fallback, updatedAt: Date.now() } : memo));
      notify(language === 'en' ? 'Folder deleted' : 'Folder dihapus');
    },
    updateProfile: (nextProfile) => {
      setProfile((current) => {
        const name = nextProfile.name?.trim() || current.name;
        return { ...current, ...nextProfile, name, initials: (nextProfile.initials?.trim() || name || current.initials).slice(0, 2).toUpperCase() };
      });
      notify(language === 'en' ? 'Profile saved' : 'Profil disimpan');
    },
    updateMemoPreferences: (preferences) => setMemoPreferences((current) => ({ ...current, ...preferences })),
    updateNotificationPreferences: (preferences) => setNotificationPreferences((current) => ({ ...current, ...preferences })),
    restoreDemoData: () => {
      setTasks(starterTasks.map((task) => ({ ...task, id: `demo-${makeId()}` })));
      setMemos(demoMemos());
      setFolders(defaultFolders);
      notify(language === 'en' ? 'Demo data restored' : 'Data demo dipulihkan');
    },
    clearLocalData: () => {
      setTasks([]);
      setMemos([]);
      setFolders(defaultFolders);
      setProfile(defaultProfile);
      setMemoPreferences(defaultMemoPreferences);
      setNotificationPreferences(defaultNotificationPreferences);
      notify(language === 'en' ? 'Local notes and tasks cleared' : 'Catatan dan tugas lokal dihapus');
    },
    setThemePreference,
    setLanguage,
    completeOnboarding: () => setHasOnboarded(true),
    signIn: () => {
      setHasOnboarded(true);
      setIsSignedIn(true);
    },
    signOut: () => setIsSignedIn(false),
    notify,
  }), [tasks, memos, folders, profile, memoPreferences, notificationPreferences, isReady, hasOnboarded, isSignedIn, isDark, colors, themePreference, language, notify, t, updateMemoItem]);

  return <MemoaContext.Provider value={value}>{children}<AppToast message={notice} colors={colors} /></MemoaContext.Provider>;
}

export function useMemoa() {
  const context = useContext(MemoaContext);
  if (!context) throw new Error('useMemoa must be used within MemoaProvider');
  return context;
}

export const priorityLabel: Record<Priority, string> = { high: 'Tinggi', medium: 'Menengah', low: 'Rendah' };
export const priorityCopyKey: Record<Priority, CopyKey> = { high: 'high', medium: 'medium', low: 'low' };
