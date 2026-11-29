import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  CheckCircle2,
  Eye,
  Layers,
  List,
  Lock,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react-native';
import {
  JOURNEY_NODES,
  VOICE_OPTIONS,
  type CefrLevel,
} from '../data/arenData';
import { speakAudio } from '../services/api';
import { getUnlockedNodeIds, useArenStore } from '../store/useArenStore';
import { getPalette } from '../theme';

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B1+', 'B2'];

export function VocabScreen() {
  const store = useArenStore();
  const {
    themeMode,
    voiceId,
    serverUrl,
    vocabDeck,
    masteredWordIds,
    preferredVocabLevel,
    completedIds,
    vocabLoading,
    vocabError,
    setVoiceId,
    rateFlashcardSM2,
    loadMoreVocab,
    searchAndAddWord,
  } = store;

  const p = getPalette(themeMode);
  const isNight = themeMode === 'night';

  const [selectedCefr, setSelectedCefr] = useState<CefrLevel>(preferredVocabLevel);
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [playingAudio, setPlayingAudio] = useState(false);

  const dragX = useRef(new Animated.Value(0)).current;
  const flipAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setSelectedCefr(preferredVocabLevel);
    setCardIdx(0);
    setFlipped(false);
    flipAnim.setValue(0);
  }, [preferredVocabLevel, flipAnim]);

  const unlockedIds = getUnlockedNodeIds(completedIds);
  const unlockedCefrs = new Set(
    JOURNEY_NODES.filter((n) => unlockedIds.includes(n.id)).map((n) => n.cefr)
  );

  const filteredDeck = vocabDeck.filter((c) => c.cefr === selectedCefr);
  const deck = filteredDeck.length > 0 ? filteredDeck : vocabDeck;
  const safeIdx = cardIdx % Math.max(1, deck.length);
  const activeCard = deck[safeIdx];

  const masteredInLevel = deck.filter((c) => masteredWordIds.includes(c.id)).length;
  const neededInLevel =
    JOURNEY_NODES.find((n) => n.cefr === selectedCefr)?.requirements.vocabNeeded || 4;

  const tapHaptic = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const toggleFlip = () => {
    tapHaptic();
    const next = !flipped;
    setFlipped(next);
    Animated.spring(flipAnim, {
      toValue: next ? 180 : 0,
      friction: 8,
      tension: 65,
      useNativeDriver: true,
    }).start();
  };

  const handleRate = (quality: 1 | 2 | 3 | 4) => {
    if (!activeCard) return;
    tapHaptic();
    rateFlashcardSM2(activeCard.id, quality);
    setFlipped(false);
    flipAnim.setValue(0);
    dragX.setValue(0);
    setCardIdx((i) => (i + 1) % Math.max(1, deck.length));
  };

  const rateRef = useRef(handleRate);
  rateRef.current = handleRate;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_evt, g) =>
          Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderMove: Animated.event([null, { dx: dragX }], {
          useNativeDriver: false,
        }),
        onPanResponderRelease: (_evt, g) => {
          if (g.dx > 95) {
            rateRef.current(3);
          } else if (g.dx < -95) {
            rateRef.current(1);
          } else {
            Animated.spring(dragX, {
              toValue: 0,
              friction: 6,
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    [dragX]
  );

  const cardRotate = dragX.interpolate({
    inputRange: [-160, 0, 160],
    outputRange: ['-10deg', '0deg', '10deg'],
  });
  const frontRotateY = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg'],
  });
  const backRotateY = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg'],
  });

  const handleSpeak = async (text: string, speed = 1) => {
    tapHaptic();
    setPlayingAudio(true);
    try {
      await speakAudio(text, serverUrl, voiceId, speed);
    } finally {
      setPlayingAudio(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim() || vocabLoading) return;
    tapHaptic();
    const ok = await searchAndAddWord(searchQuery, selectedCefr);
    if (ok) {
      setSearchQuery('');
      setCardIdx(0);
      setFlipped(false);
      flipAnim.setValue(0);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: p.bg }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.kicker, { color: p.orange }]}>VOCAB STUDIO</Text>
          <Text style={[styles.title, { color: p.text }]}>Kosakata {selectedCefr}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <View style={[styles.countPill, { backgroundColor: isNight ? '#064E3B' : '#D1FAE5', borderColor: p.emerald }]}>
            <Sparkles size={12} color={p.emerald} />
            <Text style={{ fontSize: 11, fontWeight: '900', color: isNight ? '#6EE7B7' : '#065F46' }}>
              {deck.length} Kosakata
            </Text>
          </View>
          <Text style={{ fontSize: 11, fontWeight: '800', color: p.subtext }}>
            Hafal {selectedCefr}: {masteredInLevel}/{neededInLevel}
          </Text>
        </View>
      </View>

      {/* Level Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {CEFR_LEVELS.map((lvl) => {
          const active = selectedCefr === lvl;
          const open = unlockedCefrs.has(lvl);
          return (
            <Pressable
              key={lvl}
              onPress={() => {
                tapHaptic();
                setSelectedCefr(lvl);
                setCardIdx(0);
                setFlipped(false);
                flipAnim.setValue(0);
              }}
              style={[
                styles.cefrBtn,
                {
                  backgroundColor: active ? p.orange : p.card,
                  borderColor: active ? '#C2410C' : p.border,
                },
              ]}
            >
              {!open ? <Lock size={12} color={active ? '#FFFFFF' : p.subtext} /> : null}
              <Text style={{ fontSize: 12, fontWeight: '900', color: active ? '#FFFFFF' : p.text }}>
                {lvl}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Voice Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, alignItems: 'center' }}>
        <Text style={{ fontSize: 11, fontWeight: '900', color: p.subtext }}>Suara:</Text>
        {VOICE_OPTIONS.map((v) => {
          const sel = voiceId === v.id;
          return (
            <Pressable
              key={v.id}
              onPress={() => {
                tapHaptic();
                setVoiceId(v.id);
              }}
              style={[
                styles.voicePill,
                {
                  backgroundColor: sel ? p.primary : p.card,
                  borderColor: sel ? p.primaryDark : p.border,
                },
              ]}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: sel ? '#FFFFFF' : p.text }}>
                {v.name} • {v.accent}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Search + Load More */}
      <View style={[styles.card, { backgroundColor: p.card, borderColor: p.border }]}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={[styles.searchWrap, { backgroundColor: p.inputBg, borderColor: p.border }]}>
            <Search size={16} color={p.subtext} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={() => void handleSearch()}
              placeholder="Cari kata Inggris (cth: brave, focus)..."
              placeholderTextColor={p.subtext}
              style={{ flex: 1, fontSize: 13, fontWeight: '700', color: p.text }}
            />
          </View>
          <Pressable
            disabled={vocabLoading || !searchQuery.trim()}
            onPress={() => void handleSearch()}
            style={[
              styles.addBtn,
              {
                backgroundColor: p.orange,
                borderColor: '#C2410C',
                opacity: vocabLoading || !searchQuery.trim() ? 0.5 : 1,
              },
            ]}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>Tambah</Text>
          </Pressable>
        </View>

        <Pressable
          disabled={vocabLoading}
          onPress={() => {
            tapHaptic();
            void loadMoreVocab(selectedCefr, 6).then((n) => {
              if (n > 0) {
                setCardIdx(0);
                setFlipped(false);
                flipAnim.setValue(0);
              }
            });
          }}
          style={[
            styles.loadBtn,
            { backgroundColor: p.sky, borderColor: '#0284C7', opacity: vocabLoading ? 0.7 : 1 },
          ]}
        >
          {vocabLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Sparkles size={15} color="#FFFFFF" />
          )}
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>
            {vocabLoading
              ? `Menyiapkan Kosakata ${selectedCefr}...`
              : `Muat +6 Kosakata Baru (${selectedCefr})`}
          </Text>
        </Pressable>

        {vocabError ? (
          <View style={styles.errorBox}>
            <Text style={{ color: '#F43F5E', fontSize: 12, fontWeight: '700' }}>
              {vocabError}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Mode Switch */}
      <View style={[styles.switchBar, { backgroundColor: p.card, borderColor: p.border }]}>
        {[
          { id: 'cards' as const, label: 'Flashcards', icon: Layers },
          { id: 'list' as const, label: `Daftar Kata (${deck.length})`, icon: List },
        ].map((item) => {
          const Icon = item.icon;
          const active = viewMode === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                tapHaptic();
                setViewMode(item.id);
              }}
              style={[
                styles.switchBtn,
                active ? { backgroundColor: p.orange } : null,
              ]}
            >
              <Icon size={15} color={active ? '#FFFFFF' : p.subtext} />
              <Text style={{ fontSize: 12, fontWeight: '900', color: active ? '#FFFFFF' : p.subtext }}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {viewMode === 'cards' && activeCard ? (
        <View style={{ gap: 14 }}>
          <Animated.View
            {...panResponder.panHandlers}
            style={{
              height: 310,
              transform: [{ translateX: dragX }, { rotate: cardRotate }],
            }}
          >
            {/* Front Face */}
            <Animated.View
              pointerEvents={flipped ? 'none' : 'auto'}
              style={[
                styles.flashFace,
                {
                  backgroundColor: isNight ? '#231942' : '#FFFBF5',
                  borderColor: p.orange,
                  transform: [{ perspective: 1000 }, { rotateY: frontRotateY }],
                },
              ]}
            >
              <Pressable style={styles.faceInner} onPress={toggleFlip}>
                <View style={styles.faceTop}>
                  <View style={[styles.catBadge, { backgroundColor: p.orange }]}>
                    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>
                      {activeCard.cefr} • {activeCard.category}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: '900', color: p.subtext }}>
                    {safeIdx + 1} / {deck.length}
                  </Text>
                </View>

                <View style={{ alignItems: 'center', marginVertical: 14 }}>
                  <Text style={[styles.wordText, { color: p.text }]}>{activeCard.word}</Text>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: p.orange, marginTop: 4 }}>
                    {activeCard.ipa} • {activeCard.partOfSpeech}
                  </Text>

                  <Pressable
                    disabled={playingAudio}
                    onPress={() => void handleSpeak(activeCard.word)}
                    style={[
                      styles.audioBtn,
                      { borderColor: p.orange, opacity: playingAudio ? 0.65 : 1 },
                    ]}
                  >
                    {playingAudio ? (
                      <ActivityIndicator size="small" color={p.orange} />
                    ) : (
                      <Volume2 size={16} color={p.orange} />
                    )}
                    <Text style={{ fontSize: 12, fontWeight: '900', color: p.orange }}>
                      {playingAudio ? 'Memutar...' : 'Dengar Pelafalan'}
                    </Text>
                  </Pressable>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <Eye size={14} color={p.orange} />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: p.subtext }}>
                    Tap balik • Geser kanan jika paham
                  </Text>
                </View>
              </Pressable>
            </Animated.View>

            {/* Back Face */}
            <Animated.View
              pointerEvents={flipped ? 'auto' : 'none'}
              style={[
                styles.flashFace,
                {
                  backgroundColor: '#5B21B6',
                  borderColor: '#A78BFA',
                  transform: [{ perspective: 1000 }, { rotateY: backRotateY }],
                },
              ]}
            >
              <Pressable style={styles.faceInner} onPress={toggleFlip}>
                <View style={styles.faceTop}>
                  <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>
                      ARTI & KONTEKS ({activeCard.cefr})
                    </Text>
                  </View>
                  <Text style={{ color: '#DDD6FE', fontSize: 12, fontWeight: '800' }}>
                    Next: {activeCard.interval}d
                  </Text>
                </View>

                <ScrollView style={{ flex: 1, marginVertical: 10 }} nestedScrollEnabled>
                  <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '900' }}>
                    {activeCard.meaningId}
                  </Text>
                  <View style={styles.exampleBox}>
                    <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '600', lineHeight: 20 }}>
                      &ldquo;{activeCard.example}&rdquo;
                    </Text>
                  </View>
                  <Text style={{ color: '#FDE68A', fontSize: 12, fontWeight: '600', marginTop: 10 }}>
                    {activeCard.tip}
                  </Text>
                </ScrollView>

                <Pressable
                  disabled={playingAudio}
                  onPress={() => void handleSpeak(activeCard.example, 0.94)}
                  style={styles.backAudioBtn}
                >
                  <Volume2 size={16} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>
                    Putar Kalimat Contoh
                  </Text>
                </Pressable>
              </Pressable>
            </Animated.View>
          </Animated.View>

          {/* SM-2 Rating */}
          <View style={[styles.card, { backgroundColor: p.card, borderColor: p.border }]}>
            <Text style={{ textAlign: 'center', fontSize: 12, fontWeight: '700', color: p.subtext }}>
              Pilih Good / Easy jika sudah hafal untuk membuka gembok {selectedCefr}:
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              {[
                { q: 1 as const, label: 'Again', sub: '1d', bg: '#F43F5E', bd: '#BE123C', txt: '#FFFFFF' },
                { q: 2 as const, label: 'Hard', sub: '2d', bg: '#FBBF24', bd: '#D97706', txt: '#2B2533' },
                { q: 3 as const, label: 'Good', sub: '4d', bg: '#10B981', bd: '#047857', txt: '#FFFFFF' },
                { q: 4 as const, label: 'Easy', sub: '7d+', bg: '#0EA5E9', bd: '#0369A1', txt: '#FFFFFF' },
              ].map((b) => (
                <Pressable
                  key={b.label}
                  onPress={() => handleRate(b.q)}
                  style={({ pressed }) => [
                    styles.rateBtn,
                    {
                      backgroundColor: b.bg,
                      borderColor: b.bd,
                      transform: [{ scale: pressed ? 0.93 : 1 }],
                    },
                  ]}
                >
                  <Text style={{ color: b.txt, fontSize: 12, fontWeight: '900' }}>{b.label}</Text>
                  <Text style={{ color: b.txt, fontSize: 10, fontWeight: '700', opacity: 0.9 }}>{b.sub}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {deck.map((card, idx) => {
            const mastered = masteredWordIds.includes(card.id);
            return (
              <View
                key={card.id}
                style={[styles.listItem, { backgroundColor: p.card, borderColor: p.border }]}
              >
                <Pressable
                  onPress={() => {
                    tapHaptic();
                    setCardIdx(idx);
                    setFlipped(false);
                    flipAnim.setValue(0);
                    setViewMode('cards');
                  }}
                  style={{ flex: 1 }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ fontSize: 16, fontWeight: '900', color: p.text }}>
                      {card.word}
                    </Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: p.orange }}>
                      {card.ipa}
                    </Text>
                    {mastered ? <CheckCircle2 size={15} color={p.emerald} /> : null}
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: p.subtext, marginTop: 2 }} numberOfLines={1}>
                    {card.meaningId}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleSpeak(card.word)}
                  style={[styles.miniAudioBtn, { borderColor: p.orange }]}
                >
                  <Volume2 size={16} color={p.orange} />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 116, gap: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  title: { fontSize: 22, fontWeight: '900' },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 2,
  },
  cefrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  voicePill: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 99,
    borderWidth: 2,
    justifyContent: 'center',
  },
  card: {
    borderRadius: 22,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 14,
    gap: 10,
  },
  searchWrap: {
    flex: 1,
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 2,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadBtn: {
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 2,
    borderBottomWidth: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  errorBox: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(244,63,94,0.12)',
    borderWidth: 1,
    borderColor: '#FB7185',
  },
  switchBar: {
    flexDirection: 'row',
    gap: 6,
    borderRadius: 20,
    borderWidth: 2,
    padding: 5,
  },
  switchBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  flashFace: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 28,
    borderWidth: 2,
    borderBottomWidth: 6,
    backfaceVisibility: 'hidden',
    overflow: 'hidden',
  },
  faceInner: { flex: 1, padding: 20, justifyContent: 'space-between' },
  faceTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  catBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 99 },
  wordText: { fontSize: 34, fontWeight: '900', textAlign: 'center' },
  audioBtn: {
    marginTop: 14,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 16,
    borderWidth: 2,
    backgroundColor: 'rgba(249,115,22,0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  exampleBox: {
    marginTop: 10,
    padding: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  backAudioBtn: {
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#C4B5FD',
    backgroundColor: 'rgba(255,255,255,0.18)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  rateBtn: {
    flex: 1,
    minHeight: 52,
    borderRadius: 15,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 20,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  miniAudioBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 2,
    backgroundColor: 'rgba(249,115,22,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
