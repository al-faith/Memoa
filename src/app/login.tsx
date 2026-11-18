import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Brand } from '../components/Brand';
import { useMemoa } from '../context/MemoaContext';
import { copy } from '../i18n';

export default function Login() {
  const { colors, language, signIn } = useMemoa();
  const t = (key: Parameters<typeof copy>[1]) => copy(language, key);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert(t('loginMissingTitle'), t('loginMissingBody'));
      return;
    }
    signIn();
    router.replace('/home');
  };
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.primary }]}>
      <View style={styles.header}><Brand compact /><Text style={[styles.name, { color: colors.onPrimary }]}>Memoa</Text></View>
      <View style={[styles.card, { backgroundColor: colors.background }]}>
        <Text style={[styles.welcome, { color: colors.muted }]}>{t('loginWelcome')}</Text>
        <Text style={[styles.label, { color: colors.text }]}>{t('email')}</Text>
        <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" style={[styles.input, { borderColor: colors.border, color: colors.text, backgroundColor: colors.input }]} placeholder={t('emailPlaceholder')} placeholderTextColor={colors.muted} keyboardType="email-address" />
        <View style={styles.passwordLabel}><Text style={[styles.label, { color: colors.text }]}>{t('password')}</Text><Pressable onPress={() => Alert.alert(t('forgottenTitle'), t('forgottenBody'))}><Text style={[styles.forgot, { color: colors.text }]}>{t('forgot')}</Text></Pressable></View>
        <View style={[styles.passwordField, { borderColor: colors.border, backgroundColor: colors.input }]}><TextInput value={password} onChangeText={setPassword} secureTextEntry={!showPassword} style={[styles.passwordInput, { color: colors.text }]} placeholder={t('passwordPlaceholder')} placeholderTextColor={colors.muted} /><Pressable onPress={() => setShowPassword(!showPassword)}><Feather name={showPassword ? 'eye' : 'eye-off'} color={colors.muted} size={21} /></Pressable></View>
        <Pressable onPress={login} style={[styles.loginButton, { backgroundColor: colors.primary }]}><Text style={[styles.loginText, { color: colors.onPrimary }]}>{t('login')}</Text></Pressable>
        <View style={styles.or}><View style={[styles.line, { backgroundColor: colors.border }]} /><Text style={[styles.orText, { color: colors.muted }]}>{t('orContinue')}</Text><View style={[styles.line, { backgroundColor: colors.border }]} /></View>
        <View style={styles.options}>{['mail', 'key', 'lock'].map((icon) => <Pressable key={icon} onPress={() => { signIn(); router.replace('/home'); }} style={[styles.option, { borderColor: colors.border }]}><Feather name={icon as 'mail'} color={colors.text} size={22} /></Pressable>)}</View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 25 },
  name: { fontSize: 31, fontWeight: '800' },
  card: { flex: 1, borderTopLeftRadius: 46, borderTopRightRadius: 46, paddingHorizontal: 22, paddingTop: 33 },
  welcome: { textAlign: 'center', fontSize: 16, fontWeight: '600', marginBottom: 44 },
  label: { fontSize: 16, fontWeight: '700', margin: 4 },
  input: { height: 49, borderWidth: 1, borderRadius: 26, paddingHorizontal: 26, fontSize: 15, marginBottom: 26 },
  passwordLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  forgot: { fontSize: 12, fontWeight: '600' },
  passwordField: { height: 49, borderWidth: 1, borderRadius: 26, paddingHorizontal: 26, flexDirection: 'row', alignItems: 'center' },
  passwordInput: { flex: 1, fontSize: 15 },
  loginButton: { alignSelf: 'center', marginTop: 'auto', width: 145, height: 50, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  loginText: { fontSize: 17, fontWeight: '800' },
  or: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 27 },
  line: { height: 1, flex: 1 },
  orText: { fontSize: 10 },
  options: { flexDirection: 'row', justifyContent: 'center', gap: 22, marginTop: 22, marginBottom: 20 },
  option: { height: 45, width: 45, borderRadius: 23, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
