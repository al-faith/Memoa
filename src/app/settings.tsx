import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppLanguage, ThemePreference, useMemoa } from '../context/MemoaContext';

type MemoSort = 'newest' | 'oldest' | 'title';

const themeOptions: { value: ThemePreference; id: string; en: string }[] = [
  { value: 'light', id: 'Terang', en: 'Light' },
  { value: 'dark', id: 'Gelap', en: 'Dark' },
  { value: 'system', id: 'Perangkat', en: 'System' },
];

const languageOptions: { value: AppLanguage; id: string; en: string }[] = [
  { value: 'id', id: 'Indonesia', en: 'Indonesian' },
  { value: 'en', id: 'Inggris', en: 'English' },
];

const sortOptions: { value: MemoSort; id: string; en: string }[] = [
  { value: 'newest', id: 'Terbaru', en: 'Newest' },
  { value: 'oldest', id: 'Terlama', en: 'Oldest' },
  { value: 'title', id: 'A–Z', en: 'A–Z' },
];

export default function SettingsScreen() {
  const {
    colors,
    language,
    setLanguage,
    themePreference,
    setThemePreference,
    profile,
    memos,
    folders,
    memoPreferences,
    notificationPreferences,
    updateMemoPreferences,
    updateNotificationPreferences,
    restoreDemoData,
    clearLocalData,
  } = useMemoa();

  const l = (id: string, en: string) => language === 'en' ? en : id;
  const confirmRestore = () => Alert.alert(
    l('Pulihkan data demo?', 'Restore demo data?'),
    l('Memo dan tugas contoh akan menggantikan data saat ini.', 'Sample memos and tasks will replace the current data.'),
    [
      { text: l('Batal', 'Cancel'), style: 'cancel' },
      { text: l('Pulihkan', 'Restore'), onPress: restoreDemoData },
    ],
  );
  const confirmClear = () => Alert.alert(
    l('Hapus data lokal?', 'Clear local data?'),
    l('Semua memo dan tugas di perangkat ini akan dihapus. Folder bawaan Memoa akan dipulihkan. Tindakan ini tidak bisa dibatalkan.', 'All memos and tasks on this device will be deleted. Memoa’s default folders will be restored. This cannot be undone.'),
    [
      { text: l('Batal', 'Cancel'), style: 'cancel' },
      { text: l('Hapus', 'Clear'), style: 'destructive', onPress: clearLocalData },
    ],
  );

  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
    <View style={styles.topbar}>
      <Pressable onPress={() => router.back()} style={[styles.back, { borderColor: colors.border }]} accessibilityLabel={l('Kembali', 'Back')}>
        <Feather name="arrow-left" size={20} color={colors.text} />
      </Pressable>
      <Text style={[styles.title, { color: colors.text }]}>{l('Pengaturan', 'Settings')}</Text>
      <View style={styles.back} />
    </View>

    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Pressable onPress={() => router.push('/profile-form')} style={[styles.profile, { backgroundColor: colors.primary }]}>
        <View style={[styles.avatar, { backgroundColor: colors.surface }]}><Text style={[styles.avatarText, { color: colors.text }]}>{profile.initials}</Text></View>
        <View style={styles.profileCopy}><Text style={[styles.profileName, { color: colors.onPrimary }]}>{profile.name}</Text><Text style={[styles.profileEmail, { color: colors.onPrimary }]} numberOfLines={1}>{profile.email}</Text></View>
        <Feather name="edit-3" size={17} color={colors.onPrimary} />
      </Pressable>

      <SectionTitle label={l('Tampilan', 'Appearance')} colors={colors} />
      <SettingCard colors={colors}>
        <CardLabel icon="sun" label={l('Tema', 'Theme')} colors={colors} />
        <ChoiceRow selected={themePreference} options={themeOptions} onSelect={setThemePreference} colors={colors} language={language} />
        <Divider colors={colors} />
        <CardLabel icon="globe" label={l('Bahasa', 'Language')} colors={colors} />
        <ChoiceRow selected={language} options={languageOptions} onSelect={setLanguage} colors={colors} language={language} />
      </SettingCard>

      <SectionTitle label={l('Ruang Memo', 'Memo space')} colors={colors} />
      <View style={styles.statsRow}>
        <Stat icon="book-open" value={memos.length} label={l('Memo', 'Memos')} colors={colors} />
        <Stat icon="folder" value={folders.length} label={l('Folder', 'Folders')} colors={colors} />
        <Stat icon="bookmark" value={memos.filter((memo) => memo.pinned).length} label={l('Pin', 'Pinned')} colors={colors} />
      </View>
      <SettingCard colors={colors}>
        <CardLabel icon="sliders" label={l('Urutan memo', 'Memo order')} colors={colors} />
        <ChoiceRow selected={memoPreferences.sort} options={sortOptions} onSelect={(sort) => updateMemoPreferences({ sort })} colors={colors} language={language} />
        <Divider colors={colors} />
        <SwitchRow icon="align-left" label={l('Tampilan ringkas', 'Compact cards')} description={l('Tampilkan lebih banyak memo dalam satu layar.', 'Show more memos on one screen.')} value={memoPreferences.compact} onValueChange={(compact) => updateMemoPreferences({ compact })} colors={colors} />
      </SettingCard>

      <SectionTitle label={l('Pengingat', 'Reminders')} colors={colors} />
      <SettingCard colors={colors}>
        <Text style={[styles.localHint, { color: colors.muted }]}>{l('Preferensi ini tersimpan di perangkat. Notifikasi sistem belum diaktifkan pada versi frontend.', 'These preferences are saved on this device. System notifications are not enabled in this frontend version.')}</Text>
        <SwitchRow icon="bell" label={l('Pengingat memo', 'Memo reminders')} description={l('Tandai pengingat saat menulis memo.', 'Show reminders while writing memos.')} value={notificationPreferences.reminders} onValueChange={(reminders) => updateNotificationPreferences({ reminders })} colors={colors} />
        <Divider colors={colors} />
        <SwitchRow icon="coffee" label={l('Tinjauan harian', 'Daily review')} description={l('Simpan preferensi untuk ringkasan harian.', 'Save a preference for a daily summary.')} value={notificationPreferences.dailyReview} onValueChange={(dailyReview) => updateNotificationPreferences({ dailyReview })} colors={colors} />
        <Divider colors={colors} />
        <SwitchRow icon="moon" label={l('Jam tenang', 'Quiet hours')} description={l('Simpan waktu fokus tanpa gangguan.', 'Save a distraction-free focus period.')} value={notificationPreferences.quietHours} onValueChange={(quietHours) => updateNotificationPreferences({ quietHours })} colors={colors} />
      </SettingCard>

      <SectionTitle label={l('Data & privasi', 'Data & privacy')} colors={colors} />
      <SettingCard colors={colors}>
        <InfoRow icon="smartphone" title={l('Data tersimpan di perangkat ini', 'Data stays on this device')} detail={l('Memoa belum mengirim memo ke server atau cloud.', 'Memoa does not send memos to a server or cloud yet.')} colors={colors} />
        <Divider colors={colors} />
        <ActionRow icon="refresh-cw" title={l('Pulihkan data demo', 'Restore demo data')} detail={l('Kembalikan contoh memo, tugas, dan folder.', 'Bring back sample memos, tasks, and folders.')} onPress={confirmRestore} colors={colors} />
        <Divider colors={colors} />
        <ActionRow icon="trash-2" title={l('Hapus seluruh data lokal', 'Clear all local data')} detail={l('Kosongkan Memoa pada perangkat ini.', 'Empty Memoa on this device.')} onPress={confirmClear} colors={colors} destructive />
      </SettingCard>

      <View style={styles.version}><MaterialCommunityIcons name="leaf" size={15} color={colors.primary} /><Text style={[styles.versionText, { color: colors.muted }]}>Memoa · Frontend 1.1</Text></View>
    </ScrollView>
  </SafeAreaView>;
}

function SectionTitle({ label, colors }: { label: string; colors: ReturnType<typeof useMemoa>['colors'] }) {
  return <Text style={[styles.sectionTitle, { color: colors.text }]}>{label}</Text>;
}

function SettingCard({ children, colors }: { children: React.ReactNode; colors: ReturnType<typeof useMemoa>['colors'] }) {
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>{children}</View>;
}

function CardLabel({ icon, label, colors }: { icon: React.ComponentProps<typeof Feather>['name']; label: string; colors: ReturnType<typeof useMemoa>['colors'] }) {
  return <View style={styles.cardLabel}><Feather name={icon} size={15} color={colors.text} /><Text style={[styles.cardLabelText, { color: colors.text }]}>{label}</Text></View>;
}

function ChoiceRow<T extends string>({ selected, options, onSelect, colors, language }: { selected: T; options: { value: T; id: string; en: string }[]; onSelect: (value: T) => void; colors: ReturnType<typeof useMemoa>['colors']; language: AppLanguage }) {
  return <View style={styles.choiceRow}>{options.map((option) => <Pressable key={option.value} onPress={() => onSelect(option.value)} style={[styles.choice, selected === option.value && { backgroundColor: colors.primary }]}><Text numberOfLines={1} style={[styles.choiceText, { color: colors.text }, selected === option.value && { color: colors.onPrimary }]}>{language === 'en' ? option.en : option.id}</Text></Pressable>)}</View>;
}

function Divider({ colors }: { colors: ReturnType<typeof useMemoa>['colors'] }) { return <View style={[styles.divider, { backgroundColor: colors.border }]} />; }

function SwitchRow({ icon, label, description, value, onValueChange, colors }: { icon: React.ComponentProps<typeof Feather>['name']; label: string; description: string; value: boolean; onValueChange: (next: boolean) => void; colors: ReturnType<typeof useMemoa>['colors'] }) {
  return <View style={styles.switchRow}><View style={[styles.smallIcon, { backgroundColor: colors.tag }]}><Feather name={icon} size={15} color={colors.primary} /></View><View style={styles.switchCopy}><Text style={[styles.switchTitle, { color: colors.text }]}>{label}</Text><Text style={[styles.switchDescription, { color: colors.muted }]}>{description}</Text></View><Switch value={value} onValueChange={onValueChange} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.surface} accessibilityLabel={label} /></View>;
}

function InfoRow({ icon, title, detail, colors }: { icon: React.ComponentProps<typeof Feather>['name']; title: string; detail: string; colors: ReturnType<typeof useMemoa>['colors'] }) {
  return <View style={styles.infoRow}><View style={[styles.smallIcon, { backgroundColor: colors.tag }]}><Feather name={icon} size={15} color={colors.primary} /></View><View style={styles.switchCopy}><Text style={[styles.switchTitle, { color: colors.text }]}>{title}</Text><Text style={[styles.switchDescription, { color: colors.muted }]}>{detail}</Text></View></View>;
}

function ActionRow({ icon, title, detail, onPress, colors, destructive = false }: { icon: React.ComponentProps<typeof Feather>['name']; title: string; detail: string; onPress: () => void; colors: ReturnType<typeof useMemoa>['colors']; destructive?: boolean }) {
  const tone = destructive ? colors.danger : colors.primary;
  return <Pressable onPress={onPress} style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}><View style={[styles.smallIcon, { backgroundColor: destructive ? `${colors.danger}22` : colors.tag }]}><Feather name={icon} size={15} color={tone} /></View><View style={styles.switchCopy}><Text style={[styles.switchTitle, { color: destructive ? colors.danger : colors.text }]}>{title}</Text><Text style={[styles.switchDescription, { color: colors.muted }]}>{detail}</Text></View><Feather name="chevron-right" size={18} color={colors.muted} /></Pressable>;
}

function Stat({ icon, value, label, colors }: { icon: React.ComponentProps<typeof Feather>['name']; value: number; label: string; colors: ReturnType<typeof useMemoa>['colors'] }) {
  return <View style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}><Feather name={icon} size={16} color={colors.primary} /><Text style={[styles.statValue, { color: colors.text }]}>{value}</Text><Text style={[styles.statLabel, { color: colors.muted }]}>{label}</Text></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  topbar: { height: 72, paddingHorizontal: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800' },
  content: { paddingHorizontal: 30, paddingBottom: 46 },
  profile: { minHeight: 93, borderRadius: 28, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 25, fontWeight: '800' },
  profileCopy: { flex: 1 },
  profileName: { fontSize: 19, fontWeight: '800' },
  profileEmail: { marginTop: 2, opacity: 0.78, fontSize: 13, fontWeight: '600' },
  sectionTitle: { marginTop: 30, marginBottom: 12, fontSize: 21, fontWeight: '800' },
  card: { borderWidth: 1.2, borderRadius: 27, padding: 16 },
  cardLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardLabelText: { fontSize: 13, fontWeight: '800' },
  choiceRow: { height: 34, flexDirection: 'row', borderRadius: 18, padding: 3, marginTop: 10 },
  choice: { flex: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  choiceText: { fontSize: 10, fontWeight: '700' },
  divider: { height: 1, marginVertical: 16 },
  statsRow: { flexDirection: 'row', gap: 9 },
  stat: { flex: 1, borderWidth: 1.1, borderRadius: 19, minHeight: 92, padding: 12 },
  statValue: { fontSize: 20, fontWeight: '800', marginTop: 8 },
  statLabel: { fontSize: 10, fontWeight: '700', marginTop: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center' },
  smallIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  switchCopy: { flex: 1, paddingRight: 8 },
  switchTitle: { fontSize: 13, fontWeight: '800' },
  switchDescription: { fontSize: 10, lineHeight: 14, marginTop: 2 },
  localHint: { fontSize: 10, lineHeight: 15, marginBottom: 15 },
  infoRow: { flexDirection: 'row', alignItems: 'center' },
  actionRow: { flexDirection: 'row', alignItems: 'center' },
  pressed: { opacity: 0.72 },
  version: { marginTop: 24, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  versionText: { fontSize: 10, fontWeight: '700' },
});
