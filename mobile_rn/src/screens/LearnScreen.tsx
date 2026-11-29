import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  Bot,
  Check,
  Flame,
  Headphones,
  Mic,
  Pause,
  Play,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Volume2,
  X,
  Zap,
} from 'lucide-react-native';
import {
  GRAMMAR_MODULES,
  LISTENING_TRACKS,
  SPEAKING_PROMPTS,
} from '../data/arenData';
import {
  evaluateSpeakingWithAI,
  speakAudio,
  startMicRecording,
  stopAllAudio,
  stopMicRecordingAsBase64,
  type AiCorrectionResult,
} from '../services/api';
import { type LearnSubtab, useArenStore } from '../store/useArenStore';
import { getPalette } from '../theme';

export function LearnScreen() {
  const {
    themeMode,
    serverUrl,
    preferredLearnSubtab,
    preferredGrammarModuleId,
    completedModules,
    moduleBestScores,
    vocabDeck,
    recordGrammarAnswer,
    completeGrammarModule,
    saveWordToDeck,
    completeListeningSession,
    recordSpeakingSuccess,
  } = useArenStore();

  const p = getPalette(themeMode);
  const isNight = themeMode === 'night';

  const [mode, setMode] = useState<LearnSubtab>(preferredLearnSubtab);
  const [modId, setModId] = useState(preferredGrammarModuleId);
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  // Listening state
  const [trackId, setTrackId] = useState(LISTENING_TRACKS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeLine, setActiveLine] = useState(-1);
  const [rate, setRate] = useState<0.85 | 1>(1);
  const playingRef = useRef(false);

  // Speaking & AI Coach state
  const [speakMode, setSpeakMode] = useState<'shadowing' | 'free'>('shadowing');
  const [promptIdx, setPromptIdx] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [typedInput, setTypedInput] = useState('');
  const [speakError, setSpeakError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AiCorrectionResult | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setMode(preferredLearnSubtab);
  }, [preferredLearnSubtab]);

  useEffect(() => {
    setModId(preferredGrammarModuleId);
    setQIdx(0);
    setPicked(null);
    setCombo(0);
    setScore(0);
    setQuizDone(false);
  }, [preferredGrammarModuleId]);

  useEffect(() => {
    if (!isRecording) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.12, duration: 500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isRecording, pulseAnim]);

  useEffect(() => {
    return () => {
      playingRef.current = false;
      void stopAllAudio();
    };
  }, []);

  const tapHaptic = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const activeModule =
    GRAMMAR_MODULES.find((m) => m.id === modId) || GRAMMAR_MODULES[0];
  const activeQuestion = activeModule.questions[qIdx];
  const activeTrack =
    LISTENING_TRACKS.find((t) => t.id === trackId) || LISTENING_TRACKS[0];
  const activePrompt = SPEAKING_PROMPTS[promptIdx % SPEAKING_PROMPTS.length];

  const switchModule = (id: string) => {
    tapHaptic();
    setModId(id);
    setQIdx(0);
    setPicked(null);
    setCombo(0);
    setScore(0);
    setQuizDone(false);
  };

  const handlePick = (idx: number) => {
    if (picked !== null) return;
    tapHaptic();
    setPicked(idx);
    const right = idx === activeQuestion.correctIndex;
    const nextCombo = right ? combo + 1 : 0;
    setCombo(nextCombo);
    if (right) setScore((s) => s + 1);
    recordGrammarAnswer(right, nextCombo >= 2 ? nextCombo * 5 : 0);
  };

  const handleNextQ = () => {
    tapHaptic();
    if (qIdx + 1 < activeModule.questions.length) {
      setQIdx((i) => i + 1);
      setPicked(null);
    } else {
      const pct = Math.round((score / activeModule.questions.length) * 100);
      setQuizDone(true);
      completeGrammarModule(activeModule.id, activeModule.xpReward, pct);
    }
  };

  const stopListening = () => {
    playingRef.current = false;
    setIsPlaying(false);
    setActiveLine(-1);
    void stopAllAudio();
  };

  const toggleListening = async () => {
    tapHaptic();
    if (isPlaying) {
      stopListening();
      return;
    }
    playingRef.current = true;
    setIsPlaying(true);

    for (let i = 0; i < activeTrack.lines.length; i++) {
      if (!playingRef.current) return;
      setActiveLine(i);
      const line = activeTrack.lines[i];
      await speakAudio(line.text, serverUrl, line.voice, rate);
    }

    if (playingRef.current) {
      playingRef.current = false;
      setIsPlaying(false);
      setActiveLine(-1);
      completeListeningSession();
    }
  };

  const runAiCoach = async (payload: {
    transcript?: string;
    audioBase64?: string;
    mimeType?: string;
  }) => {
    setEvaluating(true);
    setSpeakError(null);
    try {
      const res = await evaluateSpeakingWithAI(serverUrl, {
        mode: speakMode,
        targetSentence: speakMode === 'shadowing' ? activePrompt.sentence : undefined,
        ...payload,
      });
      setAiResult(res);
      if (res.score >= 70) {
        recordSpeakingSuccess(30);
      }
    } catch (err) {
      setSpeakError(
        err instanceof Error ? err.message : 'Gagal menghubungi AI Coach.'
      );
    } finally {
      setEvaluating(false);
    }
  };

  const handleToggleMic = async () => {
    tapHaptic();
    if (isRecording) {
      setIsRecording(false);
      try {
        const rec = await stopMicRecordingAsBase64();
        await runAiCoach(rec);
      } catch (err) {
        setSpeakError(err instanceof Error ? err.message : 'Rekaman gagal diproses.');
      }
      return;
    }

    setSpeakError(null);
    setAiResult(null);
    try {
      await startMicRecording();
      setIsRecording(true);
    } catch (err) {
      setSpeakError(
        err instanceof Error ? err.message : 'Tidak bisa mengakses mikrofon.'
      );
    }
  };

  const finalPct = Math.round((score / activeModule.questions.length) * 100);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: p.bg }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.kicker, { color: p.emerald }]}>LEARN STUDIO</Text>
          <Text style={[styles.title, { color: p.text }]}>
            {mode === 'grammar'
              ? 'Grammar Quest'
              : mode === 'listening'
                ? 'Listening Lab'
                : 'Speaking & AI Coach'}
          </Text>
        </View>
        {mode === 'grammar' && combo >= 2 ? (
          <View style={[styles.comboBadge, { backgroundColor: p.orange }]}>
            <Flame size={14} color="#FFFFFF" fill="#FEF08A" />
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>
              {combo}x COMBO
            </Text>
          </View>
        ) : (
          <View style={[styles.bestBadge, { backgroundColor: isNight ? '#064E3B' : '#D1FAE5', borderColor: p.emerald }]}>
            <Zap size={13} color={p.emerald} fill={p.emerald} />
            <Text style={{ fontSize: 12, fontWeight: '900', color: isNight ? '#6EE7B7' : '#065F46' }}>
              Best: {moduleBestScores[activeModule.id] || 0}%
            </Text>
          </View>
        )}
      </View>

      {/* 3-Way Mode Switch */}
      <View style={[styles.switchBar, { backgroundColor: p.card, borderColor: p.border }]}>
        {[
          { id: 'grammar' as const, label: 'Grammar', icon: BookOpen, bg: p.emerald },
          { id: 'listening' as const, label: 'Listen', icon: Headphones, bg: p.sky },
          { id: 'speaking' as const, label: 'Speak AI', icon: Mic, bg: p.primary },
        ].map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                tapHaptic();
                stopListening();
                setMode(item.id);
              }}
              style={[styles.switchBtn, active ? { backgroundColor: item.bg } : null]}
            >
              <Icon size={15} color={active ? '#FFFFFF' : p.subtext} />
              <Text style={{ fontSize: 12, fontWeight: '900', color: active ? '#FFFFFF' : p.subtext }}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {mode === 'grammar' ? (
        <View style={{ gap: 12 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {GRAMMAR_MODULES.map((m) => {
              const active = m.id === activeModule.id;
              const done = completedModules.includes(m.id);
              return (
                <Pressable
                  key={m.id}
                  onPress={() => switchModule(m.id)}
                  style={[
                    styles.modPill,
                    {
                      backgroundColor: active ? p.emerald : p.card,
                      borderColor: active ? '#047857' : p.border,
                    },
                  ]}
                >
                  {done ? <Check size={13} color={active ? '#FFFFFF' : p.emerald} /> : null}
                  <Text style={{ fontSize: 12, fontWeight: '800', color: active ? '#FFFFFF' : p.text }}>
                    {m.cefr} • {m.title}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={[styles.card, { backgroundColor: isNight ? '#1B1936' : '#ECFDF5', borderColor: p.emerald }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ backgroundColor: p.emerald, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}>
                <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '900' }}>
                  RUMUS CEPAT • {activeModule.cefr}
                </Text>
              </View>
              <Text style={{ fontSize: 11, fontWeight: '900', color: '#D97706' }}>
                Min 80% Mastery
              </Text>
            </View>
            <Text style={{ fontSize: 15, fontWeight: '900', color: p.text, marginTop: 6 }}>
              {activeModule.formula}
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '600', color: p.subtext }}>
              {activeModule.quickTip}
            </Text>
          </View>

          {quizDone ? (
            <View style={[styles.card, { backgroundColor: p.card, borderColor: p.emerald, alignItems: 'center', padding: 22 }]}>
              <View style={[styles.trophyBox, { backgroundColor: '#FBBF24' }]}>
                <Sparkles size={30} color="#FFFFFF" />
              </View>
              <Text style={{ fontSize: 22, fontWeight: '900', color: p.text, marginTop: 10 }}>
                {finalPct >= 80 ? 'Uji Pemahaman Lulus!' : 'Belum Mencapai 80%'}
              </Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: p.subtext }}>
                Skor kamu {score}/{activeModule.questions.length} ({finalPct}%)
              </Text>
              <Pressable
                onPress={() => switchModule(activeModule.id)}
                style={[styles.fullBtn, { backgroundColor: p.emerald, borderColor: '#047857', marginTop: 14 }]}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>
                  {finalPct >= 80 ? 'Latihan Ulang Modul' : 'Coba Lagi'}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={[styles.card, { backgroundColor: p.card, borderColor: p.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1, height: 10, borderRadius: 99, backgroundColor: isNight ? '#1E1B4B' : '#FEF3C7', overflow: 'hidden' }}>
                  <View
                    style={{
                      width: `${Math.round(((qIdx + 1) / activeModule.questions.length) * 100)}%`,
                      height: '100%',
                      backgroundColor: p.emerald,
                    }}
                  />
                </View>
                <Text style={{ fontSize: 12, fontWeight: '900', color: p.subtext }}>
                  {qIdx + 1}/{activeModule.questions.length}
                </Text>
              </View>

              <Text style={{ fontSize: 17, fontWeight: '900', color: p.text, lineHeight: 24, marginTop: 6 }}>
                {activeQuestion.prompt}
              </Text>

              <View style={{ gap: 8, marginTop: 8 }}>
                {activeQuestion.options.map((opt, idx) => {
                  const answered = picked !== null;
                  const isPicked = picked === idx;
                  const isRight = idx === activeQuestion.correctIndex;
                  let bg = isNight ? '#13112B' : '#F8FAFC';
                  let bd = isNight ? '#312E81' : '#CBD5E1';
                  let txt = p.text;
                  if (answered && isRight) {
                    bg = p.emerald;
                    bd = '#047857';
                    txt = '#FFFFFF';
                  } else if (answered && isPicked && !isRight) {
                    bg = p.rose;
                    bd = '#BE123C';
                    txt = '#FFFFFF';
                  }
                  return (
                    <Pressable
                      key={opt}
                      disabled={answered}
                      onPress={() => handlePick(idx)}
                      style={[styles.optBtn, { backgroundColor: bg, borderColor: bd }]}
                    >
                      <Text style={{ fontSize: 14, fontWeight: '800', color: txt }}>{opt}</Text>
                      {answered && isRight ? <Check size={18} color="#FFFFFF" /> : null}
                      {answered && isPicked && !isRight ? <X size={18} color="#FFFFFF" /> : null}
                    </Pressable>
                  );
                })}
              </View>

              {picked !== null ? (
                <View
                  style={[
                    styles.explainBox,
                    {
                      borderColor: picked === activeQuestion.correctIndex ? p.emerald : p.rose,
                      backgroundColor:
                        picked === activeQuestion.correctIndex
                          ? 'rgba(16,185,129,0.12)'
                          : 'rgba(244,63,94,0.12)',
                    },
                  ]}
                >
                  <Text style={{ fontSize: 13, fontWeight: '900', color: p.text }}>
                    {picked === activeQuestion.correctIndex ? 'Mantap! Jawaban tepat!' : 'Cek penjelasannya:'}
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: p.text, marginTop: 4 }}>
                    {activeQuestion.explanation}
                  </Text>
                  <Pressable
                    onPress={handleNextQ}
                    style={[styles.fullBtn, { backgroundColor: p.primary, borderColor: p.primaryDark, marginTop: 10 }]}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>
                      {qIdx + 1 < activeModule.questions.length ? 'Soal Berikutnya' : 'Lihat Hasil'}
                    </Text>
                    <ArrowRight size={15} color="#FFFFFF" />
                  </Pressable>
                </View>
              ) : null}
            </View>
          )}
        </View>
      ) : mode === 'listening' ? (
        <View style={{ gap: 12 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {LISTENING_TRACKS.map((t) => {
              const active = t.id === activeTrack.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => {
                    tapHaptic();
                    stopListening();
                    setTrackId(t.id);
                  }}
                  style={[
                    styles.modPill,
                    {
                      backgroundColor: active ? p.sky : p.card,
                      borderColor: active ? '#0284C7' : p.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: active ? '#FFFFFF' : p.text }}>
                    {t.cefr} • {t.title}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={[styles.card, { backgroundColor: p.card, borderColor: p.sky }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 19, fontWeight: '900', color: p.text }}>{activeTrack.title}</Text>
                <Text style={{ fontSize: 12, fontWeight: '600', color: p.subtext }}>{activeTrack.scene}</Text>
              </View>
              <Pressable
                onPress={() => setRate((r) => (r === 1 ? 0.85 : 1))}
                style={[styles.ratePill, { borderColor: p.sky }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '900', color: p.sky }}>{rate}x</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => void toggleListening()}
              style={[styles.fullBtn, { backgroundColor: p.sky, borderColor: '#0284C7', marginTop: 8 }]}
            >
              {isPlaying ? <Pause size={17} color="#FFFFFF" /> : <Play size={17} color="#FFFFFF" />}
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>
                {isPlaying ? 'Stop Dialog Audio' : 'Putar Dialog Multi-Suara (+25 XP)'}
              </Text>
            </Pressable>
          </View>

          <View style={[styles.card, { backgroundColor: p.card, borderColor: p.border }]}>
            {activeTrack.lines.map((line, idx) => (
              <Pressable
                key={idx}
                onPress={() => void speakAudio(line.text, serverUrl, line.voice, rate)}
                style={[
                  styles.dialogLine,
                  {
                    backgroundColor:
                      idx === activeLine
                        ? 'rgba(14,165,233,0.16)'
                        : isNight
                          ? '#13112B'
                          : '#F8FAFC',
                    borderColor: idx === activeLine ? p.sky : 'transparent',
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '900', color: p.sky }}>
                  {line.speaker.toUpperCase()}
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '600', color: p.text, marginTop: 3, lineHeight: 20 }}>
                  {line.text}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={[styles.card, { backgroundColor: p.card, borderColor: p.border }]}>
            <Text style={{ fontSize: 14, fontWeight: '900', color: p.text }}>
              Kosakata Penting Dialog
            </Text>
            {activeTrack.glossary.map((g) => {
              const saved = vocabDeck.some(
                (c) => c.word.toLowerCase() === g.word.toLowerCase()
              );
              return (
                <View key={g.word} style={[styles.glossRow, { backgroundColor: isNight ? '#13112B' : '#FFFBEB' }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '900', color: p.text }}>
                      {g.word} <Text style={{ color: p.orange, fontSize: 12 }}>{g.ipa}</Text>
                    </Text>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: p.subtext }}>
                      {g.meaningId}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      tapHaptic();
                      saveWordToDeck({ ...g, cefr: activeTrack.cefr });
                    }}
                    style={[
                      styles.saveMiniBtn,
                      { backgroundColor: saved ? p.emerald : '#FBBF24' },
                    ]}
                  >
                    {saved ? (
                      <BookmarkCheck size={16} color="#FFFFFF" />
                    ) : (
                      <BookmarkPlus size={16} color="#2B2533" />
                    )}
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      ) : (
        /* SPEAKING & AI COACH */
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[
              { id: 'shadowing' as const, label: 'Tirukan Kalimat' },
              { id: 'free' as const, label: 'Bebas + Koreksi AI' },
            ].map((item) => {
              const active = speakMode === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    tapHaptic();
                    setSpeakMode(item.id);
                    setAiResult(null);
                    setSpeakError(null);
                  }}
                  style={[
                    styles.subModeBtn,
                    {
                      backgroundColor: active ? p.primary : p.card,
                      borderColor: active ? p.primaryDark : p.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '900', color: active ? '#FFFFFF' : p.text }}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {speakMode === 'shadowing' ? (
            <View style={[styles.card, { backgroundColor: p.card, borderColor: p.primary }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ backgroundColor: p.primary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>
                    {activePrompt.cefr} • {activePrompt.context}
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    tapHaptic();
                    setPromptIdx((i) => (i + 1) % SPEAKING_PROMPTS.length);
                    setAiResult(null);
                    setSpeakError(null);
                    setTypedInput('');
                  }}
                  style={styles.gantiBtn}
                >
                  <RefreshCw size={13} color={p.primary} />
                  <Text style={{ fontSize: 12, fontWeight: '900', color: p.primary }}>Ganti</Text>
                </Pressable>
              </View>

              <Text style={{ fontSize: 19, fontWeight: '900', color: p.text, lineHeight: 26, marginTop: 8 }}>
                &ldquo;{activePrompt.sentence}&rdquo;
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '600', color: p.subtext }}>
                {activePrompt.translationId}
              </Text>

              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                <Pressable
                  onPress={() => void speakAudio(activePrompt.sentence, serverUrl, 'rachel', 1)}
                  style={[styles.fullBtn, { flex: 1, backgroundColor: p.primary, borderColor: p.primaryDark }]}
                >
                  <Volume2 size={15} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>Normal</Text>
                </Pressable>
                <Pressable
                  onPress={() => void speakAudio(activePrompt.sentence, serverUrl, 'charlotte', 0.82)}
                  style={[styles.fullBtn, { flex: 1, backgroundColor: '#FBBF24', borderColor: '#D97706' }]}
                >
                  <Volume2 size={15} color="#2B2533" />
                  <Text style={{ color: '#2B2533', fontSize: 12, fontWeight: '900' }}>Pelan</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={[styles.card, { backgroundColor: p.card, borderColor: p.primary }]}>
              <Text style={{ fontSize: 15, fontWeight: '900', color: p.text }}>
                Latihan Bicara Bebas
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '600', color: p.subtext, lineHeight: 18 }}>
                Ucapkan atau ketik kalimat bahasa Inggris apa saja. AI Coach Gemini akan menilai, membenarkan grammar, dan memberi versi native.
              </Text>
            </View>
          )}

          {/* Mic Native + Typed Fallback */}
          <View style={[styles.card, { backgroundColor: p.card, borderColor: p.border, alignItems: 'center' }]}>
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <Pressable
                disabled={evaluating}
                onPress={() => void handleToggleMic()}
                style={[
                  styles.micCircle,
                  {
                    backgroundColor: isRecording ? p.rose : p.primary,
                    borderColor: isRecording ? '#BE123C' : p.primaryDark,
                  },
                ]}
              >
                {evaluating ? (
                  <ActivityIndicator size="large" color="#FFFFFF" />
                ) : isRecording ? (
                  <Square size={26} color="#FFFFFF" fill="#FFFFFF" />
                ) : (
                  <Mic size={30} color="#FFFFFF" />
                )}
              </Pressable>
            </Animated.View>

            <Text style={{ fontSize: 14, fontWeight: '900', color: p.text, marginTop: 10, textAlign: 'center' }}>
              {evaluating
                ? 'AI Coach sedang menganalisis...'
                : isRecording
                  ? 'Sedang merekam... Tap kotak merah untuk selesai'
                  : 'Tap Mic untuk Rekam & Koreksi AI'}
            </Text>

            <View style={{ flexDirection: 'row', gap: 8, width: '100%', marginTop: 10 }}>
              <TextInput
                value={typedInput}
                onChangeText={setTypedInput}
                placeholder="Atau ketik kalimat Inggrismu di sini..."
                placeholderTextColor={p.subtext}
                style={[
                  styles.textInput,
                  { backgroundColor: p.inputBg, borderColor: p.border, color: p.text },
                ]}
              />
              <Pressable
                disabled={evaluating || !typedInput.trim()}
                onPress={() => void runAiCoach({ transcript: typedInput.trim() })}
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: p.primary,
                    opacity: evaluating || !typedInput.trim() ? 0.45 : 1,
                  },
                ]}
              >
                <Send size={17} color="#FFFFFF" />
              </Pressable>
            </View>

            {speakError ? (
              <View style={styles.errorRow}>
                <AlertCircle size={16} color="#F43F5E" />
                <Text style={{ flex: 1, fontSize: 12, fontWeight: '700', color: '#F43F5E' }}>
                  {speakError}
                </Text>
              </View>
            ) : null}
          </View>

          {aiResult ? (
            <View style={[styles.card, { backgroundColor: p.card, borderColor: p.primary }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: p.primary, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 }}>
                  <Bot size={14} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>
                    AI Coach Review
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor:
                      aiResult.score >= 80 ? p.emerald : aiResult.score >= 60 ? p.amber : p.rose,
                    paddingHorizontal: 12,
                    paddingVertical: 5,
                    borderRadius: 99,
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>
                    Skor {aiResult.score}/100
                  </Text>
                </View>
              </View>

              <View style={{ backgroundColor: isNight ? '#13112B' : '#F8FAFC', padding: 12, borderRadius: 14 }}>
                <Text style={{ fontSize: 10, fontWeight: '900', color: p.subtext }}>
                  UCAPAN / TULISAN KAMU:
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: p.text, marginTop: 2 }}>
                  &ldquo;{aiResult.transcript}&rdquo;
                </Text>
              </View>

              <View style={{ backgroundColor: 'rgba(16,185,129,0.12)', borderColor: p.emerald, borderWidth: 2, padding: 12, borderRadius: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: 10, fontWeight: '900', color: p.emerald }}>
                    KALIMAT TEPAT & NATURAL:
                  </Text>
                  <Pressable
                    onPress={() =>
                      void speakAudio(
                        aiResult.naturalAlternative || aiResult.correctedSentence,
                        serverUrl,
                        'adam'
                      )
                    }
                    style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: p.emerald, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Volume2 size={15} color="#FFFFFF" />
                  </Pressable>
                </View>
                <Text style={{ fontSize: 15, fontWeight: '900', color: p.text, marginTop: 4 }}>
                  {aiResult.correctedSentence}
                </Text>
                {aiResult.naturalAlternative &&
                aiResult.naturalAlternative !== aiResult.correctedSentence ? (
                  <Text style={{ fontSize: 12, fontWeight: '600', color: p.subtext, marginTop: 4 }}>
                    Versi Native: &ldquo;{aiResult.naturalAlternative}&rdquo;
                  </Text>
                ) : null}
              </View>

              {aiResult.mistakes.map((m, idx) => (
                <View key={idx} style={{ padding: 10, borderRadius: 14, borderWidth: 1, borderColor: '#FDA4AF', backgroundColor: 'rgba(244,63,94,0.08)' }}>
                  <Text style={{ fontSize: 12, fontWeight: '900', color: p.text }}>
                    <Text style={{ color: '#F43F5E', textDecorationLine: 'line-through' }}>{m.original}</Text>
                    {'  →  '}
                    <Text style={{ color: p.emerald }}>{m.correction}</Text>
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: p.subtext, marginTop: 3 }}>
                    {m.reasonId}
                  </Text>
                </View>
              ))}

              <View style={{ padding: 10, borderRadius: 14, backgroundColor: 'rgba(245,158,11,0.12)', borderWidth: 1, borderColor: '#FCD34D' }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: p.text }}>
                  Tips Pelafalan: {aiResult.pronunciationTipsId}
                </Text>
              </View>

              <Pressable
                onPress={() => void speakAudio(aiResult.coachReplyEn, serverUrl, 'rachel')}
                style={[styles.fullBtn, { backgroundColor: p.primary, borderColor: p.primaryDark }]}
              >
                <Volume2 size={16} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900' }}>
                  Dengar Balasan AI Coach
                </Text>
              </Pressable>
            </View>
          ) : null}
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
  comboBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  bestBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 2 },
  switchBar: { flexDirection: 'row', gap: 5, borderRadius: 20, borderWidth: 2, padding: 5 },
  switchBtn: { flex: 1, minHeight: 42, borderRadius: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  modPill: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 40, paddingHorizontal: 14, borderRadius: 14, borderWidth: 2 },
  card: { borderRadius: 24, borderWidth: 2, borderBottomWidth: 5, padding: 16, gap: 8 },
  trophyBox: { width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  fullBtn: {
    minHeight: 46,
    borderRadius: 15,
    borderWidth: 2,
    borderBottomWidth: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
  },
  optBtn: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 2,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  explainBox: { marginTop: 8, padding: 14, borderRadius: 18, borderWidth: 2 },
  ratePill: { minHeight: 40, paddingHorizontal: 12, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dialogLine: { padding: 12, borderRadius: 16, borderWidth: 2 },
  glossRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 14 },
  saveMiniBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  subModeBtn: { flex: 1, minHeight: 42, borderRadius: 15, borderWidth: 2, borderBottomWidth: 4, alignItems: 'center', justifyContent: 'center' },
  gantiBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: 'rgba(124,58,237,0.12)' },
  micCircle: { width: 80, height: 80, borderRadius: 40, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  textInput: { flex: 1, minHeight: 44, borderRadius: 14, borderWidth: 2, paddingHorizontal: 12, fontSize: 13, fontWeight: '700' },
  sendBtn: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%', padding: 10, borderRadius: 14, backgroundColor: 'rgba(244,63,94,0.12)' },
});
