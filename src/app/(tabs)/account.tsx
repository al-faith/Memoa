import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMemoa } from '../../context/MemoaContext';

export default function AccountScreen() {
  const { tasks, memos, folders, profile, colors, language, signOut } = useMemoa();
  const insets = useSafeAreaInsets();
  const isEnglish = language === 'en';
  const l = (id: string, en: string) => isEnglish ? en : id;
  const done = tasks.filter((task) => task.completed).length;
  const progress = tasks.length ? (done / tasks.length) * 100 : 0;
  const activeMemos = memos.filter((memo) => !memo.archived);
  const checklistTotal = activeMemos.reduce((total, memo) => total + memo.checklist.length, 0);
  const checklistDone = activeMemos.reduce((total, memo) => total + memo.checklist.filter((item) => item.completed).length, 0);
  const confirmSignOut = () => Alert.alert(
    l('Keluar dari demo?', 'Exit demo?'),
    l('Data Memoa tetap tersimpan di perangkat ini.', 'Your Memoa data stays on this device.'),
    [
      { text: l('Batal', 'Cancel'), style: 'cancel' },
      { text: l('Keluar', 'Exit'), style: 'destructive', onPress: () => { signOut(); router.replace('/login'); } },
    ],
  );

  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top']}>
    <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 10) + 104 }]} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{l('Akun', 'Account')}</Text>
        <Pressable onPress={() => router.push('/settings')} style={[styles.settings, { borderColor: colors.border }]} accessibilityLabel={l('Buka pengaturan', 'Open settings')}>
          <Feather name="settings" size={19} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <Pressable onPress={() => router.push('/profile-form')} style={[styles.profile, { backgroundColor: colors.primary }]}>
          <View style={[styles.profileAvatar, { backgroundColor: colors.surface }]}><Text style={[styles.avatarLetter, { color: colors.text }]}>{profile.initials}</Text></View>
          <View style={styles.profileCopy}><Text style={[styles.userName, { color: colors.onPrimary }]}>{profile.name}</Text><Text style={[styles.email, { color: colors.onPrimary }]} numberOfLines={1}>{profile.email}</Text></View>
          <Feather name="edit-3" size={17} color={colors.onPrimary} />
        </Pressable>

        <View style={[styles.progressCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <View style={styles.cardTitleRow}><Text style={[styles.progressTitle, { color: colors.text }]}>{l('Progres hari ini', 'Today’s progress')}</Text><Text style={[styles.percent, { color: colors.primary }]}>{Math.round(progress)}%</Text></View>
          <View style={[styles.track, { backgroundColor: colors.tag }]}><View style={[styles.fill, { width: `${progress}%`, backgroundColor: colors.success }]} /></View>
          <Text style={[styles.progressText, { color: colors.muted }]}>{done} {l('dari', 'of')} {tasks.length} {l('tugas yang selesai', 'tasks completed')}</Text>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>{l('Ruang Memoa', 'Memoa space')}</Text>
        <View style={styles.statsRow}>
          <Stat icon="book-open" number={activeMemos.length} label={l('Memo aktif', 'Active memos')} colors={colors} />
          <Stat icon="bookmark" number={memos.filter((memo) => memo.pinned).length} label={l('Disematkan', 'Pinned')} colors={colors} />
          <Stat icon="check-square" number={checklistTotal ? `${checklistDone}/${checklistTotal}` : '—'} label={l('Checklist', 'Checklist')} colors={colors} />
        </View>

        <Pressable onPress={() => router.push('/folders')} style={[styles.folderLink, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <View style={[styles.folderIcon, { backgroundColor: colors.tag }]}><MaterialCommunityIcons name="folder-outline" size={20} color={colors.primary} /></View>
          <View style={styles.folderCopy}><Text style={[styles.folderTitle, { color: colors.text }]}>{l('Kelola folder', 'Manage folders')}</Text><Text style={[styles.folderSubtitle, { color: colors.muted }]}>{folders.length} {l('folder untuk merapikan memo', 'folders to organize your memos')}</Text></View>
          <Feather name="chevron-right" size={20} color={colors.muted} />
        </Pressable>

        <Pressable onPress={() => router.push('/settings')} style={[styles.preferenceLink, { borderColor: colors.border }]}>
          <Feather name="sliders" size={18} color={colors.text} /><Text style={[styles.preferenceText, { color: colors.text }]}>{l('Pengaturan Memoa', 'Memoa settings')}</Text><Feather name="chevron-right" size={18} color={colors.muted} />
        </Pressable>
        <Pressable onPress={confirmSignOut} style={[styles.logout, { borderColor: colors.border }]} accessibilityRole="button" accessibilityLabel={l('Keluar dari demo', 'Exit demo')}><Feather name="log-out" size={17} color={colors.text} /><Text style={[styles.logoutText, { color: colors.text }]}>{l('Keluar dari demo', 'Exit demo')}</Text></Pressable>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

function Stat({ icon, number, label, colors }: { icon: React.ComponentProps<typeof Feather>['name']; number: string | number; label: string; colors: ReturnType<typeof useMemoa>['colors'] }) {
  return <View style={[styles.stat, { backgroundColor: colors.surface, borderColor: colors.border }]}><Feather name={icon} size={15} color={colors.primary} /><Text style={[styles.statNumber, { color: colors.text }]}>{number}</Text><Text style={[styles.statLabel, { color: colors.muted }]} numberOfLines={1}>{label}</Text></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  scroll: {},
  header: { height: 92, paddingHorizontal: 32, justifyContent: 'space-between', alignItems: 'center', flexDirection: 'row' },
  title: { fontSize: 25, fontWeight: '800' },
  settings: { height: 36, width: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 30 },
  profile: { minHeight: 90, borderRadius: 28, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 16 },
  profileAvatar: { height: 59, width: 59, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  avatarLetter: { fontWeight: '800', fontSize: 27 },
  profileCopy: { flex: 1 },
  userName: { fontWeight: '800', fontSize: 19 },
  email: { opacity: 0.76, fontSize: 13, marginTop: 2 },
  progressCard: { borderWidth: 1.3, borderRadius: 29, marginTop: 23, padding: 20 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 13 },
  progressTitle: { fontSize: 19, fontWeight: '800' },
  percent: { fontSize: 13, fontWeight: '800' },
  track: { height: 12, borderRadius: 8, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 8 },
  progressText: { fontSize: 12, marginTop: 10 },
  sectionTitle: { fontSize: 23, fontWeight: '800', marginTop: 30, marginBottom: 14 },
  statsRow: { flexDirection: 'row', gap: 9 },
  stat: { flex: 1, height: 92, borderRadius: 19, borderWidth: 1.2, padding: 12 },
  statNumber: { fontSize: 19, fontWeight: '800', marginTop: 7 },
  statLabel: { fontSize: 9, fontWeight: '700', marginTop: 2 },
  folderLink: { minHeight: 72, borderRadius: 22, borderWidth: 1.2, marginTop: 15, flexDirection: 'row', alignItems: 'center', padding: 13 },
  folderIcon: { height: 40, width: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  folderCopy: { flex: 1 },
  folderTitle: { fontSize: 14, fontWeight: '800' },
  folderSubtitle: { fontSize: 10, marginTop: 2 },
  preferenceLink: { height: 52, borderRadius: 17, borderWidth: 1.1, marginTop: 18, paddingHorizontal: 15, alignItems: 'center', flexDirection: 'row', gap: 10 },
  preferenceText: { fontSize: 13, fontWeight: '800', flex: 1 },
  logout: { height: 49, borderRadius: 17, borderWidth: 1, marginTop: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  logoutText: { fontSize: 13, fontWeight: '800' },
});
