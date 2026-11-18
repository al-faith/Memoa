import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { priorityCopyKey, useMemoa } from '../context/MemoaContext';
import { Priority } from '../types';

const defaultFolders = ['Rumah', 'Kantor', 'Pribadi'];

export default function TaskForm() {
  const { type, id } = useLocalSearchParams<{ type?: string; id?: string }>();
  const isMemo = type === 'memo';
  const { tasks, memos, addTask, addMemo, updateTask, updateMemo, colors, t } = useMemoa();
  const existingTask = tasks.find((item) => item.id === id);
  const existingMemo = memos.find((item) => item.id === id);
  const isEditing = Boolean(id && (existingTask || existingMemo));
  const [title, setTitle] = useState(() => isMemo ? existingMemo?.title ?? '' : existingTask?.title ?? '');
  const [details, setDetails] = useState(() => isMemo ? existingMemo?.excerpt ?? '' : '');
  const [folder, setFolder] = useState(() => isMemo ? existingMemo?.folder ?? 'Pribadi' : existingTask?.folder ?? 'Rumah');
  const [time, setTime] = useState(() => existingTask?.time ?? '18.30');
  const [priority, setPriority] = useState<Priority>(() => existingTask?.priority ?? 'high');

  const folderOptions = useMemo(() => [...new Set([...defaultFolders, ...tasks.map((task) => task.folder), ...memos.map((memo) => memo.folder)])], [tasks, memos]);
  const save = () => {
    if (!title.trim()) {
      Alert.alert(t('titleMissing'), isMemo ? t('enterMemo') : t('enterTask'));
      return;
    }
    if (isMemo) {
      const data = { title: title.trim(), excerpt: details.trim() || t('defaultMemo'), folder: folder.trim() || 'Pribadi' };
      if (existingMemo) updateMemo(existingMemo.id, data); else addMemo(data);
    } else {
      const data = { title: title.trim(), folder: folder.trim() || t('general'), time: time.trim() || t('today'), priority };
      if (existingTask) updateTask(existingTask.id, data); else addTask(data);
    }
    router.back();
  };

  const titleText = isEditing ? (isMemo ? t('editMemo') : t('editTask')) : (isMemo ? t('addMemo') : t('addTask'));
  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['bottom']}>
    <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.select({ ios: 'padding', default: undefined })}>
      <View style={[styles.handle, { backgroundColor: colors.border }]} />
      <View style={styles.headingRow}><Text style={[styles.title, { color: colors.text }]}>{titleText}</Text><Pressable onPress={() => router.back()} style={[styles.close, { borderColor: colors.border }]}><Feather name="x" size={18} color={colors.text} /></Pressable></View>
      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Label text={isMemo ? t('memoTitle') : t('taskName')} colors={colors} />
        <TextInput autoFocus value={title} onChangeText={setTitle} placeholder={isMemo ? t('placeMemo') : t('placeTask')} placeholderTextColor={colors.muted} style={[styles.input, { color: colors.text, borderColor: colors.primary, backgroundColor: colors.input }]} />
        <Label text={t('folder')} colors={colors} /><View style={styles.folderRow}>{folderOptions.map((folderOption) => <Pressable key={folderOption} onPress={() => setFolder(folderOption)} style={[styles.folderPill, { borderColor: colors.border }, folder === folderOption && { backgroundColor: colors.primary, borderColor: colors.primary }]}><Text style={[styles.folderText, { color: colors.text }, folder === folderOption && { color: colors.onPrimary }]}>{folderOption}</Text></Pressable>)}</View><TextInput value={folder} onChangeText={setFolder} placeholder={t('placeFolder')} placeholderTextColor={colors.muted} style={[styles.folderInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} />
        {isMemo ? <><Label text={t('memoContent')} colors={colors} /><TextInput value={details} onChangeText={setDetails} placeholder={t('placeMemoBody')} placeholderTextColor={colors.muted} multiline style={[styles.input, styles.memoInput, { color: colors.text, borderColor: colors.primary, backgroundColor: colors.input }]} /></> : <><Label text={t('priority')} colors={colors} /><View style={styles.priorityRow}>{(['high', 'medium', 'low'] as Priority[]).map((item) => <Pressable key={item} onPress={() => setPriority(item)} style={[styles.priority, { borderColor: colors.primary }, priority === item && { backgroundColor: colors.primary }]}><Text style={[styles.priorityText, { color: colors.text }, priority === item && { color: colors.onPrimary }]}>{t(priorityCopyKey[item])}</Text></Pressable>)}</View><Label text={t('time')} colors={colors} /><TextInput value={time} onChangeText={setTime} placeholder={t('placeTime')} placeholderTextColor={colors.muted} keyboardType="numbers-and-punctuation" style={[styles.timeInput, { color: colors.text, borderColor: colors.primary, backgroundColor: colors.input }]} /></>}
      </ScrollView>
      <View style={styles.footer}><Pressable onPress={() => router.back()} style={styles.cancel}><Text style={[styles.cancelText, { color: colors.text }]}>{t('cancel')}</Text></Pressable><Pressable onPress={save} style={[styles.save, { backgroundColor: colors.primary }]}><Text style={[styles.saveText, { color: colors.onPrimary }]}>{t('save')}</Text></Pressable></View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

function Label({ text, colors }: { text: string; colors: ReturnType<typeof useMemoa>['colors'] }) { return <Text style={[styles.label, { color: colors.text }]}>{text}</Text>; }

const styles = StyleSheet.create({
  page: { flex: 1, borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden' }, keyboard: { flex: 1 }, handle: { width: 41, height: 5, borderRadius: 4, alignSelf: 'center', marginTop: 11, marginBottom: 13 }, headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 28, marginBottom: 12 }, title: { fontSize: 25, fontWeight: '800' }, close: { height: 34, width: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, form: { paddingHorizontal: 28, paddingBottom: 14 }, label: { fontSize: 15, fontWeight: '800', marginBottom: 8, marginTop: 5 }, input: { minHeight: 45, borderWidth: 1.2, borderRadius: 14, paddingHorizontal: 17, fontSize: 14, marginBottom: 15 }, memoInput: { minHeight: 106, paddingTop: 14, textAlignVertical: 'top' }, folderRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }, folderPill: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 13, paddingVertical: 7 }, folderText: { fontSize: 11, fontWeight: '700' }, folderInput: { height: 41, borderRadius: 13, borderWidth: 1, paddingHorizontal: 14, fontSize: 13, marginBottom: 14 }, priorityRow: { flexDirection: 'row', gap: 9, marginBottom: 17 }, priority: { borderWidth: 1, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16 }, priorityText: { fontSize: 11, fontWeight: '700' }, timeInput: { width: 138, height: 42, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, fontSize: 13 }, footer: { height: 66, paddingHorizontal: 28, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, cancel: { height: 44, paddingHorizontal: 18, justifyContent: 'center' }, cancelText: { fontWeight: '700' }, save: { width: 96, height: 44, borderRadius: 23, alignItems: 'center', justifyContent: 'center' }, saveText: { fontWeight: '800' },
});
