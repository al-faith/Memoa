import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { priorityCopyKey, useMemoa } from '../context/MemoaContext';
import { Priority } from '../types';
import { showAlert } from '../utils/alert';
import { formatTaskDate, normalizeTaskTime, taskDateKey } from '../utils/task';

const defaultFolders = ['Rumah', 'Kantor', 'Pribadi'];

export default function TaskForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { colors, isReady } = useMemoa();

  if (!isReady) return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top', 'bottom']} />;
  return <TaskFormEditor key={id ?? 'new'} id={id} />;
}

function TaskFormEditor({ id }: { id?: string }) {
  const { tasks, addTask, updateTask, colors, language, t } = useMemoa();
  const existing = tasks.find((task) => task.id === id);
  const l = (indonesian: string, english: string) => language === 'en' ? english : indonesian;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [folder, setFolder] = useState(existing?.folder ?? 'Pribadi');
  const [time, setTime] = useState(existing?.time ?? '09.00');
  const [priority, setPriority] = useState<Priority>(existing?.priority ?? 'medium');
  const initialDueDate = existing ? existing.dueDate : taskDateKey();
  const [dueDate, setDueDate] = useState<string | null>(initialDueDate);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const initialSnapshotRef = useRef(
    JSON.stringify({
      title: existing?.title ?? '',
      folder: existing?.folder ?? 'Pribadi',
      time: existing?.time ?? '09.00',
      priority: existing?.priority ?? 'medium',
      dueDate: initialDueDate,
      notes: existing?.notes ?? '',
    }),
  );
  const closeRef = useRef<() => void>(() => undefined);
  const isDirty = () =>
    JSON.stringify({ title, folder, time, priority, dueDate, notes }) !== initialSnapshotRef.current;
  const handleClose = () => {
    if (!isDirty()) {
      router.back();
      return;
    }
    showAlert(
      l('Buang perubahan?', 'Discard changes?'),
      l('Perubahan tugas yang belum disimpan akan hilang.', 'Your unsaved task changes will be lost.'),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: l('Buang', 'Discard'), style: 'destructive', onPress: () => router.back() },
      ],
    );
  };
  useEffect(() => {
    closeRef.current = handleClose;
  });

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      closeRef.current();
      return true;
    });
    return () => subscription.remove();
  }, []);

  const folderOptions = useMemo(() => [...new Set([...defaultFolders, ...tasks.map((task) => task.folder), folder].filter(Boolean))], [tasks, folder]);
  const baseDateOptions = [
    { value: taskDateKey(), label: l('Hari ini', 'Today') },
    { value: taskDateKey(1), label: l('Besok', 'Tomorrow') },
    { value: taskDateKey(3), label: l('3 hari lagi', 'In 3 days') },
    { value: null, label: l('Tanpa tanggal', 'No date') },
  ];
  const dateOptions = (
    dueDate && !baseDateOptions.some((option) => option.value === dueDate)
      ? [{ value: dueDate, label: formatTaskDate(dueDate, language) }, ...baseDateOptions]
      : baseDateOptions
  );

  const save = () => {
    if (!title.trim()) {
      showAlert(t('titleMissing'), t('enterTask'));
      return;
    }
    const normalizedTime = normalizeTaskTime(time);
    if (!normalizedTime) {
      showAlert(l('Waktu belum tepat', 'Check the time'), l('Gunakan format jam seperti 09.00 atau 18.30.', 'Use a time such as 09.00 or 18.30.'));
      return;
    }

    const data = {
      title: title.trim(),
      folder: folder.trim() || t('general'),
      time: normalizedTime,
      priority,
      dueDate,
      notes: notes.trim(),
    };
    if (existing) updateTask(existing.id, data); else addTask(data);
    router.back();
  };

  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
    <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.select({ ios: 'padding', default: undefined })}>
      <View style={[styles.handle, { backgroundColor: colors.border }]} />
      <View style={styles.headingRow}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>{existing ? t('editTask') : t('addTask')}</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>{l('Satu langkah kecil untuk harimu.', 'One small step for your day.')}</Text>
        </View>
        <Pressable onPress={handleClose} style={[styles.close, { borderColor: colors.border }]} accessibilityRole="button" accessibilityLabel={t('cancel')}><Feather name="x" size={18} color={colors.text} /></Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Label text={t('taskName')} colors={colors} />
        <TextInput autoFocus value={title} onChangeText={setTitle} placeholder={t('placeTask')} placeholderTextColor={colors.muted} returnKeyType="next" style={[styles.input, { color: colors.text, borderColor: colors.primary, backgroundColor: colors.input }]} accessibilityLabel={t('taskName')} />

        <Label text={t('folder')} colors={colors} />
        <View style={styles.folderRow}>{folderOptions.map((folderOption) => <Pressable key={folderOption} onPress={() => setFolder(folderOption)} style={[styles.folderPill, { borderColor: colors.border }, folder === folderOption && { backgroundColor: colors.primary, borderColor: colors.primary }]} accessibilityRole="button" accessibilityState={{ selected: folder === folderOption }}><Text style={[styles.folderText, { color: colors.text }, folder === folderOption && { color: colors.onPrimary }]}>{folderOption}</Text></Pressable>)}</View>
        <TextInput value={folder} onChangeText={setFolder} placeholder={t('placeFolder')} placeholderTextColor={colors.muted} style={[styles.folderInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} accessibilityLabel={l('Folder kustom', 'Custom folder')} />

        <Label text={t('priority')} colors={colors} />
        <View style={styles.priorityRow}>{(['high', 'medium', 'low'] as Priority[]).map((item) => <Pressable key={item} onPress={() => setPriority(item)} style={[styles.priority, { borderColor: colors.primary }, priority === item && { backgroundColor: colors.primary }]} accessibilityRole="button" accessibilityState={{ selected: priority === item }}><Text style={[styles.priorityText, { color: colors.text }, priority === item && { color: colors.onPrimary }]}>{t(priorityCopyKey[item])}</Text></Pressable>)}</View>

        <Label text={l('Jadwal', 'Schedule')} colors={colors} />
        <View style={styles.dateRow}>{dateOptions.map((option) => <Pressable key={option.value ?? 'none'} onPress={() => setDueDate(option.value)} style={[styles.datePill, { borderColor: colors.border }, dueDate === option.value && { backgroundColor: colors.tag, borderColor: colors.primary }]} accessibilityRole="button" accessibilityState={{ selected: dueDate === option.value }}><Text style={[styles.dateText, { color: colors.text }, dueDate === option.value && { color: colors.primary }]}>{option.label}</Text></Pressable>)}</View>
        <View style={styles.timeRow}><View style={[styles.timeIcon, { backgroundColor: colors.tag }]}><Feather name="clock" size={16} color={colors.primary} /></View><TextInput value={time} onChangeText={setTime} placeholder={t('placeTime')} placeholderTextColor={colors.muted} keyboardType="numbers-and-punctuation" maxLength={5} style={[styles.timeInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} accessibilityLabel={t('time')} /></View>

        <Label text={l('Catatan kecil', 'Small note')} colors={colors} optional />
        <TextInput value={notes} onChangeText={setNotes} placeholder={l('Tambahkan konteks agar tugas lebih jelas.', 'Add context to make this task clearer.')} placeholderTextColor={colors.muted} multiline textAlignVertical="top" style={[styles.input, styles.notesInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} accessibilityLabel={l('Catatan tugas', 'Task note')} />
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
        <Pressable onPress={handleClose} style={styles.cancel} accessibilityRole="button"><Text style={[styles.cancelText, { color: colors.text }]}>{t('cancel')}</Text></Pressable>
        <Pressable onPress={save} style={[styles.save, { backgroundColor: colors.primary }]} accessibilityRole="button"><Text style={[styles.saveText, { color: colors.onPrimary }]}>{t('save')}</Text></Pressable>
      </View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

function Label({ text, colors, optional = false }: { text: string; colors: ReturnType<typeof useMemoa>['colors']; optional?: boolean }) {
  return <View style={styles.labelRow}><Text style={[styles.label, { color: colors.text }]}>{text}</Text>{optional && <Text style={[styles.optional, { color: colors.muted }]}>(opsional)</Text>}</View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden' },
  keyboard: { flex: 1 },
  handle: { width: 41, height: 5, borderRadius: 4, alignSelf: 'center', marginTop: 11, marginBottom: 13 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 28, marginBottom: 14 },
  title: { fontSize: 25, fontWeight: '800' },
  subtitle: { fontSize: 11, fontWeight: '600', marginTop: 3 },
  close: { height: 36, width: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  form: { paddingHorizontal: 28, paddingBottom: 20 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 8, marginTop: 5 },
  label: { fontSize: 15, fontWeight: '800' },
  optional: { fontSize: 10, fontWeight: '600' },
  input: { minHeight: 47, borderWidth: 1.2, borderRadius: 15, paddingHorizontal: 17, fontSize: 14, marginBottom: 16 },
  folderRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  folderPill: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 13, paddingVertical: 7 },
  folderText: { fontSize: 11, fontWeight: '700' },
  folderInput: { height: 43, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 13, marginBottom: 15 },
  priorityRow: { flexDirection: 'row', gap: 9, marginBottom: 17 },
  priority: { borderWidth: 1, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 16 },
  priorityText: { fontSize: 11, fontWeight: '800' },
  dateRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  datePill: { minHeight: 34, borderWidth: 1, borderRadius: 17, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  dateText: { fontSize: 11, fontWeight: '800' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 16 },
  timeIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  timeInput: { width: 140, height: 42, borderWidth: 1, borderRadius: 14, paddingHorizontal: 15, fontSize: 13, fontWeight: '700' },
  notesInput: { minHeight: 88, paddingTop: 13, textAlignVertical: 'top' },
  footer: { minHeight: 70, borderTopWidth: 1, paddingHorizontal: 28, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cancel: { height: 44, paddingHorizontal: 18, justifyContent: 'center' },
  cancelText: { fontWeight: '800', fontSize: 13 },
  save: { width: 100, height: 44, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontWeight: '800', fontSize: 13 },
});
