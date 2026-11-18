import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMemoa } from '../context/MemoaContext';
import { MemoChecklistItem, MemoColor } from '../types';

const colorOptions: { value: MemoColor; id: string; en: string; swatch: string }[] = [
  { value: 'sage', id: 'Hijau', en: 'Sage', swatch: '#719780' },
  { value: 'cream', id: 'Krem', en: 'Cream', swatch: '#D6C49B' },
  { value: 'peach', id: 'Persik', en: 'Peach', swatch: '#D98E68' },
  { value: 'lavender', id: 'Ungu', en: 'Lavender', swatch: '#9E8AB7' },
];

const reminderOptions = [
  { value: null, id: 'Tidak ada', en: 'None' },
  { value: 'tomorrow', id: 'Besok', en: 'Tomorrow' },
  { value: 'week', id: 'Minggu ini', en: 'This week' },
];

const makeChecklistId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export default function MemoForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { colors, isReady, language } = useMemoa();
  if (!isReady) return <LoadingMemoForm colors={colors} language={language} />;
  return <MemoFormEditor key={id ?? 'new'} id={id} />;
}

function MemoFormEditor({ id }: { id?: string }) {
  const { memos, folders, addMemo, updateMemo, colors, language, notificationPreferences } = useMemoa();
  const existing = memos.find((item) => item.id === id);
  const isEnglish = language === 'en';
  const l = (idText: string, enText: string) => isEnglish ? enText : idText;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [body, setBody] = useState(existing?.excerpt ?? '');
  const [folder, setFolder] = useState(existing?.folder ?? folders[0]?.name ?? 'Pribadi');
  const [tags, setTags] = useState<string[]>(existing?.tags ?? []);
  const [tagText, setTagText] = useState('');
  const [color, setColor] = useState<MemoColor>(existing?.color ?? 'sage');
  const [checklist, setChecklist] = useState<MemoChecklistItem[]>(existing?.checklist ?? []);
  const [checklistText, setChecklistText] = useState('');
  const [reminder, setReminder] = useState<string | null>(existing?.reminder ?? null);
  const [pinned, setPinned] = useState(existing?.pinned ?? false);
  const [favorite, setFavorite] = useState(existing?.favorite ?? false);
  const [archived, setArchived] = useState(existing?.archived ?? false);
  const [showChecklist, setShowChecklist] = useState((existing?.checklist.length ?? 0) > 0);

  const folderOptions = useMemo(() => {
    const names = folders.map((item) => item.name);
    return folder && !names.includes(folder) ? [folder, ...names] : names;
  }, [folder, folders]);

  const addTags = () => {
    const cleanTags = tagText.split(',').map((item) => item.trim().replace(/^#/, '')).filter(Boolean);
    if (!cleanTags.length) return;
    setTags((items) => [...new Set([...items, ...cleanTags])].slice(0, 8));
    setTagText('');
  };

  const addChecklist = () => {
    const text = checklistText.trim();
    if (!text) return;
    setChecklist((items) => [...items, { id: makeChecklistId(), text, completed: false }]);
    setChecklistText('');
    setShowChecklist(true);
  };

  const save = () => {
    if (!title.trim()) {
      Alert.alert(l('Judul belum diisi', 'Title is missing'), l('Tulis judul memo agar mudah ditemukan nanti.', 'Give your memo a title so it is easy to find later.'));
      return;
    }
    const data = {
      title: title.trim(),
      excerpt: body.trim() || l('Mulai tulis catatanmu di sini.', 'Start writing your note here.'),
      folder: folder.trim() || l('Pribadi', 'Personal'),
      tags,
      color,
      pinned,
      favorite,
      archived,
      reminder,
      checklist: checklist.filter((item) => item.text.trim()).map((item) => ({ ...item, text: item.text.trim() })),
    };
    if (existing) updateMemo(existing.id, data); else addMemo(data);
    router.back();
  };

  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
    <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.select({ ios: 'padding', default: undefined })}>
      <View style={[styles.handle, { backgroundColor: colors.border }]} />
      <View style={styles.headingRow}>
        <View><Text style={[styles.title, { color: colors.text }]}>{existing ? l('Edit memo', 'Edit memo') : l('Memo baru', 'New memo')}</Text><Text style={[styles.subtitle, { color: colors.muted }]}>{l('Ruang kecil untuk ide besarmu', 'A small place for your big ideas')}</Text></View>
        <Pressable onPress={() => router.back()} style={[styles.close, { borderColor: colors.border }]} accessibilityLabel={l('Tutup', 'Close')}><Feather name="x" size={18} color={colors.text} /></Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentInsetAdjustmentBehavior="automatic">
        <Label text={l('Judul memo', 'Memo title')} colors={colors} />
        <TextInput autoFocus value={title} onChangeText={setTitle} placeholder={l('Contoh: Ide akhir pekan', 'Example: Weekend ideas')} placeholderTextColor={colors.muted} style={[styles.input, { color: colors.text, borderColor: colors.primary, backgroundColor: colors.input }]} />

        <Label text={l('Isi memo', 'Memo content')} colors={colors} />
        <TextInput value={body} onChangeText={setBody} placeholder={l('Tulis cerita, ide, atau pengingatmu di sini...', 'Write a story, idea, or reminder here...')} placeholderTextColor={colors.muted} multiline textAlignVertical="top" style={[styles.input, styles.bodyInput, { color: colors.text, borderColor: colors.primary, backgroundColor: colors.input }]} />

        <Label text={l('Folder', 'Folder')} colors={colors} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillScroll} keyboardShouldPersistTaps="handled">
          {folderOptions.map((option) => <Pressable key={option} onPress={() => setFolder(option)} style={[styles.pill, { borderColor: colors.border }, folder === option && { backgroundColor: colors.primary, borderColor: colors.primary }]} accessibilityRole="button" accessibilityState={{ selected: folder === option }} accessibilityLabel={l(`Pilih folder ${option}`, `Choose ${option} folder`)}><Text style={[styles.pillText, { color: colors.text }, folder === option && { color: colors.onPrimary }]}>{option}</Text></Pressable>)}
        </ScrollView>
        <TextInput value={folder} onChangeText={setFolder} placeholder={l('Atau tulis folder baru', 'Or type a new folder')} placeholderTextColor={colors.muted} style={[styles.subInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} />

        <Label text={l('Label', 'Tags')} colors={colors} />
        <View style={styles.tagWrap}>{tags.map((tag) => <Pressable key={tag} onPress={() => setTags((items) => items.filter((item) => item !== tag))} style={[styles.tag, { backgroundColor: colors.tag }]}><Text style={[styles.tagText, { color: colors.text }]}>#{tag}</Text><Feather name="x" size={12} color={colors.text} /></Pressable>)}</View>
        <View style={styles.addRow}><TextInput value={tagText} onChangeText={setTagText} onSubmitEditing={addTags} placeholder={l('Tambah label, pisahkan koma', 'Add tags, separated by commas')} placeholderTextColor={colors.muted} style={[styles.addInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} /><Pressable onPress={addTags} style={[styles.addButton, { backgroundColor: colors.tag }]} accessibilityLabel={l('Tambah label', 'Add tag')}><Feather name="plus" color={colors.primary} size={20} /></Pressable></View>

        <Label text={l('Warna memo', 'Memo color')} colors={colors} />
        <View style={styles.colorRow}>{colorOptions.map((option) => <Pressable key={option.value} onPress={() => setColor(option.value)} style={[styles.colorOption, { borderColor: colors.border }, color === option.value && { borderColor: colors.primary, backgroundColor: colors.tag }]} accessibilityRole="button" accessibilityState={{ selected: color === option.value }} accessibilityLabel={l(`Pilih warna ${option.id}`, `Choose ${option.en} color`)}><View style={[styles.swatch, { backgroundColor: option.swatch }]}>{color === option.value && <Feather name="check" size={13} color="#FFFFFF" />}</View><Text style={[styles.colorText, { color: colors.text }]}>{isEnglish ? option.en : option.id}</Text></Pressable>)}</View>

        <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Pressable onPress={() => setShowChecklist((value) => !value)} style={styles.sectionHeader}><View style={[styles.sectionIcon, { backgroundColor: colors.tag }]}><Feather name="check-square" size={16} color={colors.primary} /></View><View style={styles.sectionCopy}><Text style={[styles.sectionTitle, { color: colors.text }]}>{l('Checklist', 'Checklist')}</Text><Text style={[styles.sectionHint, { color: colors.muted }]}>{checklist.length ? `${checklist.filter((item) => item.completed).length}/${checklist.length} ${l('selesai', 'done')}` : l('Bagi ide besar jadi langkah kecil', 'Break a big idea into small steps')}</Text></View><Feather name={showChecklist ? 'chevron-up' : 'chevron-down'} size={18} color={colors.muted} /></Pressable>
          {showChecklist && <View style={styles.checklistArea}>
            {checklist.map((item) => <View key={item.id} style={styles.checklistRow}><Pressable onPress={() => setChecklist((items) => items.map((current) => current.id === item.id ? { ...current, completed: !current.completed } : current))} style={[styles.checkToggle, { borderColor: item.completed ? colors.primary : colors.border, backgroundColor: item.completed ? colors.primary : colors.input }]}>{item.completed && <Feather name="check" size={13} color={colors.onPrimary} />}</Pressable><TextInput value={item.text} onChangeText={(text) => setChecklist((items) => items.map((current) => current.id === item.id ? { ...current, text } : current))} placeholder={l('Langkah checklist', 'Checklist item')} placeholderTextColor={colors.muted} style={[styles.checkInput, { color: colors.text, textDecorationLine: item.completed ? 'line-through' : 'none' }]} /><Pressable onPress={() => setChecklist((items) => items.filter((current) => current.id !== item.id))} hitSlop={8}><Feather name="trash-2" size={15} color={colors.muted} /></Pressable></View>)}
            <View style={styles.addRow}><TextInput value={checklistText} onChangeText={setChecklistText} onSubmitEditing={addChecklist} placeholder={l('Tambah langkah', 'Add a step')} placeholderTextColor={colors.muted} style={[styles.addInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} /><Pressable onPress={addChecklist} style={[styles.addButton, { backgroundColor: colors.primary }]} accessibilityLabel={l('Tambah langkah', 'Add a step')}><Feather name="plus" color={colors.onPrimary} size={20} /></Pressable></View>
          </View>}
        </View>

        <Label text={l('Pengingat', 'Reminder')} colors={colors} />
        <Text style={[styles.localNote, { color: colors.muted }]}>{notificationPreferences.reminders ? l('Disimpan sebagai preferensi lokal; belum mengirim notifikasi sistem.', 'Saved as a local preference; it does not send system notifications yet.') : l('Pengingat lokal sedang dimatikan dari Pengaturan.', 'Local reminders are turned off in Settings.')}</Text>
        <View style={styles.reminderRow}>{reminderOptions.map((option) => <Pressable key={option.id} onPress={() => setReminder(option.value)} style={[styles.reminder, { borderColor: colors.border }, reminder === option.value && { backgroundColor: colors.primary, borderColor: colors.primary }]}><Feather name="bell" size={13} color={reminder === option.value ? colors.onPrimary : colors.primary} /><Text style={[styles.reminderText, { color: colors.text }, reminder === option.value && { color: colors.onPrimary }]}>{isEnglish ? option.en : option.id}</Text></Pressable>)}</View>

        <Label text={l('Status', 'Status')} colors={colors} />
        <View style={styles.statusRow}>
          <TogglePill icon="bookmark" label={l('Sematkan', 'Pin')} active={pinned} onPress={() => setPinned((value) => !value)} colors={colors} />
          <TogglePill icon="heart" label={l('Favorit', 'Favorite')} active={favorite} onPress={() => setFavorite((value) => !value)} colors={colors} />
          <TogglePill icon="archive" label={l('Arsip', 'Archive')} active={archived} onPress={() => setArchived((value) => !value)} colors={colors} />
        </View>
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.background }]}><Pressable onPress={() => router.back()} style={styles.cancel}><Text style={[styles.cancelText, { color: colors.text }]}>{l('Batal', 'Cancel')}</Text></Pressable><Pressable onPress={save} style={[styles.save, { backgroundColor: colors.primary }]}><Feather name="check" size={17} color={colors.onPrimary} /><Text style={[styles.saveText, { color: colors.onPrimary }]}>{l('Simpan memo', 'Save memo')}</Text></Pressable></View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

function LoadingMemoForm({ colors, language }: { colors: ReturnType<typeof useMemoa>['colors']; language: 'id' | 'en' }) {
  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top', 'bottom']}><View style={styles.loading}><View style={[styles.handle, { backgroundColor: colors.border }]} /><Text style={[styles.loadingText, { color: colors.muted }]}>{language === 'en' ? 'Preparing your memo…' : 'Menyiapkan memomu…'}</Text></View></SafeAreaView>;
}

function Label({ text, colors }: { text: string; colors: ReturnType<typeof useMemoa>['colors'] }) { return <Text style={[styles.label, { color: colors.text }]}>{text}</Text>; }

function TogglePill({ icon, label, active, onPress, colors }: { icon: React.ComponentProps<typeof Feather>['name']; label: string; active: boolean; onPress: () => void; colors: ReturnType<typeof useMemoa>['colors'] }) {
  return <Pressable onPress={onPress} style={[styles.statusPill, { borderColor: colors.border }, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}><Feather name={icon} size={14} color={active ? colors.onPrimary : colors.primary} /><Text style={[styles.statusText, { color: colors.text }, active && { color: colors.onPrimary }]}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  page: { flex: 1, borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden' },
  keyboard: { flex: 1 },
  handle: { width: 41, height: 5, borderRadius: 4, alignSelf: 'center', marginTop: 11, marginBottom: 12 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 28, marginBottom: 11 },
  title: { fontSize: 25, fontWeight: '800' },
  subtitle: { fontSize: 12, fontWeight: '600', marginTop: 3 },
  close: { height: 34, width: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  form: { paddingHorizontal: 28, paddingBottom: 18 },
  label: { fontSize: 14, fontWeight: '800', marginBottom: 8, marginTop: 8 },
  input: { minHeight: 45, borderWidth: 1.2, borderRadius: 14, paddingHorizontal: 16, fontSize: 14, marginBottom: 5 },
  bodyInput: { minHeight: 112, paddingTop: 13 },
  pillScroll: { gap: 8, paddingBottom: 9 },
  pill: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 13, paddingVertical: 7 },
  pillText: { fontSize: 11, fontWeight: '700' },
  subInput: { height: 40, borderRadius: 13, borderWidth: 1, paddingHorizontal: 14, fontSize: 13 },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 8 },
  tag: { borderRadius: 13, paddingLeft: 9, paddingRight: 7, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 4 },
  tagText: { fontSize: 11, fontWeight: '700' },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  addInput: { flex: 1, height: 40, borderRadius: 13, borderWidth: 1, paddingHorizontal: 13, fontSize: 12 },
  addButton: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  colorRow: { flexDirection: 'row', gap: 7 },
  colorOption: { flex: 1, minHeight: 62, borderWidth: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center', gap: 4 },
  swatch: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  colorText: { fontSize: 11, fontWeight: '700' },
  sectionCard: { borderWidth: 1.2, borderRadius: 20, padding: 14, marginTop: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center' },
  sectionIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  sectionCopy: { flex: 1 },
  sectionTitle: { fontSize: 14, fontWeight: '800' },
  sectionHint: { fontSize: 11, lineHeight: 15, marginTop: 2 },
  checklistArea: { marginTop: 13 },
  checklistRow: { flexDirection: 'row', alignItems: 'center', minHeight: 38, gap: 9 },
  checkToggle: { width: 20, height: 20, borderRadius: 7, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  checkInput: { flex: 1, minHeight: 36, fontSize: 12, paddingVertical: 4 },
  localNote: { fontSize: 11, lineHeight: 16, marginTop: -2, marginBottom: 8 },
  reminderRow: { flexDirection: 'row', gap: 7 },
  reminder: { flex: 1, minHeight: 36, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 3, flexDirection: 'row' },
  reminderText: { fontSize: 11, fontWeight: '700' },
  statusRow: { flexDirection: 'row', gap: 7 },
  statusPill: { flex: 1, minHeight: 38, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 5, flexDirection: 'row', paddingHorizontal: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  footer: { height: 68, paddingHorizontal: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1 },
  cancel: { height: 44, paddingHorizontal: 14, justifyContent: 'center' },
  cancelText: { fontSize: 13, fontWeight: '800' },
  save: { minWidth: 126, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 15, flexDirection: 'row', gap: 6 },
  saveText: { fontSize: 12, fontWeight: '800' },
  loading: { flex: 1, alignItems: 'center', paddingTop: 11 },
  loadingText: { marginTop: 14, fontSize: 12, fontWeight: '700' },
});
