import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  INITIAL_VOCAB_DECK,
  JOURNEY_NODES,
  type CefrLevel,
  type JourneyNode,
  type VocabCard,
  type VoiceId,
} from '../data/arenData';
import {
  DEFAULT_SERVER_URL,
  generateVocabFromServer,
  lookupWordFromServer,
} from '../services/api';
import type { ThemeMode } from '../theme';

export type ArenTab = 'home' | 'map' | 'vocab' | 'learn' | 'profile';
export type LearnSubtab = 'grammar' | 'listening' | 'speaking';

export interface NodeMasteryStatus {
  unlocked: boolean;
  mastered: boolean;
  vocabDone: number;
  vocabNeeded: number;
  bestScore: number;
  minDrillScore: number;
  listeningDone: boolean;
  speakingDone: boolean;
  overallRatio: number;
}

interface ArenState {
  activeTab: ArenTab;
  preferredVocabLevel: CefrLevel;
  preferredLearnSubtab: LearnSubtab;
  preferredGrammarModuleId: string;
  selectedNodeId: number;
  xp: number;
  streak: number;
  themeMode: ThemeMode;
  voiceId: VoiceId;
  serverUrl: string;
  completedIds: number[];
  completedModules: string[];
  moduleBestScores: Record<string, number>;
  speakingPassedCount: number;
  claimedMissions: string[];
  missions: {
    grammarSolved: number;
    flashcardsReviewed: number;
    listeningCompleted: number;
  };
  vocabDeck: VocabCard[];
  masteredWordIds: string[];
  weeklyXp: number[];
  dailyGoalMins: number;
  vocabLoading: boolean;
  vocabError: string | null;
  toastText: string | null;

  setActiveTab: (tab: ArenTab) => void;
  goToVocabLevel: (cefr: CefrLevel) => void;
  goToLearnTab: (subtab: LearnSubtab, moduleId?: string) => void;
  selectNode: (id: number) => void;
  toggleTheme: () => void;
  setVoiceId: (voice: VoiceId) => void;
  setServerUrl: (url: string) => void;
  showToast: (text: string) => void;
  clearToast: () => void;
  claimMissionReward: (missionId: string, reward: number) => void;
  recordGrammarAnswer: (correct: boolean, bonusXp?: number) => void;
  completeGrammarModule: (moduleId: string, reward: number, scorePct: number) => void;
  rateFlashcardSM2: (cardId: string, quality: 1 | 2 | 3 | 4) => void;
  loadMoreVocab: (cefr: CefrLevel, limit?: number) => Promise<number>;
  searchAndAddWord: (word: string, cefr: CefrLevel) => Promise<boolean>;
  saveWordToDeck: (word: {
    word: string;
    ipa: string;
    meaningId: string;
    example: string;
    cefr: CefrLevel;
  }) => boolean;
  completeListeningSession: () => void;
  recordSpeakingSuccess: (reward: number) => void;
  setDailyGoal: (mins: number) => void;
  resetProgress: () => void;
}

export function getUnlockedNodeIds(completedIds: number[]): number[] {
  const unlocked = [1];
  for (const node of JOURNEY_NODES) {
    if (node.id === 1) continue;
    if (completedIds.includes(node.id - 1)) unlocked.push(node.id);
  }
  return unlocked;
}

export function evaluateNodeMastery(
  node: JourneyNode,
  state: Pick<
    ArenState,
    | 'vocabDeck'
    | 'masteredWordIds'
    | 'moduleBestScores'
    | 'missions'
    | 'speakingPassedCount'
    | 'completedIds'
  >
): NodeMasteryStatus {
  const unlocked = node.id === 1 || state.completedIds.includes(node.id - 1);
  const masteredSet = new Set(state.masteredWordIds);
  const vocabDone = state.vocabDeck.filter(
    (c) => c.cefr === node.cefr && masteredSet.has(c.id)
  ).length;
  const bestScore = state.moduleBestScores[node.requirements.moduleId] || 0;
  const listeningDone =
    !node.requirements.needListening || state.missions.listeningCompleted >= 1;
  const speakingDone =
    !node.requirements.needSpeaking || state.speakingPassedCount >= 1;

  const checks = [
    Math.min(1, vocabDone / Math.max(1, node.requirements.vocabNeeded)),
    Math.min(1, bestScore / node.requirements.minDrillScore),
  ];
  if (node.requirements.needListening) checks.push(listeningDone ? 1 : 0);
  if (node.requirements.needSpeaking) checks.push(speakingDone ? 1 : 0);

  const overallRatio = checks.reduce((a, b) => a + b, 0) / checks.length;
  const mastered =
    unlocked &&
    vocabDone >= node.requirements.vocabNeeded &&
    bestScore >= node.requirements.minDrillScore &&
    listeningDone &&
    speakingDone;

  return {
    unlocked,
    mastered,
    vocabDone,
    vocabNeeded: node.requirements.vocabNeeded,
    bestScore,
    minDrillScore: node.requirements.minDrillScore,
    listeningDone,
    speakingDone,
    overallRatio,
  };
}

function recomputeCompleted(state: ArenState): {
  completedIds: number[];
  newlyUnlocked: JourneyNode | null;
} {
  const nextCompleted = [...state.completedIds];
  let newlyUnlocked: JourneyNode | null = null;
  for (const node of JOURNEY_NODES) {
    if (nextCompleted.includes(node.id)) continue;
    const status = evaluateNodeMastery(node, { ...state, completedIds: nextCompleted });
    if (status.mastered) {
      nextCompleted.push(node.id);
      const nextIsland = JOURNEY_NODES.find((n) => n.id === node.id + 1);
      if (nextIsland) newlyUnlocked = nextIsland;
    }
  }
  return { completedIds: nextCompleted, newlyUnlocked };
}

function bumpToday(weekly: number[], gain: number): number[] {
  const next = [...weekly];
  next[6] = (next[6] || 0) + gain;
  return next;
}

const INITIAL_PERSISTED = {
  selectedNodeId: 1,
  xp: 120,
  streak: 1,
  themeMode: 'day' as ThemeMode,
  voiceId: 'rachel' as VoiceId,
  serverUrl: DEFAULT_SERVER_URL,
  completedIds: [] as number[],
  completedModules: [] as string[],
  moduleBestScores: {} as Record<string, number>,
  speakingPassedCount: 0,
  claimedMissions: [] as string[],
  missions: { grammarSolved: 0, flashcardsReviewed: 0, listeningCompleted: 0 },
  vocabDeck: INITIAL_VOCAB_DECK,
  masteredWordIds: [] as string[],
  weeklyXp: [30, 45, 55, 40, 70, 60, 25],
  dailyGoalMins: 15,
};

export const useArenStore = create<ArenState>()(
  persist(
    (set, get) => ({
      ...INITIAL_PERSISTED,
      activeTab: 'home',
      preferredVocabLevel: 'A1',
      preferredLearnSubtab: 'grammar',
      preferredGrammarModuleId: 'a1-foundations',
      vocabLoading: false,
      vocabError: null,
      toastText: null,

      setActiveTab: (activeTab) => set({ activeTab }),
      goToVocabLevel: (cefr) => set({ preferredVocabLevel: cefr, activeTab: 'vocab' }),
      goToLearnTab: (subtab, moduleId) =>
        set((s) => ({
          preferredLearnSubtab: subtab,
          preferredGrammarModuleId: moduleId || s.preferredGrammarModuleId,
          activeTab: 'learn',
        })),
      selectNode: (selectedNodeId) => set({ selectedNodeId }),
      toggleTheme: () =>
        set((s) => ({ themeMode: s.themeMode === 'day' ? 'night' : 'day' })),
      setVoiceId: (voiceId) => set({ voiceId }),
      setServerUrl: (url) =>
        set({ serverUrl: url.trim().replace(/\/+$/, '') || DEFAULT_SERVER_URL }),
      showToast: (toastText) => set({ toastText }),
      clearToast: () => set({ toastText: null }),

      claimMissionReward: (missionId, reward) =>
        set((s) => {
          if (s.claimedMissions.includes(missionId)) return s;
          return {
            claimedMissions: [...s.claimedMissions, missionId],
            xp: s.xp + reward,
            weeklyXp: bumpToday(s.weeklyXp, reward),
            toastText: `Quest Selesai! +${reward} XP`,
          };
        }),

      recordGrammarAnswer: (correct, bonusXp = 0) =>
        set((s) => {
          const gain = correct ? 15 + bonusXp : 0;
          return {
            xp: s.xp + gain,
            weeklyXp: gain > 0 ? bumpToday(s.weeklyXp, gain) : s.weeklyXp,
            missions: {
              ...s.missions,
              grammarSolved: correct
                ? s.missions.grammarSolved + 1
                : s.missions.grammarSolved,
            },
            toastText: gain > 0 ? `+${gain} XP` : s.toastText,
          };
        }),

      completeGrammarModule: (moduleId, reward, scorePct) =>
        set((s) => {
          const moduleBestScores = {
            ...s.moduleBestScores,
            [moduleId]: Math.max(s.moduleBestScores[moduleId] || 0, scorePct),
          };
          const passed = scorePct >= 80;
          const completedModules =
            passed && !s.completedModules.includes(moduleId)
              ? [...s.completedModules, moduleId]
              : s.completedModules;
          const draft = {
            ...s,
            moduleBestScores,
            completedModules,
            xp: s.xp + reward,
            weeklyXp: bumpToday(s.weeklyXp, reward),
          };
          const { completedIds, newlyUnlocked } = recomputeCompleted(draft);
          return {
            moduleBestScores,
            completedModules,
            completedIds,
            xp: draft.xp,
            weeklyXp: draft.weeklyXp,
            toastText: newlyUnlocked
              ? `Pulau ${newlyUnlocked.cefr} Terbuka!`
              : `Skor ${scorePct}% (+${reward} XP)`,
          };
        }),

      rateFlashcardSM2: (cardId, quality) =>
        set((s) => {
          const vocabDeck = s.vocabDeck.map((card) => {
            if (card.id !== cardId) return card;
            if (quality === 1) return { ...card, repetitions: 0, interval: 1 };
            const q = quality === 2 ? 3 : quality === 3 ? 4 : 5;
            const nextEf = Math.max(
              1.3,
              card.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
            );
            const nextRep = card.repetitions + 1;
            const nextInterval =
              nextRep === 1 ? 1 : nextRep === 2 ? 4 : Math.round(card.interval * nextEf);
            return {
              ...card,
              repetitions: nextRep,
              easeFactor: Number(nextEf.toFixed(2)),
              interval: nextInterval,
            };
          });

          const masteredWordIds =
            quality >= 3 && !s.masteredWordIds.includes(cardId)
              ? [...s.masteredWordIds, cardId]
              : s.masteredWordIds;
          const gain = quality >= 3 ? 12 : 5;
          const draft = {
            ...s,
            vocabDeck,
            masteredWordIds,
            xp: s.xp + gain,
            weeklyXp: bumpToday(s.weeklyXp, gain),
            missions: {
              ...s.missions,
              flashcardsReviewed: s.missions.flashcardsReviewed + 1,
            },
          };
          const { completedIds, newlyUnlocked } = recomputeCompleted(draft);
          return {
            vocabDeck,
            masteredWordIds,
            completedIds,
            xp: draft.xp,
            weeklyXp: draft.weeklyXp,
            missions: draft.missions,
            toastText: newlyUnlocked
              ? `Pulau ${newlyUnlocked.cefr} Terbuka!`
              : `+${gain} XP`,
          };
        }),

      loadMoreVocab: async (cefr, limit = 6) => {
        if (get().vocabLoading) return 0;
        set({ vocabLoading: true, vocabError: null });
        try {
          const existing = get().vocabDeck.map((c) => c.word);
          const cards = await generateVocabFromServer(
            get().serverUrl,
            cefr,
            existing,
            limit
          );
          set((s) => ({
            vocabDeck: [...cards, ...s.vocabDeck],
            vocabLoading: false,
            toastText: `+${cards.length} Kosakata Baru (${cefr})!`,
          }));
          return cards.length;
        } catch (err) {
          set({
            vocabLoading: false,
            vocabError:
              err instanceof Error
                ? err.message
                : 'Gagal memuat kosakata baru. Cek koneksi internet.',
          });
          return 0;
        }
      },

      searchAndAddWord: async (word, cefr) => {
        const clean = word.trim();
        if (!clean || get().vocabLoading) return false;
        if (get().vocabDeck.some((c) => c.word.toLowerCase() === clean.toLowerCase())) {
          set({ vocabError: `Kata "${clean}" sudah ada di daftar.` });
          return false;
        }
        set({ vocabLoading: true, vocabError: null });
        try {
          const card = await lookupWordFromServer(get().serverUrl, clean, cefr);
          set((s) => ({
            vocabDeck: [card, ...s.vocabDeck],
            xp: s.xp + 10,
            weeklyXp: bumpToday(s.weeklyXp, 10),
            vocabLoading: false,
            toastText: `"${card.word}" ditambahkan! +10 XP`,
          }));
          return true;
        } catch (err) {
          set({
            vocabLoading: false,
            vocabError:
              err instanceof Error ? err.message : 'Kata tidak ditemukan.',
          });
          return false;
        }
      },

      saveWordToDeck: (item) => {
        if (get().vocabDeck.some((c) => c.word.toLowerCase() === item.word.toLowerCase())) {
          return false;
        }
        const card: VocabCard = {
          id: 'saved-' + Date.now().toString(36),
          word: item.word.charAt(0).toUpperCase() + item.word.slice(1),
          cefr: item.cefr,
          ipa: item.ipa,
          partOfSpeech: 'saved',
          meaningId: item.meaningId,
          example: item.example,
          tip: 'Disimpan dari Listening Lab.',
          category: 'Listening',
          interval: 1,
          easeFactor: 2.5,
          repetitions: 0,
        };
        set((s) => ({
          vocabDeck: [card, ...s.vocabDeck],
          xp: s.xp + 10,
          weeklyXp: bumpToday(s.weeklyXp, 10),
          toastText: `"${card.word}" tersimpan! +10 XP`,
        }));
        return true;
      },

      completeListeningSession: () =>
        set((s) => {
          const draft = {
            ...s,
            xp: s.xp + 25,
            weeklyXp: bumpToday(s.weeklyXp, 25),
            missions: {
              ...s.missions,
              listeningCompleted: s.missions.listeningCompleted + 1,
            },
          };
          const { completedIds, newlyUnlocked } = recomputeCompleted(draft);
          return {
            xp: draft.xp,
            weeklyXp: draft.weeklyXp,
            missions: draft.missions,
            completedIds,
            toastText: newlyUnlocked
              ? `Pulau ${newlyUnlocked.cefr} Terbuka!`
              : 'Listening Selesai! +25 XP',
          };
        }),

      recordSpeakingSuccess: (reward) =>
        set((s) => {
          const draft = {
            ...s,
            xp: s.xp + reward,
            weeklyXp: bumpToday(s.weeklyXp, reward),
            speakingPassedCount: s.speakingPassedCount + 1,
          };
          const { completedIds, newlyUnlocked } = recomputeCompleted(draft);
          return {
            xp: draft.xp,
            weeklyXp: draft.weeklyXp,
            speakingPassedCount: draft.speakingPassedCount,
            completedIds,
            toastText: newlyUnlocked
              ? `Pulau ${newlyUnlocked.cefr} Terbuka!`
              : `Speaking Pass! +${reward} XP`,
          };
        }),

      setDailyGoal: (dailyGoalMins) => set({ dailyGoalMins }),
      resetProgress: () =>
        set({
          ...INITIAL_PERSISTED,
          activeTab: 'home',
          vocabError: null,
          toastText: 'Progres direset.',
        }),
    }),
    {
      name: 'aren-english-rn-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        selectedNodeId: s.selectedNodeId,
        xp: s.xp,
        streak: s.streak,
        themeMode: s.themeMode,
        voiceId: s.voiceId,
        serverUrl: s.serverUrl,
        completedIds: s.completedIds,
        completedModules: s.completedModules,
        moduleBestScores: s.moduleBestScores,
        speakingPassedCount: s.speakingPassedCount,
        claimedMissions: s.claimedMissions,
        missions: s.missions,
        vocabDeck: s.vocabDeck,
        masteredWordIds: s.masteredWordIds,
        weeklyXp: s.weeklyXp,
        dailyGoalMins: s.dailyGoalMins,
      }),
    }
  )
);
