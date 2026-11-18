import { Feather } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Brand } from '../components/Brand';
import { useMemoa } from '../context/MemoaContext';
import { copy } from '../i18n';

type OnboardingIcon = 'heart' | 'check-square' | 'book-open' | 'sun';
type Slide = { icon: OnboardingIcon; title: string; body: string };

const indonesianSlides: Slide[] = [
  { icon: 'heart', title: 'Satu ruang tenang untuk\nsemua catatan dan\nrencanamu.', body: 'Simpan semuanya tanpa merasa penuh.' },
  { icon: 'check-square', title: 'Atur tugas kecilmu\nsatu per satu.', body: 'Setiap langkah pantas untuk dirayakan.' },
  { icon: 'book-open', title: 'Tulis pikiran yang\nperlu kamu ingat.', body: 'Memoa menjaga ide tetap dekat.' },
  { icon: 'sun', title: 'Buat hari terasa\nlebih ringan.', body: 'Mulai ruang tenangmu hari ini.' },
];

const englishSlides: Slide[] = [
  { icon: 'heart', title: 'One calm space for\nall your notes and\nplans.', body: 'Keep everything without feeling overwhelmed.' },
  { icon: 'check-square', title: 'Organize small tasks\none at a time.', body: 'Every step is worth celebrating.' },
  { icon: 'book-open', title: 'Write thoughts you\nwant to remember.', body: 'Memoa keeps your ideas close.' },
  { icon: 'sun', title: 'Make your day feel\na little lighter.', body: 'Start your calm space today.' },
];

export default function Welcome() {
  const [step, setStep] = useState(0);
  const { colors, language, isReady, hasOnboarded, isSignedIn, completeOnboarding } = useMemoa();
  const slides = language === 'en' ? englishSlides : indonesianSlides;
  const slide = slides[step];
  const next = () => {
    if (step === slides.length - 1) {
      completeOnboarding();
      router.replace('/login');
      return;
    }
    setStep((current) => current + 1);
  };

  if (!isReady) return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} />;
  if (isSignedIn) return <Redirect href="/home" />;
  if (hasOnboarded) return <Redirect href="/login" />;

  return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]}>
    <View style={styles.brandArea}><Brand /><View style={[styles.slideGlyph, { backgroundColor: colors.tag }]}><Feather name={slide.icon} size={29} color={colors.primary} /></View><Text style={[styles.body, { color: colors.muted }]}>{slide.body}</Text></View>
    <View style={[styles.panel, { backgroundColor: colors.primary }]}><View style={[styles.orb, styles.orbLeft, { backgroundColor: colors.surface }]} /><View style={[styles.orb, styles.orbRight, { backgroundColor: colors.surface }]} /><Text style={[styles.message, { color: colors.onPrimary }]}>{slide.title}</Text><View style={styles.dots}>{slides.map((_, index) => <View key={index} style={[styles.dot, { backgroundColor: colors.tag }, index === step && { backgroundColor: colors.surface }]} />)}</View><Pressable onPress={next} style={({ pressed }) => [styles.nextButton, { backgroundColor: colors.surface }, pressed && styles.pressed]} accessibilityRole="button"><Text style={[styles.nextText, { color: colors.text }]}>{copy(language, step === slides.length - 1 ? 'start' : 'next')}</Text><Feather name="arrow-right" size={18} color={colors.text} /></Pressable></View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({ page: { flex: 1 }, brandArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 20 }, slideGlyph: { height: 50, width: 50, borderRadius: 25, marginTop: 30, alignItems: 'center', justifyContent: 'center' }, body: { marginTop: 13, fontSize: 13, fontWeight: '600' }, panel: { minHeight: 342, overflow: 'hidden', borderTopLeftRadius: 48, borderTopRightRadius: 48, alignItems: 'center', justifyContent: 'center', paddingTop: 25, paddingBottom: 35 }, orb: { position: 'absolute', borderRadius: 200, opacity: 0.16 }, orbLeft: { width: 190, height: 190, left: -80, bottom: -70 }, orbRight: { width: 170, height: 170, right: -85, top: 40 }, message: { fontSize: 23, fontWeight: '800', textAlign: 'center', lineHeight: 30 }, dots: { flexDirection: 'row', gap: 9, marginVertical: 29 }, dot: { height: 8, width: 8, borderRadius: 8 }, nextButton: { width: 158, height: 52, borderRadius: 28, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }, pressed: { opacity: 0.78 }, nextText: { fontSize: 18, fontWeight: '800' }, });
