import { AntDesign, Feather } from '@expo/vector-icons';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Brand } from '../components/Brand';
import { FadeSlideIn, ScalePressable } from '../components/Motion';
import { useMemoa } from '../context/MemoaContext';
import { googleOAuthConfig } from '../services/firebase';
import { cardElevation } from '../theme/tokens';

WebBrowser.maybeCompleteAuthSession();

export default function Login() {
  const {
    colors,
    isDark,
    language,
    signIn,
    loginWithGooglePopup,
    loginWithGoogleToken,
    firebaseConfigured,
  } = useMemoa();
  const l = (id: string, en: string) => (language === 'en' ? en : id);

  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasNativeGoogleClient = Boolean(
    googleOAuthConfig.webClientId || googleOAuthConfig.androidClientId || googleOAuthConfig.iosClientId,
  );

  const [request, , promptAsync] = Google.useIdTokenAuthRequest({
    clientId: googleOAuthConfig.webClientId || 'memoa-placeholder.apps.googleusercontent.com',
    androidClientId: googleOAuthConfig.androidClientId || undefined,
    iosClientId: googleOAuthConfig.iosClientId || undefined,
  });

  const startLocal = () => {
    signIn();
    router.replace('/home');
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    if (!firebaseConfigured) {
      setError(
        l(
          'Cadangan Google/Firebase bersifat opsional dan belum diaktifkan. Kamu bisa langsung mulai memakai penyimpanan memori HP di atas.',
          'Google/Firebase cloud backup is optional and not configured yet. You can start right away using local phone storage above.',
        ),
      );
      return;
    }
    if (Platform.OS === 'web') {
      setGoogleBusy(true);
      const result = await loginWithGooglePopup();
      setGoogleBusy(false);
      if (result.ok) router.replace('/home');
      else setError(result.error || l('Login Google gagal.', 'Google sign-in failed.'));
      return;
    }
    if (!hasNativeGoogleClient) {
      setError(
        l(
          'Client ID Google belum diisi untuk mode HP. Kamu tetap bisa langsung pakai penyimpanan memori HP.',
          'Google Client ID is not configured for mobile yet. You can use local phone storage right away.',
        ),
      );
      return;
    }
    if (!request) return;
    setGoogleBusy(true);
    try {
      const authResult = await promptAsync();
      if (authResult.type === 'success' && authResult.params?.id_token) {
        const result = await loginWithGoogleToken(authResult.params.id_token);
        if (result.ok) router.replace('/home');
        else setError(result.error || l('Login Google gagal.', 'Google sign-in failed.'));
      } else if (authResult.type === 'error') {
        setError(l('Login Google dibatalkan atau gagal.', 'Google sign-in was canceled or failed.'));
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <View style={styles.body}>
        <FadeSlideIn distance={12} style={styles.hero}>
          <Brand />
          <Text style={[styles.title, { color: colors.text }]}>Memoa</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>
            {l(
              'Semua catatan dan rencanamu tersimpan aman langsung di memori perangkat ini — cepat, pribadi, tanpa butuh internet.',
              'All your notes and plans stay safely on this device — fast, private, and ready offline.',
            )}
          </Text>
        </FadeSlideIn>

        <FadeSlideIn delay={80} distance={14} style={styles.actions}>
          <ScalePressable
            onPress={startLocal}
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            accessibilityRole="button"
          >
            <Feather name="smartphone" size={18} color={colors.onPrimary} />
            <Text style={[styles.primaryBtnText, { color: colors.onPrimary }]}>
              {l('Mulai di Perangkat Ini', 'Start on This Device')}
            </Text>
          </ScalePressable>

          <ScalePressable
            disabled={googleBusy}
            onPress={() => void handleGoogleSignIn()}
            style={[
              styles.googleBtn,
              cardElevation(isDark, colors.shadow),
              { backgroundColor: colors.surface },
              googleBusy && { opacity: 0.7 },
            ]}
            accessibilityRole="button"
          >
            {googleBusy ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : (
              <>
                <AntDesign name="google" size={17} color="#DB4437" />
                <Text style={[styles.googleBtnText, { color: colors.text }]}>
                  {l('Masuk dengan Google (Opsional)', 'Sign in with Google (Optional)')}
                </Text>
              </>
            )}
          </ScalePressable>

          {error && (
            <View style={[styles.notice, { backgroundColor: colors.surfaceSoft }]}>
              <Feather name="info" size={15} color={colors.primary} />
              <Text style={[styles.noticeText, { color: colors.muted }]}>{error}</Text>
            </View>
          )}
        </FadeSlideIn>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  body: { flex: 1, paddingHorizontal: 28, justifyContent: 'space-between', paddingVertical: 40 },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 34, fontWeight: '800', marginTop: 18, letterSpacing: -0.5 },
  subtitle: { fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: 12, maxWidth: 300, fontWeight: '500' },
  actions: { gap: 12 },
  primaryBtn: { height: 54, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryBtnText: { fontSize: 15, fontWeight: '800' },
  googleBtn: { height: 52, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  googleBtnText: { fontSize: 13.5, fontWeight: '700' },
  notice: { borderRadius: 16, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginTop: 4 },
  noticeText: { flex: 1, fontSize: 11.5, lineHeight: 17, fontWeight: '500' },
});
