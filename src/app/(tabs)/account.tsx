import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedProgressBar, FadeSlideIn, ScalePressable, TabFadeWrapper } from '../../components/Motion';
import { useMemoa } from '../../context/MemoaContext';
import { cardElevation } from '../../theme/tokens';
import { showAlert } from '../../utils/alert';

export default function AccountScreen() {
  const {
    tasks,
    memos,
    folders,
    profile,
    colors,
    isDark,
    language,
    signOut,
    firebaseUid,
    authToken,
    lastSyncedAt,
    syncNow,
  } = useMemoa();
  const cloudConnected = Boolean(firebaseUid || authToken);
  const insets = useSafeAreaInsets();
  const isEnglish = language === 'en';
  const l = (id: string, en: string) => (isEnglish ? en : id);
  const done = tasks.filter((task) => task.completed).length;
  const progress = tasks.length ? (done / tasks.length) * 100 : 0;
  const activeMemos = memos.filter((memo) => !memo.archived);
  const totalBlocks = activeMemos.reduce((sum, memo) => sum + memo.blocks.length, 0);
  const lastSyncLabel = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString(isEnglish ? 'en-US' : 'id-ID', { hour: '2-digit', minute: '2-digit' })
    : null;

  const confirmSignOut = () =>
    showAlert(
      l('Kembali ke halaman masuk?', 'Return to welcome screen?'),
      l('Semua catatan dan tugas tetap tersimpan aman di memori HP ini.', 'All your notes and tasks remain safely stored on this phone.'),
      [
        { text: l('Batal', 'Cancel'), style: 'cancel' },
        {
          text: l('Keluar', 'Sign out'),
          style: 'destructive',
          onPress: () => {
            signOut();
            router.replace('/login');
          },
        },
      ],
    );

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top']}>
      <TabFadeWrapper>
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 10) + 108 }]} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{l('Akun', 'Account')}</Text>
            <ScalePressable onPress={() => router.push('/settings')} style={[styles.settings, { backgroundColor: colors.surfaceSoft }]} accessibilityRole="button" accessibilityLabel={l('Buka pengaturan', 'Open settings')}>
              <Feather name="settings" size={18} color={colors.text} />
            </ScalePressable>
          </View>

          <View style={styles.content}>
            <FadeSlideIn distance={6}>
              <ScalePressable onPress={() => router.push('/profile-form')} style={[styles.profile, { backgroundColor: colors.primary }]} accessibilityRole="button" accessibilityLabel={l('Ubah profil', 'Edit profile')}>
                <View style={[styles.profileAvatar, { backgroundColor: colors.surface }]}>
                  <Text style={[styles.avatarLetter, { color: colors.primaryStrong }]}>{profile.initials || 'M'}</Text>
                </View>
                <View style={styles.profileCopy}>
                  <Text style={[styles.userName, { color: colors.onPrimary }]} numberOfLines={1}>{profile.name || l('Belum ada nama', 'No name yet')}</Text>
                  <Text style={[styles.email, { color: colors.onPrimary }]} numberOfLines={1}>{profile.email || l('Atur profilmu', 'Set up your profile')}</Text>
                </View>
                <Feather name="edit-3" size={17} color={colors.onPrimary} />
              </ScalePressable>
            </FadeSlideIn>

            {/* Primary Storage Status: Memori HP + Optional Google Cloud */}
            <FadeSlideIn delay={40} distance={6}>
              <View style={[styles.storageCard, cardElevation(isDark, colors.shadow), { backgroundColor: colors.surface }]}>
                <View style={[styles.storageIcon, { backgroundColor: colors.tag }]}>
                  <Feather name={cloudConnected ? 'cloud' : 'smartphone'} size={18} color={colors.primary} />
                </View>
                <View style={styles.storageCopy}>
                  <Text style={[styles.storageTitle, { color: colors.text }]}>
                    {firebaseUid
                      ? l('Memori HP + Cadangan Google', 'Phone Storage + Google Backup')
                      : authToken
                        ? l('Memori HP + Server Memoa', 'Phone Storage + Memoa Server')
                        : l('Tersimpan di Memori HP', 'Saved on Phone Storage')}
                  </Text>
                  <Text style={[styles.storageSubtitle, { color: colors.muted }]}>
                    {firebaseUid
                      ? lastSyncLabel
                        ? `${l('Terakhir dicadangkan', 'Last backed up')} ${lastSyncLabel}`
                        : l('Terhubung dengan akun Google', 'Connected with Google')
                      : authToken
                        ? lastSyncLabel
                          ? `${l('Terakhir disinkronkan', 'Last synced')} ${lastSyncLabel}`
                          : l('Terhubung dengan server Memoa', 'Connected to the Memoa server')
                        : l('Otomatis tersimpan lokal. Login bersifat opsional.', 'Saved locally automatically. Sign-in is optional.')}
                  </Text>
                </View>
                {cloudConnected && (
                  <ScalePressable onPress={() => void syncNow()} style={[styles.syncBtn, { backgroundColor: colors.tag }]} accessibilityRole="button" accessibilityLabel={l('Sinkronkan sekarang', 'Sync now')}>
                    <Feather name="refresh-cw" size={14} color={colors.primary} />
                  </ScalePressable>
                )}
              </View>
            </FadeSlideIn>

            <FadeSlideIn delay={75} distance={6}>
              <View style={[styles.progressCard, cardElevation(isDark, colors.shadow), { backgroundColor: colors.surface }]}>
                <View style={styles.cardTitleRow}>
                  <Text style={[styles.progressTitle, { color: colors.text }]}>{l('Progres hari ini', "Today's progress")}</Text>
                  <Text style={[styles.percent, { color: colors.primary }]}>{Math.round(progress)}%</Text>
                </View>
                <AnimatedProgressBar progress={progress} trackColor={colors.surfaceSoft} fillColor={colors.success} height={8} borderRadius={6} />
                <Text style={[styles.progressText, { color: colors.muted }]}>
                  {done} {l('dari', 'of')} {tasks.length} {l('tugas selesai', 'tasks completed')}
                </Text>
              </View>
            </FadeSlideIn>

            <FadeSlideIn delay={110} distance={6}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>{l('Ringkasan', 'Overview')}</Text>
              <View style={styles.statsRow}>
                <Stat icon="book-open" number={activeMemos.length} label={l('Memo', 'Notes')} colors={colors} isDark={isDark} />
                <Stat icon="layers" number={totalBlocks} label={l('Elemen', 'Blocks')} colors={colors} isDark={isDark} />
                <Stat icon="bookmark" number={memos.filter((memo) => memo.pinned).length} label={l('Pin', 'Pinned')} colors={colors} isDark={isDark} />
              </View>
            </FadeSlideIn>

            <FadeSlideIn delay={140} distance={6}>
              <ScalePressable onPress={() => router.push('/folders')} style={[styles.menuCard, cardElevation(isDark, colors.shadow), { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel={l('Kelola folder', 'Manage folders')}>
                <View style={[styles.menuIcon, { backgroundColor: colors.tag }]}>
                  <MaterialCommunityIcons name="folder-outline" size={19} color={colors.primary} />
                </View>
                <View style={styles.menuCopy}>
                  <Text style={[styles.menuTitle, { color: colors.text }]}>{l('Kelola folder', 'Manage folders')}</Text>
                  <Text style={[styles.menuSubtitle, { color: colors.muted }]}>{folders.length} {l('folder tersimpan', 'folders')}</Text>
                </View>
                <Feather name="chevron-right" size={18} color={colors.muted} />
              </ScalePressable>

              <ScalePressable onPress={() => router.push('/settings')} style={[styles.menuRow, cardElevation(isDark, colors.shadow), { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel={l('Pengaturan', 'Settings')}>
                <Feather name="sliders" size={17} color={colors.primary} />
                <Text style={[styles.menuRowText, { color: colors.text }]}>{l('Pengaturan', 'Settings')}</Text>
                <Feather name="chevron-right" size={17} color={colors.muted} />
              </ScalePressable>

              <ScalePressable onPress={confirmSignOut} style={[styles.logout, { backgroundColor: colors.surfaceSoft }]} accessibilityRole="button" accessibilityLabel={l('Keluar', 'Sign out')}>
                <Feather name="log-out" size={16} color={colors.danger} />
                <Text style={[styles.logoutText, { color: colors.danger }]}>{l('Keluar', 'Sign out')}</Text>
              </ScalePressable>
            </FadeSlideIn>
          </View>
        </ScrollView>
      </TabFadeWrapper>
    </SafeAreaView>
  );
}

function Stat({ icon, number, label, colors, isDark }: { icon: React.ComponentProps<typeof Feather>['name']; number: string | number; label: string; colors: ReturnType<typeof useMemoa>['colors']; isDark: boolean }) {
  return (
    <View style={[styles.stat, cardElevation(isDark, colors.shadow), { backgroundColor: colors.surface }]}>
      <Feather name={icon} size={15} color={colors.primary} />
      <Text style={[styles.statNumber, { color: colors.text }]}>{number}</Text>
      <Text style={[styles.statLabel, { color: colors.muted }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  scroll: {},
  header: { height: 74, paddingHorizontal: 24, justifyContent: 'space-between', alignItems: 'center', flexDirection: 'row' },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.4 },
  settings: { height: 38, width: 38, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24 },
  profile: { minHeight: 86, borderRadius: 24, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 15 },
  profileAvatar: { height: 54, width: 54, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  avatarLetter: { fontWeight: '800', fontSize: 23 },
  profileCopy: { flex: 1 },
  userName: { fontWeight: '800', fontSize: 19 },
  email: { opacity: 0.82, fontSize: 12, marginTop: 2 },
  storageCard: { marginTop: 14, borderRadius: 22, padding: 15, flexDirection: 'row', alignItems: 'center', gap: 12 },
  storageIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  storageCopy: { flex: 1, minWidth: 0 },
  storageTitle: { fontSize: 13.5, fontWeight: '800' },
  storageSubtitle: { fontSize: 11, lineHeight: 15, marginTop: 2 },
  syncBtn: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  progressCard: { borderRadius: 24, marginTop: 14, padding: 18 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  progressTitle: { fontSize: 16, fontWeight: '800' },
  percent: { fontSize: 13, fontWeight: '800' },
  progressText: { fontSize: 11.5, marginTop: 10 },
  sectionTitle: { fontSize: 17, fontWeight: '800', marginTop: 24, marginBottom: 12 },
  statsRow: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, height: 88, borderRadius: 20, padding: 13 },
  statNumber: { fontSize: 20, fontWeight: '800', marginTop: 7 },
  statLabel: { fontSize: 10, fontWeight: '700', marginTop: 2 },
  menuCard: { minHeight: 68, borderRadius: 22, marginTop: 14, flexDirection: 'row', alignItems: 'center', padding: 14 },
  menuIcon: { height: 40, width: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  menuCopy: { flex: 1 },
  menuTitle: { fontSize: 14, fontWeight: '800' },
  menuSubtitle: { fontSize: 11, marginTop: 2 },
  menuRow: { height: 54, borderRadius: 18, marginTop: 10, paddingHorizontal: 16, alignItems: 'center', flexDirection: 'row', gap: 11 },
  menuRowText: { fontSize: 13.5, fontWeight: '700', flex: 1 },
  logout: { height: 48, borderRadius: 18, marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  logoutText: { fontSize: 13, fontWeight: '800' },
});
