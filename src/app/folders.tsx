import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeSlideIn, ScalePressable } from '../components/Motion';
import { useMemoa } from '../context/MemoaContext';
import { MemoColor, MemoFolder } from '../types';
import { showAlert } from '../utils/alert';

type EditorState = { mode: 'add' | 'rename'; folder?: MemoFolder } | null;

const colorOptions: { value: MemoColor; label: string; swatch: string }[] = [
  { value: 'sage', label: 'Hijau', swatch: '#5A816A' },
  { value: 'cream', label: 'Krem', swatch: '#C9B382' },
  { value: 'peach', label: 'Persik', swatch: '#D68A59' },
  { value: 'lavender', label: 'Ungu', swatch: '#8B79B0' },
  { value: 'sky', label: 'Langit', swatch: '#5C8299' },
  { value: 'rose', label: 'Mawar', swatch: '#C46D7E' },
];

export default function FoldersScreen() {
  const { folders, memos, addFolder, renameFolder, deleteFolder, colors, language, notify } = useMemoa();
  const { width } = useWindowDimensions();
  const [editor, setEditor] = useState<EditorState>(null);
  const l = (id: string, en: string) => language === 'en' ? en : id;
  const totalByFolder = useMemo(() => new Map(folders.map((folder) => [folder.name, memos.filter((memo) => memo.folder === folder.name).length])), [folders, memos]);
  const columns = width >= 760 ? 3 : width < 340 ? 1 : 2;
  const gridGap = 12;
  const cardWidth = Math.max(140, Math.floor((width - 60 - gridGap * (columns - 1)) / columns));

  const confirmDelete = (folder: MemoFolder) => {
    const fallback = folder.name === 'Pribadi' ? 'Umum' : 'Pribadi';
    showAlert(
      l('Hapus folder?', 'Delete folder?'),
      l(`Memo dan tugas dalam “${folder.name}” akan dipindahkan ke ${fallback}.`, `Memos and tasks in “${folder.name}” will move to ${fallback}.`),
      [
        { text: l('Batal', 'Cancel'), style: 'cancel' },
        { text: l('Hapus', 'Delete'), style: 'destructive', onPress: () => deleteFolder(folder.id) },
      ],
    );
  };

  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
    <View style={styles.topbar}>
      <Pressable onPress={() => router.back()} style={[styles.iconButton, { borderColor: colors.border }]} accessibilityRole="button" accessibilityLabel={l('Kembali', 'Back')}><Feather name="arrow-left" size={20} color={colors.text} /></Pressable>
      <Text style={[styles.title, { color: colors.text }]}>{l('Folder memo', 'Memo folders')}</Text>
      <Pressable onPress={() => setEditor({ mode: 'add' })} style={[styles.iconButton, { borderColor: colors.primary, backgroundColor: colors.primary }]} accessibilityRole="button" accessibilityLabel={l('Tambah folder', 'Add folder')}><Feather name="plus" size={20} color={colors.onPrimary} /></Pressable>
    </View>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={[styles.subtitle, { color: colors.muted }]}>{l('Atur ruang untuk ide, catatan, dan cerita yang ingin kamu simpan.', 'Organize the space for ideas, notes, and stories you want to keep.')}</Text>
      <View style={[styles.grid, { gap: gridGap }]}>
        {folders.map((folder, idx) => <FadeSlideIn key={folder.id} delay={Math.min(idx * 40, 200)} distance={8} style={[styles.folderCardWrap, { width: cardWidth }]}><FolderCard folder={folder} count={totalByFolder.get(folder.name) ?? 0} onRename={() => setEditor({ mode: 'rename', folder })} onDelete={() => confirmDelete(folder)} colors={colors} language={language} /></FadeSlideIn>)}
      </View>
      <ScalePressable onPress={() => setEditor({ mode: 'add' })} style={[styles.addCard, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityRole="button" accessibilityLabel={l('Folder baru', 'New folder')}><View style={[styles.addCircle, { backgroundColor: colors.tag }]}><Feather name="plus" size={21} color={colors.primary} /></View><View><Text style={[styles.addTitle, { color: colors.text }]}>{l('Folder baru', 'New folder')}</Text><Text style={[styles.addCaption, { color: colors.muted }]}>{l('Buat ruang yang sesuai dengan caramu berpikir.', 'Create a space that fits the way you think.')}</Text></View></ScalePressable>
    </ScrollView>
    <FolderEditor editor={editor} onClose={() => setEditor(null)} onSave={(name, color) => {
      if (editor?.mode === 'add') {
        if (!addFolder(name, color)) notify(l('Nama folder sudah dipakai atau masih kosong.', 'That folder name is already used or empty.'));
        else setEditor(null);
      } else if (editor?.folder) {
        if (!renameFolder(editor.folder.id, name)) notify(l('Nama folder sudah dipakai atau masih kosong.', 'That folder name is already used or empty.'));
        else setEditor(null);
      }
    }} colors={colors} language={language} />
  </SafeAreaView>;
}

function FolderCard({ folder, count, onRename, onDelete, colors, language }: { folder: MemoFolder; count: number; onRename: () => void; onDelete: () => void; colors: ReturnType<typeof useMemoa>['colors']; language: 'id' | 'en' }) {
  const accent = colorOptions.find((item) => item.value === folder.color) ?? colorOptions[0];
  const l = (id: string, en: string) => language === 'en' ? en : id;
  return <View style={[styles.folderCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
    <View style={[styles.folderIcon, { backgroundColor: accent.swatch }]}><Feather name="folder" size={23} color="#FFFFFF" /></View>
    <Text numberOfLines={1} style={[styles.folderName, { color: colors.text }]}>{folder.name}</Text>
    <Text style={[styles.folderCount, { color: colors.muted }]}>{count} {count === 1 ? l('memo', 'memo') : l('memo', 'memos')}</Text>
    <View style={styles.cardActions}><Pressable onPress={onRename} style={[styles.miniButton, { backgroundColor: colors.tag }]} accessibilityRole="button" accessibilityLabel={l('Ubah folder', 'Rename folder')}><Feather name="edit-3" size={14} color={colors.primary} /></Pressable><Pressable onPress={onDelete} style={[styles.miniButton, { backgroundColor: `${colors.danger}16` }]} accessibilityRole="button" accessibilityLabel={l('Hapus folder', 'Delete folder')}><Feather name="trash-2" size={14} color={colors.danger} /></Pressable></View>
  </View>;
}

function FolderEditor({ editor, onClose, onSave, colors, language }: { editor: EditorState; onClose: () => void; onSave: (name: string, color: MemoColor) => void; colors: ReturnType<typeof useMemoa>['colors']; language: 'id' | 'en' }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState<MemoColor>('sage');
  const open = Boolean(editor);
  const currentName = editor?.folder?.name ?? '';
  const currentColor = editor?.folder?.color ?? 'sage';
  const l = (id: string, en: string) => language === 'en' ? en : id;
  const show = () => {
    setName(currentName);
    setColor(currentColor);
  };

  return <Modal transparent visible={open} animationType="fade" onShow={show} onRequestClose={onClose}>
    <Pressable style={styles.backdrop} onPress={onClose}>
      <Pressable onPress={(event) => event.stopPropagation()} style={[styles.editor, { backgroundColor: colors.surface }]}>
        <View style={[styles.handle, { backgroundColor: colors.border }]} />
        <View style={styles.editorTitleRow}><Text style={[styles.editorTitle, { color: colors.text }]}>{editor?.mode === 'rename' ? l('Ubah folder', 'Rename folder') : l('Folder baru', 'New folder')}</Text><Pressable onPress={onClose} style={[styles.close, { borderColor: colors.border }]} accessibilityRole="button" accessibilityLabel={l('Tutup', 'Close')}><Feather name="x" size={18} color={colors.text} /></Pressable></View>
        <Text style={[styles.editorLabel, { color: colors.text }]}>{l('Nama folder', 'Folder name')}</Text>
        <TextInput autoFocus value={name} onChangeText={setName} placeholder={l('Contoh: Kuliah', 'Example: School')} placeholderTextColor={colors.muted} style={[styles.editorInput, { color: colors.text, backgroundColor: colors.input, borderColor: colors.border }]} accessibilityLabel={l('Nama folder', 'Folder name')} />
        {editor?.mode === 'add' && <><Text style={[styles.editorLabel, { color: colors.text }]}>{l('Warna ruang', 'Space color')}</Text><View style={styles.colors}>{colorOptions.map((option) => <Pressable key={option.value} onPress={() => setColor(option.value)} style={[styles.colorChoice, { backgroundColor: option.swatch }, color === option.value && { borderColor: colors.text, borderWidth: 3 }]} accessibilityRole="button" accessibilityState={{ selected: color === option.value }} accessibilityLabel={option.label}>{color === option.value && <Feather name="check" size={15} color="#FFFFFF" />}</Pressable>)}</View></>}
        <Pressable onPress={() => onSave(name, color)} style={[styles.editorSave, { backgroundColor: name.trim() ? colors.primary : colors.border }]} disabled={!name.trim()} accessibilityRole="button" accessibilityState={{ disabled: !name.trim() }}><Text style={[styles.editorSaveText, { color: colors.onPrimary }]}>{l('Simpan folder', 'Save folder')}</Text></Pressable>
      </Pressable>
    </Pressable>
  </Modal>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  topbar: { height: 72, paddingHorizontal: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconButton: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800' },
  content: { paddingHorizontal: 30, paddingTop: 11, paddingBottom: 46 },
  subtitle: { fontSize: 12, lineHeight: 18, marginBottom: 20, maxWidth: 310 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  folderCardWrap: { width: '47.9%' },
  folderCard: { width: '100%', minHeight: 172, borderWidth: 1.2, borderRadius: 25, padding: 14 },
  folderIcon: { width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  folderName: { fontSize: 15, fontWeight: '800', marginTop: 13 },
  folderCount: { fontSize: 10, fontWeight: '600', marginTop: 3 },
  cardActions: { marginTop: 'auto', flexDirection: 'row', gap: 7 },
  miniButton: { width: 31, height: 31, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  addCard: { borderWidth: 1.2, minHeight: 81, marginTop: 16, borderRadius: 24, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  addCircle: { height: 43, width: 43, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  addTitle: { fontSize: 14, fontWeight: '800' },
  addCaption: { fontSize: 10, lineHeight: 14, marginTop: 2, maxWidth: 220 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(22, 32, 25, 0.45)' },
  editor: { borderTopLeftRadius: 31, borderTopRightRadius: 31, paddingHorizontal: 28, paddingTop: 11, paddingBottom: 32 },
  handle: { width: 41, height: 5, borderRadius: 4, alignSelf: 'center', marginBottom: 14 },
  editorTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 19 },
  editorTitle: { fontSize: 23, fontWeight: '800' },
  close: { height: 34, width: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  editorLabel: { fontSize: 13, fontWeight: '800', marginBottom: 7, marginTop: 5 },
  editorInput: { height: 47, borderRadius: 15, borderWidth: 1, paddingHorizontal: 15, fontSize: 14, fontWeight: '600', marginBottom: 16 },
  colors: { flexDirection: 'row', gap: 12, marginBottom: 25 },
  colorChoice: { height: 37, width: 37, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderColor: 'transparent' },
  editorSave: { height: 47, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  editorSaveText: { fontSize: 14, fontWeight: '800' },
});
