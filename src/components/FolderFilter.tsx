import { Feather } from '@expo/vector-icons';
import { memo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeColors } from '../theme/tokens';

export const FolderFilter = memo(function FolderFilter({ folders, selected, onSelect, colors, allLabel = 'Semua' }: { folders: string[]; selected: string; onSelect: (folder: string) => void; colors: ThemeColors; allLabel?: string }) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const options = [{ value: '__all__', label: allLabel }, ...folders.map((folder) => ({ value: folder, label: folder }))];
  const currentLabel = selected === '__all__' ? allLabel : selected;
  return <>
    <Pressable
      onPress={() => setOpen(true)}
      style={[styles.trigger, { backgroundColor: colors.surfaceSoft }]}
      accessibilityRole="button"
      accessibilityLabel={`${allLabel}: ${currentLabel}`}
      accessibilityState={{ expanded: open }}
    >
      <Feather name="folder" size={14} color={colors.primary} />
      <Text style={[styles.triggerText, { color: colors.text }]}>{currentLabel}</Text>
      <Feather name="chevron-down" size={14} color={colors.muted} />
    </Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={[styles.backdrop, { paddingBottom: Math.max(insets.bottom, 22) }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel={allLabel} />
        <View style={[styles.menu, { backgroundColor: colors.surfaceElevated }]} accessibilityViewIsModal>
          {options.map((option) => {
            const active = selected === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => { onSelect(option.value); setOpen(false); }}
                style={[styles.option, active && { backgroundColor: colors.tag }]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={option.label}
              >
                <Text style={[styles.optionText, { color: colors.text }]}>{option.label}</Text>
                {active && <Feather name="check" size={17} color={colors.primary} />}
              </Pressable>
            );
          })}
        </View>
      </View>
    </Modal>
  </>;
});

const styles = StyleSheet.create({
  trigger: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: 12, borderRadius: 12, alignSelf: 'flex-start' }, triggerText: { fontSize: 12, fontWeight: '700' }, backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10, 18, 14, 0.48)', padding: 22 }, menu: { borderRadius: 24, padding: 8 }, option: { minHeight: 46, paddingHorizontal: 16, borderRadius: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, optionText: { fontSize: 14, fontWeight: '700' },
});
