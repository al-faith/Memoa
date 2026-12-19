import { AntDesign, Feather } from '@expo/vector-icons';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Brand } from '../components/Brand';
import { FadeSlideIn, ScalePressable } from '../components/Motion';
import { useMemoa } from '../context/MemoaContext';
import { googleOAuthConfig } from '../services/firebase';
import { cardElevation } from '../theme/tokens';
import { showAlert } from '../utils/alert';

WebBrowser.maybeCompleteAuthSession();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const {
    colors,
    isDark,
    language,
    signIn,
    loginAccount,
    registerAccount,
    loginWithGooglePopup,
    loginWithGoogleToken,
    firebaseConfigured,
    t,
  } = useMemoa();
  const l = (id: string, en: string) => (language === 'en' ? en : id);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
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

  const switchMode = () => {
    setError(null);
    setMode((current) => (current === 'login' ? 'register' : 'login'));
  };

  const handleSubmit = async () => {
    setError(null);
    const cleanEmail = email.trim();
    const cleanName = name.trim();
    if (!cleanEmail || !password) {
      setError(l('Masukkan email dan password untuk melanjutkan.', 'Enter an email and password to continue.'));
      return;
    }
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError(l('Format email tidak valid.', 'Invalid email format.'));
      return;
    }
    if (mode === 'register') {
      if (!cleanName) {
        setError(l('Masukkan nama terlebih dahulu.', 'Enter your name first.'));
        return;
      }
      if (cleanName.length > 80) {
        setError(l('Nama maksimal 80 karakter.', 'Name must be 80 characters or fewer.'));
        return;
      }
      if (password.length < 6) {
        setError(l('Password minimal 6 karakter.', 'Password must be at least 6 characters.'));
        return;
      }
      if (password.length > 200) {
        setError(l('Password maksimal 200 karakter.', 'Password must be 200 characters or fewer.'));
        return;
      }
    }
    setBusy(true);
    try {
      const result =
        mode === 'register'
          ? await registerAccount({ name: cleanName, email: cleanEmail, password })
          : await loginAccount({ email: cleanEmail, password });
      if (result.ok) {
        router.replace('/home');
      } else {
        setError(result.error || l('Autentikasi gagal. Coba lagi.', 'Authentication failed. Please try again.'));
      }
    } finally {
      setBusy(false);
    }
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

  const handleForgotPassword = () => {
    showAlert(t('forgottenTitle'), t('forgottenBody'));
  };

  const anyBusy = busy || googleBusy;

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollBody}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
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

          <FadeSlideIn delay={80} distance={14} style={styles.form}>
            <Text style={[styles.formTitle, { color: colors.text }]}>
              {mode === 'register' ? l('Buat akun baru', 'Create a new account') : t('loginWelcome')}
            </Text>

            {mode === 'register' && (
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.muted }]}>{l('Nama', 'Name')}</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder={l('Nama lengkap', 'Full name')}
                  placeholderTextColor={colors.muted}
                  autoCapitalize="words"
                  autoComplete="name"
                  textContentType="name"
                  editable={!anyBusy}
                  returnKeyType="next"
                  accessibilityLabel={l('Nama', 'Name')}
                  style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
                />
              </View>
            )}

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.muted }]}>{t('email')}</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder={t('emailPlaceholder')}
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                editable={!anyBusy}
                returnKeyType="next"
                accessibilityLabel={t('email')}
                style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
              />
            </View>

            <View style={styles.field}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, { color: colors.muted }]}>{t('password')}</Text>
                {mode === 'login' && (
                  <ScalePressable
                    onPress={handleForgotPassword}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={t('forgot')}
                    style={styles.forgotBtn}
                  >
                    <Text style={[styles.link, { color: colors.primary }]}>{t('forgot')}</Text>
                  </ScalePressable>
                )}
              </View>
              <View style={styles.passwordRow}>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder={t('passwordPlaceholder')}
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  textContentType={mode === 'register' ? 'newPassword' : 'password'}
                  secureTextEntry={!showPassword}
                  editable={!anyBusy}
                  returnKeyType="done"
                  onSubmitEditing={() => void handleSubmit()}
                  accessibilityLabel={t('password')}
                  style={[styles.input, styles.passwordInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
                />
                <ScalePressable
                  onPress={() => setShowPassword((current) => !current)}
                  style={styles.eyeBtn}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? l('Sembunyikan password', 'Hide password') : l('Tampilkan password', 'Show password')
                  }
                >
                  <Feather name={showPassword ? 'eye-off' : 'eye'} size={18} color={colors.muted} />
                </ScalePressable>
              </View>
            </View>

            {error && (
              <View style={[styles.notice, { backgroundColor: colors.surfaceSoft }]} accessibilityRole="alert">
                <Feather name="info" size={15} color={colors.primary} />
                <Text style={[styles.noticeText, { color: colors.muted }]}>{error}</Text>
              </View>
            )}

            <ScalePressable
              disabled={anyBusy}
              onPress={() => void handleSubmit()}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }, anyBusy && styles.disabled]}
              accessibilityRole="button"
              accessibilityLabel={mode === 'register' ? l('Daftar', 'Create account') : t('login')}
              accessibilityState={{ disabled: anyBusy, busy }}
            >
              {busy ? (
                <ActivityIndicator color={colors.onPrimary} size="small" />
              ) : (
                <>
                  <Feather name={mode === 'register' ? 'user-plus' : 'log-in'} size={18} color={colors.onPrimary} />
                  <Text style={[styles.primaryBtnText, { color: colors.onPrimary }]}>
                    {mode === 'register' ? l('Daftar', 'Create account') : t('login')}
                  </Text>
                </>
              )}
            </ScalePressable>

            <ScalePressable
              disabled={anyBusy}
              onPress={switchMode}
              style={styles.switchBtn}
              accessibilityRole="button"
              accessibilityLabel={
                mode === 'register' ? l('Sudah punya akun? Masuk', 'Already have an account? Sign in') : l('Belum punya akun? Daftar', 'No account yet? Sign up')
              }
            >
              <Text style={[styles.switchText, { color: colors.muted }]}>
                {mode === 'register' ? l('Sudah punya akun?', 'Already have an account?') : l('Belum punya akun?', 'No account yet?')}{' '}
                <Text style={{ color: colors.primary, fontWeight: '800' }}>
                  {mode === 'register' ? t('login') : l('Daftar', 'Sign up')}
                </Text>
              </Text>
            </ScalePressable>

            <View style={styles.dividerRow}>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Text style={[styles.dividerText, { color: colors.muted }]}>{t('orContinue')}</Text>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
            </View>

            <ScalePressable
              onPress={startLocal}
              style={[styles.secondaryBtn, { backgroundColor: colors.primary }]}
              accessibilityRole="button"
              accessibilityLabel={l('Mulai di Perangkat Ini', 'Start on This Device')}
            >
              <Feather name="smartphone" size={18} color={colors.onPrimary} />
              <Text style={[styles.primaryBtnText, { color: colors.onPrimary }]}>
                {l('Mulai di Perangkat Ini', 'Start on This Device')}
              </Text>
            </ScalePressable>

            <ScalePressable
              disabled={anyBusy}
              onPress={() => void handleGoogleSignIn()}
              style={[
                styles.googleBtn,
                cardElevation(isDark, colors.shadow),
                { backgroundColor: colors.surface },
                anyBusy && styles.disabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel={l('Masuk dengan Google (Opsional)', 'Sign in with Google (Optional)')}
              accessibilityState={{ disabled: anyBusy, busy: googleBusy }}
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
          </FadeSlideIn>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  flex: { flex: 1 },
  scrollBody: { flexGrow: 1, paddingHorizontal: 24, paddingVertical: 28, justifyContent: 'center', gap: 24 },
  hero: { alignItems: 'center' },
  title: { fontSize: 34, fontWeight: '800', marginTop: 14, letterSpacing: -0.5 },
  subtitle: { fontSize: 13.5, lineHeight: 21, textAlign: 'center', marginTop: 10, maxWidth: 320, fontWeight: '500' },
  form: { gap: 12 },
  formTitle: { fontSize: 18, fontWeight: '800', marginBottom: 2 },
  field: { gap: 6 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 12.5, fontWeight: '700' },
  input: { minHeight: 50, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, fontSize: 14.5, fontWeight: '500' },
  passwordRow: { position: 'relative', justifyContent: 'center' },
  passwordInput: { paddingRight: 46 },
  eyeBtn: { position: 'absolute', right: 6, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  forgotBtn: { minHeight: 32, justifyContent: 'center', paddingHorizontal: 4 },
  link: { fontSize: 12.5, fontWeight: '700' },
  notice: { borderRadius: 16, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  noticeText: { flex: 1, fontSize: 12, lineHeight: 17.5, fontWeight: '500' },
  primaryBtn: { minHeight: 52, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryBtnText: { fontSize: 15, fontWeight: '800' },
  secondaryBtn: { minHeight: 52, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  switchBtn: { minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  switchText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 2 },
  divider: { flex: 1, height: StyleSheet.hairlineWidth },
  dividerText: { fontSize: 11.5, fontWeight: '600' },
  googleBtn: { minHeight: 52, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  googleBtnText: { fontSize: 13.5, fontWeight: '700' },
  disabled: { opacity: 0.65 },
});
