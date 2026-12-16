import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FadeSlideIn, ScalePressable } from '../components/Motion';
import { AppLanguage, ThemePreference, useMemoa } from '../context/MemoaContext';
import { cardElevation } from '../theme/tokens';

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
    isDark,
    language,
    setLanguage,
    themePreference,
    setThemePreference,
    profile,
    memoPreferences,
    notificationPreferences,
    updateMemoPreferences,
    updateNotificationPreferences,
    restoreDemoData,
    clearLocalData,
    syncNow,
    firebaseUid,
  } = useMemoa();

  const l = (id: string, en: string) => (language === 'en' ? en : id);

  const confirmRestore = () =>
    Alert.alert(
      l('Pulihkan data contoh?', 'Restore sample data?'),
      l('Memo dan tugas contoh akan menggantikan data saat ini.', 'Sample memos and tasks will replace the current data.'),
      [
        { text: l('Batal', 'Cancel'), style: 'cancel' },
        { text: l('Pulihkan', 'Restore'), onPress: restoreDemoData },
      ],
    );
  const confirmClear = () =>
    Alert.alert(
      l('Hapus data lokal?', 'Clear local data?'),
      l('Semua memo dan tugas di memori HP ini akan dihapus. Tindakan ini tidak bisa dibatalkan.', 'All memos and tasks on this device will be deleted. This cannot be undone.'),
      [
        { text: l('Batal', 'Cancel'), style: 'cancel' },
        { text: l('Hapus', 'Clear'), style: 'destructive', onPress: clearLocalData },
      ],
    );

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <View style={styles.topbar}>
        <ScalePressable onPress={() => router.back()} style={[styles.back, { backgroundColor: colors.surfaceSoft }]} accessibilityLabel={l('Kembali', 'Back')}>
          <Feather name="arrow-left" size={19} color={colors.text} />
        </ScalePressable>
        <Text style={[styles.title, { color: colors.text }]}>{l('Pengaturan', 'Settings')}</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <FadeSlideIn distance={6}>
          <ScalePressable onPress={() => router.push('/profile-form')} style={[styles.profile, { backgroundColor: colors.primary }]}>
            <View style={[styles.avatar, { backgroundColor: colors.surface }]}>
              <Text style={[styles.avatarText, { color: colors.primaryStrong }]}>{profile.initials}</Text>
            </View>
            <View style={styles.profileCopy}>
              <Text style={[styles.profileName, { color: colors.onPrimary }]}>{profile.name}</Text>
              <Text style={[styles.profileEmail, { color: colors.onPrimary }]} numberOfLines={1}>{profile.email}</Text>
            </View>
            <Feather name="edit-3" size={17} color={colors.onPrimary} />
          </ScalePressable>
        </FadeSlideIn>

        <FadeSlideIn delay={40} distance={6}>
          <SectionTitle label={l('Tampilan', 'Appearance')} colors={colors} />
          <SettingCard colors={colors} isDark={isDark}>
            <CardLabel icon="sun" label={l('Tema', 'Theme')} colors={colors} />
            <ChoiceRow selected={themePreference} options={themeOptions} onSelect={setThemePreference} colors={colors} language={language} />
            <Divider colors={colors} />
            <CardLabel icon="globe" label={l('Bahasa', 'Language')} colors={colors} />
            <ChoiceRow selected={language} options={languageOptions} onSelect={setLanguage} colors={colors} language={language} />
          </SettingCard>
        </FadeSlideIn>

        <FadeSlideIn delay={75} distance={6}>
          <SectionTitle label={l('Ruang Memo', 'Notes')} colors={colors} />
          <SettingCard colors={colors} isDark={isDark}>
            <CardLabel icon="sliders" label={l('Urutan memo', 'Note order')} colors={colors} />
            <ChoiceRow selected={memoPreferences.sort} options={sortOptions} onSelect={(sort) => updateMemoPreferences({ sort })} colors={colors} language={language} />
            <Divider colors={colors} />
            <SwitchRow
              icon="align-left"
              label={l('Tampilan ringkas', 'Compact cards')}
              description={l('Tampilkan lebih banyak memo dalam satu layar.', 'Show more notes on one screen.')}
              value={memoPreferences.compact}
              onValueChange={(compact) => updateMemoPreferences({ compact })}
              colors={colors}
            />
          </SettingCard>
        </FadeSlideIn>

        <FadeSlideIn delay={110} distance={6}>
          <SectionTitle label={l('Penyimpanan', 'Storage')} colors={colors} />
          <SettingCard colors={colors} isDark={isDark}>
            <View style={styles.switchRow}>
              <View style={[styles.smallIcon, { backgroundColor: colors.tag }]}>
                <Feather name="smartphone" size={15} color={colors.primary} />
              </View>
              <View style={styles.switchCopy}>
                <Text style={[styles.switchTitle, { color: colors.text }]}>{l('Memori HP (Utama)', 'Phone Storage (Primary)')}</Text>
                <Text style={[styles.switchDescription, { color: colors.muted }]}>
                  {l('Semua catatan dan tugas tersimpan otomatis di perangkat ini tanpa perlu server.', 'All notes and tasks are saved automatically on this device.')}
                </Text>
              </View>
            </View>
            <Divider colors={colors} />
            <ActionRow
              icon="cloud"
              title={firebaseUid ? l('Cadangkan ke Google sekarang', 'Back up to Google now') : l('Cadangan Google (Opsional)', 'Google Backup (Optional)')}
              detail={
                firebaseUid
                  ? l('Terhubung dengan akun Google via Firebase.', 'Connected with Google via Firebase.')
                  : l('Opsional — masuk lewat Google di halaman Login jika ingin cadangan cloud.', 'Optional — sign in with Google on the Login screen for cloud backup.')
              }
              onPress={() => (firebaseUid ? void syncNow() : router.push('/login'))}
              colors={colors}
            />
          </SettingCard>
        </FadeSlideIn>

        <FadeSlideIn delay={140} distance={6}>
          <SectionTitle label={l('Pengingat', 'Reminders')} colors={colors} />
          <SettingCard colors={colors} isDark={isDark}>
            <SwitchRow icon="bell" label={l('Pengingat memo', 'Note reminders')} description={l('Tandai pengingat saat menulis.', 'Show reminders while writing.')} value={notificationPreferences.reminders} onValueChange={(reminders) => updateNotificationPreferences({ reminders })} colors={colors} />
            <Divider colors={colors} />
            <SwitchRow icon="moon" label={l('Jam tenang', 'Quiet hours')} description={l('Simpan waktu fokus tanpa gangguan.', 'Save a distraction-free period.')} value={notificationPreferences.quietHours} onValueChange={(quietHours) => updateNotificationPreferences({ quietHours })} colors={colors} />
          </SettingCard>
        </FadeSlideIn>

        <FadeSlideIn delay={165} distance={6}>
          <SectionTitle label={l('Data perangkat', 'Device data')} colors={colors} />
          <SettingCard colors={colors} isDark={isDark}>
            <ActionRow icon="refresh-cw" title={l('Pulihkan data contoh', 'Restore sample data')} detail={l('Kembalikan contoh memo, tugas, dan folder.', 'Bring back sample notes, tasks, and folders.')} onPress={confirmRestore} colors={colors} />
            <Divider colors={colors} />
            <ActionRow icon="trash-2" title={l('Hapus seluruh data lokal', 'Clear all local data')} detail={l('Kosongkan Memoa di memori HP ini.', 'Empty Memoa on this device.')} onPress={confirmClear} colors={colors} destructive />
          </SettingCard>

          <View style={styles.version}>
            <MaterialCommunityIcons name="leaf" size={14} color={colors.primary} />
            <Text style={[styles.versionText, { color: colors.muted }]}>Memoa</Text>
          </View>
        </FadeSlideIn>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionTitle({ label, colors }: { label: string; colors: ReturnType<typeof useMemoa>['colors'] }) {
  return <Text style={[styles.sectionTitle, { color: colors.text }]}>{label}</Text>;
}

function SettingCard({ children, colors, isDark }: { children: React.ReactNode; colors: ReturnType<typeof useMemoa>['colors']; isDark: boolean }) {
  return <View style={[styles.card, cardElevation(isDark, colors.shadow), { backgroundColor: colors.surface }]}>{children}</View>;
}

function CardLabel({ icon, label, colors }: { icon: React.ComponentProps<typeof Feather>['name']; label: string; colors: ReturnType<typeof useMemoa>['colors'] }) {
  return (
    <View style={styles.cardLabel}>
      <Feather name={icon} size={14} color={colors.primary} />
      <Text style={[styles.cardLabelText, { color: colors.text }]}>{label}</Text>
    </View>
  );
}

function ChoiceRow<T extends string>({ selected, options, onSelect, colors, language }: { selected: T; options: { value: T; id: string; en: string }[]; onSelect: (value: T) => void; colors: ReturnType<typeof useMemoa>['colors']; language: AppLanguage }) {
  return (
    <View style={[styles.choiceRow, { backgroundColor: colors.surfaceSoft }]}>
      {options.map((option) => (
        <Pressable key={option.value} onPress={() => onSelect(option.value)} style={[styles.choice, selected === option.value && { backgroundColor: colors.primary }]}>
          <Text numberOfLines={1} style={[styles.choiceText, { color: selected === option.value ? colors.onPrimary : colors.text }]}>
            {language === 'en' ? option.en : option.id}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function Divider({ colors }: { colors: ReturnType<typeof useMemoa>['colors'] }) {
  return <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />;
}

function SwitchRow({ icon, label, description, value, onValueChange, colors }: { icon: React.ComponentProps<typeof Feather>['name']; label: string; description: string; value: boolean; onValueChange: (next: boolean) => void; colors: ReturnType<typeof useMemoa>['colors'] }) {
  return (
    <View style={styles.switchRow}>
      <View style={[styles.smallIcon, { backgroundColor: colors.tag }]}><Feather name={icon} size={15} color={colors.primary} /></View>
      <View style={styles.switchCopy}>
        <Text style={[styles.switchTitle, { color: colors.text }]}>{label}</Text>
        <Text style={[styles.switchDescription, { color: colors.muted }]}>{description}</Text>
      </View>
      <Switch value={value} onValueChange={onValueChange} trackColor={{ false: colors.surfaceSoft, true: colors.primary }} thumbColor={colors.surface} accessibilityLabel={label} />
    </View>
  );
}

function ActionRow({ icon, title, detail, onPress, colors, destructive = false }: { icon: React.ComponentProps<typeof Feather>['name']; title: string; detail: string; onPress: () => void; colors: ReturnType<typeof useMemoa>['colors']; destructive?: boolean }) {
  const tone = destructive ? colors.danger : colors.primary;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.actionRow, pressed && styles.pressed]}>
      <View style={[styles.smallIcon, { backgroundColor: destructive ? `${colors.danger}1C` : colors.tag }]}><Feather name={icon} size={15} color={tone} /></View>
      <View style={styles.switchCopy}>
        <Text style={[styles.switchTitle, { color: destructive ? colors.danger : colors.text }]}>{title}</Text>
        <Text style={[styles.switchDescription, { color: colors.muted }]}>{detail}</Text>
      </View>
      <Feather name="chevron-right" size={17} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  topbar: { height: 68, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 38, height: 38, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '800' },
  content: { paddingHorizontal: 24, paddingBottom: 46 },
  profile: { minHeight: 86, borderRadius: 24, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 54, height: 54, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 23, fontWeight: '800' },
  profileCopy: { flex: 1 },
  profileName: { fontSize: 19, fontWeight: '800' },
  profileEmail: { marginTop: 2, opacity: 0.82, fontSize: 12, fontWeight: '600' },
  sectionTitle: { marginTop: 24, marginBottom: 10, fontSize: 17, fontWeight: '800' },
  card: { borderRadius: 24, padding: 16 },
  cardLabel: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  cardLabelText: { fontSize: 13, fontWeight: '800' },
  choiceRow: { height: 38, flexDirection: 'row', borderRadius: 14, padding: 3, marginTop: 10 },
  choice: { flex: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  choiceText: { fontSize: 11, fontWeight: '800' },
  divider: { height: 1, marginVertical: 15 },
  switchRow: { flexDirection: 'row', alignItems: 'center' },
  smallIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  switchCopy: { flex: 1, paddingRight: 8 },
  switchTitle: { fontSize: 13.5, fontWeight: '700' },
  switchDescription: { fontSize: 11, lineHeight: 15, marginTop: 2 },
  actionRow: { flexDirection: 'row', alignItems: 'center' },
  pressed: { opacity: 0.72 },
  version: { marginTop: 26, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  versionText: { fontSize: 11, fontWeight: '700' },
});
