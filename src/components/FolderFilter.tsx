import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeColors } from '../theme/tokens';

export function FolderFilter({ folders, selected, onSelect, colors, allLabel = 'Semua' }: { folders: string[]; selected: string; onSelect: (folder: string) => void; colors: ThemeColors; allLabel?: string }) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const options = [{ value: '__all__', label: allLabel }, ...folders.map((folder) => ({ value: folder, label: folder }))];
  return <>
    <Pressable onPress={() => setOpen(true)} style={[styles.trigger, { borderColor: colors.border, backgroundColor: colors.surface }]}><Feather name="folder" size={17} color={colors.text} /><Text style={[styles.triggerText, { color: colors.text }]}>{selected === '__all__' ? allLabel : selected}</Text><Feather name="chevron-down" size={15} color={colors.text} /></Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={[styles.backdrop, { paddingBottom: Math.max(insets.bottom, 22) }]}><Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} /><View style={[styles.menu, { backgroundColor: colors.surface, borderColor: colors.border }]}>{options.map((option) => <Pressable key={option.value} onPress={() => { onSelect(option.value); setOpen(false); }} style={[styles.option, selected === option.value && { backgroundColor: colors.tag }]}><Text style={[styles.optionText, { color: colors.text }]}>{option.label}</Text>{selected === option.value && <Feather name="check" size={17} color={colors.primary} />}</Pressable>)}</View></View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  trigger: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 32, paddingHorizontal: 13, borderWidth: 1, borderRadius: 17 }, triggerText: { fontSize: 13, fontWeight: '700' }, backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15, 24, 18, 0.38)', padding: 22 }, menu: { borderRadius: 24, borderWidth: 1, padding: 8 }, option: { minHeight: 46, paddingHorizontal: 16, borderRadius: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, optionText: { fontSize: 15, fontWeight: '700' },
});
