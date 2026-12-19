import { Feather } from '@expo/vector-icons';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MemoBlockCanvas } from '../components/MemoBlockCanvas';
import { AnimatedSegmentedControl, FadeSlideIn, ScalePressable, triggerLayoutMotion } from '../components/Motion';
import { RichBlockCard } from '../components/RichBlockCard';
import { useMemoa } from '../context/MemoaContext';
import { memoColorTone } from '../theme/tokens';
import { MemoBlock, MemoColor, MemoEditorMode, MemoFontFamily, MemoTextStyle } from '../types';
import {
  MAX_MEMO_BLOCKS,
  MAX_TAGS,
  checklistFromBlocks,
  createAudioBlock,
  createDividerBlock,
  createDrawingBlock,
  createImageBlock,
  createListBlock,
  createQuoteBlock,
  createTableBlock,
  createTaskBlock,
  createTextBlock,
  createVideoBlock,
  duplicateMemoBlocks,
  legacyMemoBlocks,
  memoExcerptFromBlocks,
  memoTemplates,
  memoWordCount,
} from '../utils/memoBlocks';
import { showAlert } from '../utils/alert';

const COLOR_OPTIONS: { value: MemoColor; id: string; en: string }[] = [
  { value: 'sage', id: 'Sage', en: 'Sage' },
  { value: 'cream', id: 'Krem', en: 'Cream' },
  { value: 'peach', id: 'Persik', en: 'Peach' },
  { value: 'lavender', id: 'Ungu', en: 'Lavender' },
  { value: 'sky', id: 'Langit', en: 'Sky' },
  { value: 'rose', id: 'Mawar', en: 'Rose' },
];

const FONT_OPTIONS: { value: MemoFontFamily; label: string }[] = [
  { value: 'sans', label: 'Sans' },
  { value: 'serif', label: 'Serif' },
  { value: 'mono', label: 'Mono' },
  { value: 'rounded', label: 'Round' },
];

const TEXT_COLORS = ['', '#5A816A', '#D4543B', '#B87B16', '#5C8299', '#8B79B0'];
const HIGHLIGHT_COLORS: (string | null)[] = [null, '#FFF2B8', '#DCECE1', '#FCE4D6', '#EAE3F8', '#DFF0F8'];

export default function MemoForm() {
  const { id, template } = useLocalSearchParams<{ id?: string; template?: string }>();
  const { colors, isReady, language } = useMemoa();
  if (!isReady) {
    return (
      <SafeAreaView style={[styles.loading, { backgroundColor: colors.background }]}>
        <Text style={[styles.loadingText, { color: colors.muted }]}>
          {language === 'en' ? 'Preparing note…' : 'Menyiapkan catatan…'}
        </Text>
      </SafeAreaView>
    );
  }
  return <MemoStudio key={`${id ?? 'new'}-${template ?? ''}`} id={id} templateId={template} />;
}

function MemoStudio({ id, templateId }: { id?: string; templateId?: string }) {
  const { memos, folders, addMemo, updateMemo, colors, isDark, language, notify, uploadMedia, mediaUri } = useMemoa();
  const existing = memos.find((item) => item.id === id);
  const isEnglish = language === 'en';
  const l = (idText: string, enText: string) => (isEnglish ? enText : idText);

  const matchedTemplate = !existing && templateId ? memoTemplates.find((tpl) => tpl.id === templateId) : undefined;
  const initialBlocks = existing?.blocks?.length
    ? existing.blocks
    : matchedTemplate
      ? matchedTemplate.build(isEnglish)
      : legacyMemoBlocks(existing?.excerpt ?? '', existing?.checklist ?? []);

  const initialTitle = existing?.title ?? (matchedTemplate ? (isEnglish ? matchedTemplate.titleEn : matchedTemplate.titleId) : '');
  const [title, setTitle] = useState(initialTitle);
  const [folder, setFolder] = useState(existing?.folder ?? matchedTemplate?.folder ?? folders[0]?.name ?? 'Pribadi');
  const [tags, setTags] = useState<string[]>(existing?.tags ?? []);
  const [tagText, setTagText] = useState('');
  const [color, setColor] = useState<MemoColor>(existing?.color ?? 'sage');
  const [editorMode, setEditorMode] = useState<MemoEditorMode>(existing?.editorMode ?? 'document');
  const [pinned, setPinned] = useState(existing?.pinned ?? false);
  const [favorite, setFavorite] = useState(existing?.favorite ?? false);
  const [archived, setArchived] = useState(existing?.archived ?? false);
  const [blocks, setBlocks] = useState<MemoBlock[]>(initialBlocks);
  const [selectedId, setSelectedId] = useState<string | null>(initialBlocks[0]?.id ?? null);
  const [recordingBlockId, setRecordingBlockId] = useState<string | null>(null);
  const [playingBlockId, setPlayingBlockId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [styleDrawerOpen, setStyleDrawerOpen] = useState(false);

  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, directory: 'document' });
  const recorderState = useAudioRecorderState(recorder, 300);
  const player = useAudioPlayer(null);

  const selectedBlock = blocks.find((block) => block.id === selectedId) ?? null;
  const activeTextBlock = selectedBlock?.type === 'text' ? selectedBlock : null;

  const initialSnapshotRef = useRef(
    JSON.stringify({
      title: initialTitle,
      folder: existing?.folder ?? matchedTemplate?.folder ?? folders[0]?.name ?? 'Pribadi',
      tags: existing?.tags ?? [],
      color: existing?.color ?? 'sage',
      editorMode: existing?.editorMode ?? 'document',
      pinned: existing?.pinned ?? false,
      favorite: existing?.favorite ?? false,
      archived: existing?.archived ?? false,
      blocks: initialBlocks,
    }),
  );
  const isDirty = () =>
    JSON.stringify({ title, folder, tags, color, editorMode, pinned, favorite, archived, blocks }) !==
    initialSnapshotRef.current;

  const recorderRef = useRef(recorder);
  useEffect(() => {
    recorderRef.current = recorder;
  }, [recorder]);
  const handleBackRef = useRef<() => void>(() => undefined);
  const stopRecordingIfAny = async () => {
    if (!recorderState.isRecording) return;
    try {
      await recorder.stop();
    } catch {
      // ignore stop errors while leaving
    }
    setRecordingBlockId(null);
    setPlayingBlockId(null);
    try {
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
    } catch {
      // ignore audio mode errors
    }
  };

  const cardTone = memoColorTone(color, isDark);
  const words = useMemo(() => memoWordCount(blocks), [blocks]);

  const folderOptions = useMemo(() => {
    const names = folders.map((item) => item.name);
    return folder && !names.some((name) => name.toLowerCase() === folder.toLowerCase()) ? [folder, ...names] : names;
  }, [folder, folders]);

  const nextY = () => (blocks.length ? Math.max(...blocks.map((block) => block.y + block.height)) + 16 : 16);

  const insertBlock = (block: MemoBlock) => {
    if (blocks.length >= MAX_MEMO_BLOCKS) {
      notify(l(`Maksimal ${MAX_MEMO_BLOCKS} blok per memo.`, `Maximum ${MAX_MEMO_BLOCKS} blocks per memo.`));
      return false;
    }
    triggerLayoutMotion(180);
    setBlocks((items) => [...items, block]);
    setSelectedId(block.id);
    return true;
  };

  const handleBack = () => {
    const leave = async () => {
      if (recorderState.isRecording) await stopRecordingIfAny();
      try {
        player.pause();
      } catch {
        // ignore player errors
      }
      router.back();
    };
    if (!isDirty()) {
      void leave();
      return;
    }
    showAlert(
      l('Buang perubahan?', 'Discard changes?'),
      l('Perubahan yang belum disimpan akan hilang.', 'Your unsaved changes will be lost.'),
      [
        { text: l('Batal', 'Cancel'), style: 'cancel' },
        { text: l('Buang', 'Discard'), style: 'destructive', onPress: () => void leave() },
      ],
    );
  };
  useEffect(() => {
    handleBackRef.current = handleBack;
  });

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBackRef.current();
      return true;
    });
    return () => subscription.remove();
  }, []);

  useEffect(
    () => () => {
      const activeRecorder = recorderRef.current;
      void (async () => {
        try {
          await activeRecorder.stop();
        } catch {
          // recorder was not active
        }
        try {
          await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
        } catch {
          // ignore audio mode errors
        }
      })();
    },
    [],
  );

  const pickImage = async (source: 'gallery' | 'camera') => {
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          showAlert(l('Kamera belum diizinkan', 'Camera permission needed'), l('Izinkan kamera untuk memasukkan foto ke catatan.', 'Allow camera access to add a photo.'));
          return null;
        }
      }
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.82 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.82 });
      if (result.canceled || !result.assets?.[0]) return null;
      const asset = result.assets[0];
      let finalUri = asset.uri;
      const uploaded = await uploadMedia(asset.uri, asset.mimeType || 'image/jpeg', asset.fileName || 'photo.jpg');
      if (uploaded.url) finalUri = uploaded.url;
      return { uri: finalUri, source };
    } catch {
      showAlert(l('Foto belum bisa dimasukkan', 'Could not add photo'), l('Periksa izin galeri/kamera lalu coba lagi.', 'Check permissions and try again.'));
      return null;
    }
  };

  const requestImage = async (blockId: string, source: 'gallery' | 'camera') => {
    const picked = await pickImage(source);
    if (!picked) return;
    setBlocks((items) =>
      items.map((block) =>
        block.id === blockId && block.type === 'image'
          ? { ...block, uri: picked.uri, source: picked.source, caption: '' }
          : block,
      ),
    );
    notify(l('Foto ditambahkan', 'Photo added'));
  };

  const addImageFromToolbar = async (source: 'gallery' | 'camera') => {
    if (blocks.length >= MAX_MEMO_BLOCKS) {
      notify(l(`Maksimal ${MAX_MEMO_BLOCKS} blok per memo.`, `Maximum ${MAX_MEMO_BLOCKS} blocks per memo.`));
      return;
    }
    const picked = await pickImage(source);
    if (!picked) return;
    const block: MemoBlock = { ...createImageBlock(picked.source, nextY()), uri: picked.uri, source: picked.source, caption: '' };
    insertBlock(block);
    notify(l('Foto ditambahkan', 'Photo added'));
  };

  const pickVideo = async (source: 'gallery' | 'camera') => {
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          showAlert(l('Kamera belum diizinkan', 'Camera permission needed'), l('Izinkan kamera untuk merekam video.', 'Allow camera access to record video.'));
          return null;
        }
      }
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['videos'], videoMaxDuration: 120, quality: 0.75 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], quality: 0.75 });
      if (result.canceled || !result.assets?.[0]) return null;
      const asset = result.assets[0];
      let finalUri = asset.uri;
      const uploaded = await uploadMedia(asset.uri, asset.mimeType || 'video/mp4', asset.fileName || 'video.mp4');
      if (uploaded.url) finalUri = uploaded.url;
      return {
        uri: finalUri,
        source,
        durationMillis: typeof asset.duration === 'number' ? asset.duration : 0,
      };
    } catch {
      showAlert(l('Video belum bisa dimasukkan', 'Could not add video'), l('Coba lagi setelah memeriksa izin perangkat.', 'Try again after checking permissions.'));
      return null;
    }
  };

  const requestVideo = async (blockId: string, source: 'gallery' | 'camera') => {
    const picked = await pickVideo(source);
    if (!picked) return;
    setBlocks((items) =>
      items.map((block) =>
        block.id === blockId && block.type === 'video'
          ? {
              ...block,
              uri: picked.uri,
              source: picked.source,
              durationMillis: picked.durationMillis,
              caption: '',
            }
          : block,
      ),
    );
    notify(l('Video ditambahkan', 'Video added'));
  };

  const addVideoFromToolbar = async (source: 'gallery' | 'camera') => {
    if (blocks.length >= MAX_MEMO_BLOCKS) {
      notify(l(`Maksimal ${MAX_MEMO_BLOCKS} blok per memo.`, `Maximum ${MAX_MEMO_BLOCKS} blocks per memo.`));
      return;
    }
    const picked = await pickVideo(source);
    if (!picked) return;
    const block: MemoBlock = {
      ...createVideoBlock(picked.source, nextY()),
      uri: picked.uri,
      source: picked.source,
      durationMillis: picked.durationMillis,
      caption: '',
    };
    insertBlock(block);
    notify(l('Video ditambahkan', 'Video added'));
  };

  const toggleRecording = async (blockId?: string) => {
    try {
      if (recorderState.isRecording) {
        await recorder.stop();
        const uri = recorder.uri;
        const durationMillis = recorderState.durationMillis;
        const targetId = recordingBlockId;
        await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
        if (targetId && uri) {
          let finalUri = uri;
          const uploaded = await uploadMedia(uri, 'audio/mp4', 'voice-note.m4a');
          if (uploaded.url) finalUri = uploaded.url;
          setBlocks((items) =>
            items.map((block) =>
              block.id === targetId && block.type === 'audio'
                ? { ...block, uri: finalUri, durationMillis, label: l('Catatan suara', 'Voice note') }
                : block,
            ),
          );
          notify(l('Rekaman suara disimpan', 'Voice note saved'));
        }
        setRecordingBlockId(null);
        return;
      }
      const targetId = blockId ?? null;
      if (!targetId && blocks.length >= MAX_MEMO_BLOCKS) {
        notify(l(`Maksimal ${MAX_MEMO_BLOCKS} blok per memo.`, `Maximum ${MAX_MEMO_BLOCKS} blocks per memo.`));
        return;
      }
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        showAlert(l('Mikrofon belum diizinkan', 'Microphone permission needed'), l('Izinkan mikrofon untuk merekam suara.', 'Allow microphone access to record voice notes.'));
        return;
      }
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
      await recorder.prepareToRecordAsync();
      let recordingTarget = targetId;
      if (!recordingTarget) {
        const block = createAudioBlock(nextY());
        triggerLayoutMotion(180);
        setBlocks((items) => [...items, block]);
        setSelectedId(block.id);
        recordingTarget = block.id;
      }
      recorder.record();
      setRecordingBlockId(recordingTarget);
    } catch {
      setRecordingBlockId(null);
      showAlert(l('Rekaman belum bisa dimulai', 'Could not start recording'), l('Periksa izin mikrofon lalu coba lagi.', 'Check microphone permissions and try again.'));
    }
  };

  const playAudio = (blockId: string) => {
    const block = blocks.find((item): item is Extract<MemoBlock, { type: 'audio' }> => item.id === blockId && item.type === 'audio');
    if (!block?.uri) return;
    try {
      const uri = mediaUri(block.uri) || block.uri;
      if (playingBlockId === blockId && player.playing) {
        player.pause();
        return;
      }
      player.replace(uri);
      player.play();
      setPlayingBlockId(blockId);
    } catch {
      showAlert(l('Audio belum bisa diputar', 'Could not play audio'), l('File audio tidak ditemukan.', 'Audio file unavailable.'));
    }
  };

  const updateTextStyle = (patch: Partial<MemoTextStyle>) => {
    if (!activeTextBlock) return;
    setBlocks((items) =>
      items.map((block) =>
        block.id === activeTextBlock.id && block.type === 'text' ? { ...block, style: { ...block.style, ...patch } } : block,
      ),
    );
  };

  const cycleAlign = () => {
    if (!activeTextBlock) return;
    const order: ('left' | 'center' | 'right')[] = ['left', 'center', 'right'];
    const next = order[(order.indexOf(activeTextBlock.style.align || 'left') + 1) % order.length];
    updateTextStyle({ align: next });
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    triggerLayoutMotion(180);
    setBlocks((items) => {
      const next = [...items];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const duplicateOneBlock = (block: MemoBlock) => {
    if (blocks.length >= MAX_MEMO_BLOCKS) {
      notify(l(`Maksimal ${MAX_MEMO_BLOCKS} blok per memo.`, `Maximum ${MAX_MEMO_BLOCKS} blocks per memo.`));
      return;
    }
    triggerLayoutMotion(180);
    const [cloned] = duplicateMemoBlocks([block]);
    setBlocks((items) => {
      const idx = items.findIndex((i) => i.id === block.id);
      const next = [...items];
      next.splice(idx + 1, 0, { ...cloned, y: block.y + block.height + 16 });
      return next;
    });
    setSelectedId(cloned.id);
  };

  const deleteBlock = (blockId: string) => {
    triggerLayoutMotion(180);
    setBlocks((items) => items.filter((b) => b.id !== blockId));
    setSelectedId((cur) => (cur === blockId ? null : cur));
  };

  const addTags = () => {
    const clean = tagText.split(',').map((item) => item.trim().replace(/^#/, '')).filter(Boolean);
    if (!clean.length) return;
    const merged = [...new Set([...tags, ...clean])];
    if (merged.length > MAX_TAGS) {
      notify(l(`Maksimal ${MAX_TAGS} label per memo.`, `Maximum ${MAX_TAGS} tags per memo.`));
    }
    setTags(merged.slice(0, MAX_TAGS));
    setTagText('');
  };

  const save = () => {
    if (recorderState.isRecording) {
      showAlert(l('Selesaikan rekaman dahulu', 'Finish recording first'), l('Ketuk stop pada audio sebelum menyimpan.', 'Tap stop on audio before saving.'));
      return;
    }
    const cleanTitle = title.trim() || memoExcerptFromBlocks(blocks, '').slice(0, 48).trim() || l('Catatan tanpa judul', 'Untitled note');
    const data = {
      title: cleanTitle,
      excerpt: memoExcerptFromBlocks(blocks, l('Catatan baru', 'New note')),
      folder: folder.trim() || 'Pribadi',
      tags,
      color,
      editorMode,
      pinned,
      favorite,
      archived,
      reminder: existing?.reminder ?? null,
      checklist: checklistFromBlocks(blocks),
      blocks,
    };
    if (existing) updateMemo(existing.id, data);
    else addMemo(data);
    router.back();
  };

  const alignIcon =
    activeTextBlock?.style.align === 'center'
      ? 'align-center'
      : activeTextBlock?.style.align === 'right'
        ? 'align-right'
        : 'align-left';

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: cardTone.bg }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.keyboard} behavior={Platform.select({ ios: 'padding', default: undefined })}>
        {/* Top Header */}
        <View style={[styles.topbar, { borderBottomColor: colors.borderSubtle, backgroundColor: cardTone.bg }]}>
          <ScalePressable onPress={handleBack} style={[styles.topIcon, { borderColor: colors.borderSubtle }]} accessibilityRole="button" accessibilityLabel={l('Kembali', 'Back')}>
            <Feather name="arrow-left" size={19} color={colors.text} />
          </ScalePressable>

          <AnimatedSegmentedControl
            value={editorMode}
            onChange={(next) => {
              triggerLayoutMotion(200);
              setEditorMode(next);
            }}
            colors={colors}
            style={styles.modeSwitch}
            options={[
              { value: 'document', label: l('Dokumen', 'Doc') },
              { value: 'canvas', label: l('Kanvas', 'Canvas') },
            ]}
          />

          <View style={styles.topRight}>
            <ScalePressable
              onPress={() => {
                triggerLayoutMotion(180);
                setDetailsOpen((v) => !v);
              }}
              style={[styles.topIcon, { borderColor: detailsOpen ? colors.primary : colors.borderSubtle, backgroundColor: detailsOpen ? colors.tag : 'transparent' }]}
              accessibilityLabel={l('Rincian memo', 'Note details')}
            >
              <Feather name="more-horizontal" size={18} color={detailsOpen ? colors.primary : colors.text} />
            </ScalePressable>
            <ScalePressable onPress={save} style={[styles.saveBtn, { backgroundColor: colors.primary }]} accessibilityRole="button">
              <Feather name="check" size={15} color={colors.onPrimary} />
              <Text style={[styles.saveBtnText, { color: colors.onPrimary }]}>{l('Simpan', 'Save')}</Text>
            </ScalePressable>
          </View>
        </View>

        {/* Top Formatting & Insert Ribbon (right below Simpan!) */}
        <View style={[styles.topRibbon, { backgroundColor: colors.surfaceElevated, borderBottomColor: colors.borderSubtle }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ribbonRow}>
            {/* Text Formatting */}
            <TopFmt label="B" bold active={activeTextBlock?.style.bold} onPress={() => updateTextStyle({ bold: !activeTextBlock?.style.bold })} colors={colors} />
            <TopFmt label="I" italic active={activeTextBlock?.style.italic} onPress={() => updateTextStyle({ italic: !activeTextBlock?.style.italic })} colors={colors} />
            <TopFmt label="U" underline active={activeTextBlock?.style.underline} onPress={() => updateTextStyle({ underline: !activeTextBlock?.style.underline })} colors={colors} />
            <TopFmt label="S" strike active={activeTextBlock?.style.strikethrough} onPress={() => updateTextStyle({ strikethrough: !activeTextBlock?.style.strikethrough })} colors={colors} />
            <TopFmt label="A−" onPress={() => updateTextStyle({ fontSize: Math.max(12, (activeTextBlock?.style.fontSize || 16) - 2) })} colors={colors} />
            <TopFmt label="A+" onPress={() => updateTextStyle({ fontSize: Math.min(34, (activeTextBlock?.style.fontSize || 16) + 2) })} colors={colors} />
            <TopIcon icon={alignIcon} onPress={cycleAlign} colors={colors} />
            <TopFmt
              label={l('Font', 'Font')}
              active={styleDrawerOpen}
              onPress={() => {
                triggerLayoutMotion(160);
                setStyleDrawerOpen((v) => !v);
              }}
              colors={colors}
            />

            <View style={[styles.vSep, { backgroundColor: colors.border }]} />

            {/* Insert Elements */}
            <TopInsert
              icon="image"
              label={l('Foto', 'Photo')}
              onPress={() => void addImageFromToolbar('gallery')}
              colors={colors}
            />
            <TopInsert
              icon="video"
              label={l('Video', 'Video')}
              onPress={() => void addVideoFromToolbar('gallery')}
              colors={colors}
            />
            <TopInsert
              icon="mic"
              label={l('Audio', 'Audio')}
              active={Boolean(recordingBlockId)}
              onPress={() => void toggleRecording()}
              colors={colors}
            />
            <TopInsert icon="grid" label={l('Tabel', 'Table')} onPress={() => insertBlock(createTableBlock(nextY()))} colors={colors} />
            <TopInsert icon="list" label={l('List', 'List')} onPress={() => insertBlock(createListBlock('bullet', nextY()))} colors={colors} />
            <TopInsert icon="check-square" label={l('Ceklis', 'Check')} onPress={() => insertBlock(createTaskBlock([], nextY()))} colors={colors} />
            <TopInsert icon="edit-3" label={l('Coret', 'Draw')} onPress={() => insertBlock(createDrawingBlock(nextY()))} colors={colors} />
            <TopInsert icon="type" label={l('Teks', 'Text')} onPress={() => insertBlock(createTextBlock('', nextY()))} colors={colors} />
            <TopInsert icon="message-square" label={l('Kutipan', 'Quote')} onPress={() => insertBlock(createQuoteBlock('', nextY()))} colors={colors} />
            <TopInsert icon="minus" label={l('Garis', 'Line')} onPress={() => insertBlock(createDividerBlock(nextY()))} colors={colors} />
          </ScrollView>

          {/* Expandable Font & Color Row */}
          {styleDrawerOpen && activeTextBlock && (
            <View style={[styles.styleDrawer, { borderTopColor: colors.borderSubtle }]}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.drawerRow}>
                {FONT_OPTIONS.map((font) => {
                  const active = (activeTextBlock.style.fontFamily || 'sans') === font.value;
                  return (
                    <Pressable key={font.value} onPress={() => updateTextStyle({ fontFamily: font.value })} style={[styles.fontPill, { backgroundColor: active ? colors.primary : colors.surfaceSoft }]}>
                      <Text style={[styles.fontPillText, { color: active ? colors.onPrimary : colors.text }]}>{font.label}</Text>
                    </Pressable>
                  );
                })}
                <View style={[styles.vSep, { backgroundColor: colors.border }]} />
                <Pressable onPress={() => updateTextStyle({ fontSize: 24, bold: true })} style={[styles.fontPill, { backgroundColor: colors.surfaceSoft }]}><Text style={[styles.fontPillText, { color: colors.text }]}>H1</Text></Pressable>
                <Pressable onPress={() => updateTextStyle({ fontSize: 19, bold: true })} style={[styles.fontPill, { backgroundColor: colors.surfaceSoft }]}><Text style={[styles.fontPillText, { color: colors.text }]}>H2</Text></Pressable>
                <Pressable onPress={() => updateTextStyle({ fontSize: 16, bold: false })} style={[styles.fontPill, { backgroundColor: colors.surfaceSoft }]}><Text style={[styles.fontPillText, { color: colors.text }]}>Body</Text></Pressable>
                <View style={[styles.vSep, { backgroundColor: colors.border }]} />
                {TEXT_COLORS.map((tone, i) => (
                  <Pressable key={`c-${i}`} onPress={() => updateTextStyle({ color: tone })} style={[styles.colorDot, { backgroundColor: tone || colors.text, borderColor: (activeTextBlock.style.color || '') === tone ? colors.primary : colors.border }]} />
                ))}
                <View style={[styles.vSep, { backgroundColor: colors.border }]} />
                {HIGHLIGHT_COLORS.map((hl, i) => (
                  <Pressable key={`h-${i}`} onPress={() => updateTextStyle({ highlight: hl })} style={[styles.colorDot, { backgroundColor: hl || colors.surface, borderColor: (activeTextBlock.style.highlight || null) === hl ? colors.primary : colors.border }]}>
                    {!hl && <Feather name="slash" size={10} color={colors.muted} />}
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Open, Frameless Writing Page */}
        <ScrollView
          scrollEnabled={!isDragging}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.openPage}
          showsVerticalScrollIndicator={false}
        >
          {/* Collapsible Memo Details */}
          {detailsOpen && (
            <FadeSlideIn distance={6}>
              <View style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.detailLabel, { color: colors.text }]}>{l('Folder', 'Folder')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.folderRow}>
                  {folderOptions.map((option) => (
                    <Pressable
                      key={option}
                      onPress={() => setFolder(option)}
                      style={[styles.folderPill, { borderColor: colors.border }, folder === option && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                    >
                      <Text style={[styles.folderPillText, { color: folder === option ? colors.onPrimary : colors.text }]}>{option}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <TextInput
                  value={folder}
                  onChangeText={setFolder}
                  placeholder={l('Atau folder baru…', 'Or new folder…')}
                  placeholderTextColor={colors.muted}
                  style={[styles.smallInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                />

                <Text style={[styles.detailLabel, { color: colors.text }]}>{l('Label', 'Tags')}</Text>
                {tags.length > 0 && (
                  <View style={styles.tags}>
                    {tags.map((tag) => (
                      <Pressable key={tag} onPress={() => setTags((items) => items.filter((item) => item !== tag))} style={[styles.tag, { backgroundColor: colors.tag }]}>
                        <Text style={[styles.tagText, { color: colors.text }]}>#{tag}</Text>
                        <Feather name="x" size={11} color={colors.text} />
                      </Pressable>
                    ))}
                  </View>
                )}
                <View style={styles.addTag}>
                  <TextInput
                    value={tagText}
                    onChangeText={setTagText}
                    onSubmitEditing={addTags}
                    placeholder={l('Tambah label…', 'Add tags…')}
                    placeholderTextColor={colors.muted}
                    style={[styles.tagInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.input }]}
                  />
                  <Pressable onPress={addTags} style={[styles.tagPlus, { backgroundColor: colors.tag }]}>
                    <Feather name="plus" size={17} color={colors.primary} />
                  </Pressable>
                </View>

                <Text style={[styles.detailLabel, { color: colors.text }]}>{l('Warna kertas', 'Paper tint')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.memoColors}>
                  {COLOR_OPTIONS.map((option) => {
                    const tone = memoColorTone(option.value, isDark);
                    const active = color === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => setColor(option.value)}
                        style={[styles.memoColor, { borderColor: active ? colors.primary : colors.border, backgroundColor: active ? tone.tint : colors.surface }]}
                      >
                        <View style={[styles.memoSwatch, { backgroundColor: tone.swatch }]}>
                          {active && <Feather name="check" size={11} color="#FFFFFF" />}
                        </View>
                        <Text style={[styles.memoColorLabel, { color: colors.text }]}>{isEnglish ? option.en : option.id}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <View style={styles.statusRow}>
                  <StatusToggle icon="bookmark" label={l('Pin', 'Pin')} active={pinned} onPress={() => setPinned((v) => !v)} colors={colors} />
                  <StatusToggle icon="heart" label={l('Favorit', 'Favorite')} active={favorite} onPress={() => setFavorite((v) => !v)} colors={colors} />
                  <StatusToggle icon="archive" label={l('Arsip', 'Archive')} active={archived} onPress={() => setArchived((v) => !v)} colors={colors} />
                </View>
              </View>
            </FadeSlideIn>
          )}

          {/* Clean Title + Subtle Meta */}
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={l('Judul', 'Title')}
            placeholderTextColor={colors.muted}
            style={[styles.titleInput, { color: colors.text }]}
          />
          <View style={styles.subtleMeta}>
            <Text style={[styles.metaText, { color: colors.muted }]}>
              {folder} · {words} {l('kata', 'words')}
            </Text>
          </View>

          {/* Direct Freeform Writing Space (NO card/capsule!) */}
          {editorMode === 'document' ? (
            <View style={styles.freePageBody}>
              {blocks.map((block, index) => (
                <RichBlockCard
                  key={block.id}
                  block={block}
                  index={index}
                  total={blocks.length}
                  selected={selectedId === block.id}
                  colors={colors}
                  language={language}
                  recording={recordingBlockId === block.id}
                  onSelect={() => setSelectedId(block.id)}
                  onChange={(next) => setBlocks((items) => items.map((item) => (item.id === block.id ? next : item)))}
                  onResizeStateChange={setIsDragging}
                  onMoveUp={() => moveBlock(index, -1)}
                  onMoveDown={() => moveBlock(index, 1)}
                  onDuplicate={() => duplicateOneBlock(block)}
                  onDelete={() => deleteBlock(block.id)}
                  onRequestImage={(bId, src) => void requestImage(bId, src)}
                  onRequestVideo={(bId, src) => void requestVideo(bId, src)}
                  onRequestRecording={(bId) => void toggleRecording(bId)}
                  onAudioPress={playAudio}
                />
              ))}
              {/* Tap open bottom area to keep writing freely */}
              <Pressable
                onPress={() => {
                  const last = blocks[blocks.length - 1];
                  if (last && last.type === 'text') setSelectedId(last.id);
                  else insertBlock(createTextBlock('', nextY()));
                }}
                style={styles.openTapTail}
              />
            </View>
          ) : (
            <View style={styles.canvasWrap}>
              <MemoBlockCanvas
                blocks={blocks}
                onBlocksChange={setBlocks}
                colors={colors}
                language={language}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onDragChange={setIsDragging}
                onRequestImage={(blockId, source) => void requestImage(blockId, source)}
                onRequestVideo={(blockId, source) => void requestVideo(blockId, source)}
                onRequestRecording={(blockId) => void toggleRecording(blockId)}
                onAudioPress={playAudio}
                recordingBlockId={recordingBlockId}
                onDeleteBlock={deleteBlock}
                minHeight={560}
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function TopFmt({
  label,
  active = false,
  bold = false,
  italic = false,
  underline = false,
  strike = false,
  onPress,
  colors,
}: {
  label: string;
  active?: boolean;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  onPress: () => void;
  colors: ReturnType<typeof useMemoa>['colors'];
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.ribbonBtn,
        { backgroundColor: active ? colors.primary : 'transparent' },
      ]}
    >
      <Text
        style={[
          styles.ribbonBtnText,
          {
            color: active ? colors.onPrimary : colors.text,
            fontWeight: bold ? '900' : '700',
            fontStyle: italic ? 'italic' : 'normal',
            textDecorationLine: underline ? 'underline' : strike ? 'line-through' : 'none',
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function TopIcon({
  icon,
  onPress,
  colors,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  onPress: () => void;
  colors: ReturnType<typeof useMemoa>['colors'];
}) {
  return (
    <Pressable onPress={onPress} style={styles.ribbonBtn}>
      <Feather name={icon} size={15} color={colors.text} />
    </Pressable>
  );
}

function TopInsert({
  icon,
  label,
  onPress,
  colors,
  active = false,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  onPress: () => void;
  colors: ReturnType<typeof useMemoa>['colors'];
  active?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.insertChip,
        { backgroundColor: active ? colors.danger : colors.tag },
      ]}
    >
      <Feather name={icon} size={13} color={active ? colors.onPrimary : colors.primary} />
      <Text style={[styles.insertChipText, { color: active ? colors.onPrimary : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

function StatusToggle({
  icon,
  label,
  active,
  onPress,
  colors,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  active: boolean;
  onPress: () => void;
  colors: ReturnType<typeof useMemoa>['colors'];
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.statusButton, { borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary : colors.input }]}
    >
      <Feather name={icon} size={14} color={active ? colors.onPrimary : colors.primary} />
      <Text style={[styles.statusText, { color: active ? colors.onPrimary : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  keyboard: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontSize: 13, fontWeight: '700' },
  topbar: { minHeight: 58, paddingHorizontal: 14, paddingVertical: 7, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  topIcon: { width: 36, height: 36, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  modeSwitch: { flex: 1, height: 36, borderRadius: 18 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  saveBtn: { height: 36, borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 5 },
  saveBtnText: { fontSize: 12, fontWeight: '800' },
  topRibbon: { borderBottomWidth: 1 },
  ribbonRow: { paddingHorizontal: 12, paddingVertical: 7, gap: 5, alignItems: 'center' },
  ribbonBtn: { minWidth: 32, height: 30, borderRadius: 9, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center' },
  ribbonBtnText: { fontSize: 12 },
  vSep: { width: 1, height: 18, marginHorizontal: 4 },
  insertChip: { height: 30, borderRadius: 9, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', gap: 4 },
  insertChipText: { fontSize: 11, fontWeight: '700' },
  styleDrawer: { borderTopWidth: 1 },
  drawerRow: { paddingHorizontal: 12, paddingVertical: 7, gap: 7, alignItems: 'center' },
  fontPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  fontPillText: { fontSize: 11, fontWeight: '800' },
  colorDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  openPage: { paddingHorizontal: 22, paddingTop: 18, paddingBottom: 80, flexGrow: 1 },
  titleInput: { fontSize: 28, lineHeight: 35, fontWeight: '800', paddingVertical: 2 },
  subtleMeta: { marginTop: 4, marginBottom: 14 },
  metaText: { fontSize: 11, fontWeight: '600' },
  freePageBody: { flex: 1 },
  openTapTail: { minHeight: 220 },
  canvasWrap: { marginTop: 6 },
  detailsCard: { borderWidth: 1, borderRadius: 20, padding: 14, marginBottom: 16 },
  detailLabel: { fontSize: 12, fontWeight: '800', marginTop: 10, marginBottom: 6 },
  folderRow: { gap: 7, paddingRight: 4 },
  folderPill: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 },
  folderPillText: { fontSize: 11, fontWeight: '800' },
  smallInput: { height: 36, borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, marginTop: 8, fontSize: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  tag: { flexDirection: 'row', gap: 4, alignItems: 'center', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 4 },
  tagText: { fontSize: 10, fontWeight: '700' },
  addTag: { flexDirection: 'row', gap: 7 },
  tagInput: { flex: 1, height: 36, borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, fontSize: 12 },
  tagPlus: { height: 36, width: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  memoColors: { gap: 8, paddingVertical: 2 },
  memoColor: { width: 62, minHeight: 50, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  memoSwatch: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  memoColorLabel: { fontSize: 10, fontWeight: '800' },
  statusRow: { flexDirection: 'row', gap: 7, marginTop: 12 },
  statusButton: { flex: 1, minHeight: 35, borderWidth: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5 },
  statusText: { fontSize: 11, fontWeight: '800' },
});
