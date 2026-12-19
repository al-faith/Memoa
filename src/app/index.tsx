import { Feather } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Brand } from '../components/Brand';
import { FadeSlideIn, ScalePressable, triggerLayoutMotion } from '../components/Motion';
import { useMemoa } from '../context/MemoaContext';
import { copy } from '../i18n';

type OnboardingIcon = 'heart' | 'check-square' | 'book-open' | 'sun';
type Slide = { icon: OnboardingIcon; title: string; body: string };

const indonesianSlides: Slide[] = [
  { icon: 'heart', title: 'Satu ruang tenang untuk\nsemua catatan dan\nrencanamu.', body: 'Simpan semuanya tanpa merasa penuh.' },
  { icon: 'check-square', title: 'Atur tugas kecilmu\nsatu per satu.', body: 'Setiap langkah pantas untuk dirayakan.' },
  { icon: 'book-open', title: 'Catat dengan teks, tabel,\nfoto, video, hingga suara.', body: 'Memoa menjaga ide tetap hidup dan rapi.' },
  { icon: 'sun', title: 'Buat hari terasa\nlebih ringan.', body: 'Mulai ruang tenangmu hari ini.' },
];

const englishSlides: Slide[] = [
  { icon: 'heart', title: 'One calm space for\nall your notes and\nplans.', body: 'Keep everything without feeling overwhelmed.' },
  { icon: 'check-square', title: 'Organize small tasks\none at a time.', body: 'Every step is worth celebrating.' },
  { icon: 'book-open', title: 'Capture text, tables,\nphotos, video, and voice.', body: 'Memoa keeps your ideas vivid and neat.' },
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
    triggerLayoutMotion(220);
    setStep((current) => current + 1);
  };

  if (!isReady) return <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]} />;
  if (isSignedIn) return <Redirect href="/home" />;
  if (hasOnboarded) return <Redirect href="/login" />;

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]}>
      <View style={styles.brandArea}>
        <Brand />
        <FadeSlideIn key={`glyph-${step}`} distance={10} style={styles.slideHeader}>
          <View style={[styles.slideGlyph, { backgroundColor: colors.tag }]}>
            <Feather name={slide.icon} size={29} color={colors.primary} />
          </View>
          <Text style={[styles.body, { color: colors.muted }]}>{slide.body}</Text>
        </FadeSlideIn>
      </View>

      <View style={[styles.panel, { backgroundColor: colors.primary }]}>
        <View style={[styles.orb, styles.orbLeft, { backgroundColor: colors.surface }]} />
        <View style={[styles.orb, styles.orbRight, { backgroundColor: colors.surface }]} />
        <FadeSlideIn key={`title-${step}`} distance={12}>
          <Text style={[styles.message, { color: colors.onPrimary }]}>{slide.title}</Text>
        </FadeSlideIn>
        <View style={styles.dots}>
          {slides.map((_, index) => (
            <Pressable
              key={index}
              onPress={() => {
                if (index === step) return;
                triggerLayoutMotion(180);
                setStep(index);
              }}
              hitSlop={10}
              style={styles.dotHit}
              accessibilityRole="button"
              accessibilityState={{ selected: index === step }}
              accessibilityLabel={language === 'en' ? `Slide ${index + 1} of ${slides.length}` : `Slide ${index + 1} dari ${slides.length}`}
            >
              <View
                style={[
                  styles.dot,
                  { backgroundColor: colors.tag, opacity: index === step ? 1 : 0.45 },
                  index === step && { width: 24, backgroundColor: colors.surface },
                ]}
              />
            </Pressable>
          ))}
        </View>
        <ScalePressable
          onPress={next}
          style={[styles.nextButton, { backgroundColor: colors.surface }]}
          accessibilityRole="button"
          accessibilityLabel={copy(language, step === slides.length - 1 ? 'start' : 'next')}
        >
          <Text style={[styles.nextText, { color: colors.text }]}>{copy(language, step === slides.length - 1 ? 'start' : 'next')}</Text>
          <Feather name="arrow-right" size={18} color={colors.text} />
        </ScalePressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  brandArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 20 },
  slideHeader: { alignItems: 'center' },
  slideGlyph: { height: 54, width: 54, borderRadius: 27, marginTop: 28, alignItems: 'center', justifyContent: 'center' },
  body: { marginTop: 13, fontSize: 13, fontWeight: '600', textAlign: 'center', paddingHorizontal: 24 },
  panel: { minHeight: 342, overflow: 'hidden', borderTopLeftRadius: 48, borderTopRightRadius: 48, alignItems: 'center', justifyContent: 'center', paddingTop: 25, paddingBottom: 35, paddingHorizontal: 24 },
  orb: { position: 'absolute', borderRadius: 200, opacity: 0.14 },
  orbLeft: { width: 190, height: 190, left: -80, bottom: -70 },
  orbRight: { width: 170, height: 170, right: -85, top: 40 },
  message: { fontSize: 23, fontWeight: '800', textAlign: 'center', lineHeight: 31 },
  dots: { flexDirection: 'row', gap: 4, marginVertical: 22 },
  dotHit: { minWidth: 28, minHeight: 32, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dot: { height: 8, width: 8, borderRadius: 8 },
  nextButton: { width: 164, height: 52, borderRadius: 28, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  nextText: { fontSize: 17, fontWeight: '800' },
});
