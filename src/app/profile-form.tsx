import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMemoa } from '../context/MemoaContext';

export default function ProfileFormScreen() {
  const { profile, updateProfile, colors, language } = useMemoa();
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [initials, setInitials] = useState(profile.initials);
  const l = (id: string, en: string) => language === 'en' ? en : id;

  const save = () => {
    const cleanName = name.trim();
    if (!cleanName) return;
    updateProfile({ name: cleanName, email: email.trim() || profile.email, initials: initials.trim().slice(0, 2) || cleanName.slice(0, 2) });
    router.back();
  };

  const preview = (initials.trim() || name.trim() || profile.initials).slice(0, 2).toUpperCase();
  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
    <KeyboardAvoidingView style={styles.page} behavior={Platform.select({ ios: 'padding', default: undefined })}>
      <View style={styles.topbar}>
        <Pressable onPress={() => router.back()} style={[styles.iconButton, { borderColor: colors.border }]} accessibilityRole="button" accessibilityLabel={l('Kembali', 'Back')}><Feather name="arrow-left" size={20} color={colors.text} /></Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{l('Edit profil', 'Edit profile')}</Text>
        <View style={styles.iconButton} />
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}><View style={[styles.avatarInset, { backgroundColor: colors.surface }]}><Text style={[styles.avatarText, { color: colors.text }]}>{preview}</Text></View></View>
        <Text style={[styles.avatarHint, { color: colors.muted }]}>{l('Inisial akan terlihat pada ruang Memoa-mu.', 'Your initials will appear across your Memoa space.')}</Text>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Field label={l('Nama', 'Name')} value={name} onChangeText={setName} placeholder={l('Tulis namamu', 'Enter your name')} colors={colors} autoCapitalize="words" />
          <Field label={l('Email', 'Email')} value={email} onChangeText={setEmail} placeholder={l('nama@email.com', 'name@email.com')} colors={colors} keyboardType="email-address" autoCapitalize="none" />
          <Field label={l('Inisial', 'Initials')} value={initials} onChangeText={(value) => setInitials(value.slice(0, 2).toUpperCase())} placeholder="M" colors={colors} autoCapitalize="characters" maxLength={2} />
        </View>
      </ScrollView>
      <View style={styles.footer}><Pressable onPress={() => router.back()} style={styles.cancel} accessibilityRole="button"><Text style={[styles.cancelText, { color: colors.text }]}>{l('Batal', 'Cancel')}</Text></Pressable><Pressable onPress={save} style={[styles.save, { backgroundColor: name.trim() ? colors.primary : colors.border }]} disabled={!name.trim()} accessibilityRole="button" accessibilityState={{ disabled: !name.trim() }}><Text style={[styles.saveText, { color: colors.onPrimary }]}>{l('Simpan', 'Save')}</Text></Pressable></View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

function Field({ label, value, onChangeText, placeholder, colors, ...props }: { label: string; value: string; onChangeText: (value: string) => void; placeholder: string; colors: ReturnType<typeof useMemoa>['colors']; autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'; keyboardType?: 'default' | 'email-address'; maxLength?: number }) {
  return <View style={styles.field}><Text style={[styles.label, { color: colors.text }]}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]} {...props} /></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  topbar: { height: 72, paddingHorizontal: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconButton: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800' },
  content: { paddingHorizontal: 30, paddingTop: 20, paddingBottom: 20 },
  avatar: { width: 104, height: 104, borderRadius: 34, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  avatarInset: { width: 79, height: 79, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 33, fontWeight: '800' },
  avatarHint: { fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 14, marginBottom: 26 },
  card: { borderWidth: 1.2, borderRadius: 29, padding: 18 },
  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '800', marginBottom: 8 },
  input: { height: 47, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, fontSize: 14, fontWeight: '600' },
  footer: { height: 68, paddingHorizontal: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cancel: { height: 44, paddingHorizontal: 17, justifyContent: 'center' },
  cancelText: { fontSize: 14, fontWeight: '800' },
  save: { height: 45, minWidth: 100, borderRadius: 23, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  saveText: { fontSize: 14, fontWeight: '800' },
});
