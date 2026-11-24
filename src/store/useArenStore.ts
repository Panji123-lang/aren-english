
import { create } from 'zustand';
import { JOURNEY_NODES, type JourneyNode } from '../data/journeyNodes';
import {
  INITIAL_VOCAB_DECK,
  type CefrLevel,
  type VocabCard,
} from '../data/vocabData';
import {
  fetchLevelVocabFromApi,
  lookupSingleWordFromApi,
} from '../services/vocabApi';
import { playSfx } from '../services/soundFx';

export type ArenTab = 'home' | 'map' | 'vocab' | 'learn' | 'profile';
export type LearnSubtab = 'grammar' | 'listening' | 'speaking';
export type ThemeMode = 'day' | 'night';
export type OutfitId = 'violet' | 'emerald' | 'coral' | 'cyber' | 'gold';
export type HeadgearId = 'cap' | 'wizard' | 'crown' | 'visor';
export type CompanionId = 'firefly' | 'drone' | 'leaf';

export interface AvatarConfig {
  outfit: OutfitId;
  headgear: HeadgearId;
  companion: CompanionId;
}

export interface DailyMissions {
  grammarSolved: number;
  flashcardsReviewed: number;
  listeningCompleted: number;
}

export interface FxToast {
  id: number;
  text: string;
  tone: 'xp' | 'celebrate' | 'combo';
}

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

interface PersistedSlice {
  selectedNodeId: number;
  xp: number;
  streak: number;
  hearts: number;
  themeMode: ThemeMode;
  soundEnabled: boolean;
  avatarConfig: AvatarConfig;
  completedIds: number[];
  completedModules: string[];
  moduleBestScores: Record<string, number>;
  speakingPassedCount: number;
  claimedMissions: string[];
  missions: DailyMissions;
  vocabDeck: VocabCard[];
  masteredWordIds: string[];
  weeklyXp: number[];
  dailyGoalMins: number;
}

interface ArenState extends PersistedSlice {
  activeTab: ArenTab;
  preferredVocabLevel: CefrLevel;
  preferredLearnSubtab: LearnSubtab;
  preferredGrammarModuleId: string;
  vocabApiLoading: boolean;
  vocabApiError: string | null;
  vocabApiSyncedCount: number;
  fxQueue: FxToast[];
  setActiveTab: (tab: ArenTab) => void;
  goToVocabLevel: (cefr: CefrLevel) => void;
  goToLearnTab: (subtab: LearnSubtab, moduleId?: string) => void;
  selectNode: (id: number) => void;
  toggleTheme: () => void;
  toggleSound: () => void;
  setAvatarConfig: (partial: Partial<AvatarConfig>) => void;
  pushFx: (text: string, tone?: FxToast['tone']) => void;
  dismissFx: (id: number) => void;
  claimMissionReward: (missionId: string, reward: number) => void;
  recordGrammarAnswer: (correct: boolean, bonusXp?: number) => void;
  completeGrammarModule: (moduleId: string, reward: number, scorePct?: number) => void;
  rateFlashcardSM2: (cardId: string, quality: 1 | 2 | 3 | 4) => void;
  loadApiVocabForLevel: (cefr: CefrLevel, limit?: number) => Promise<number>;
  searchAndAddWordFromApi: (query: string, cefr: CefrLevel) => Promise<boolean>;
  saveWordToDeck: (word: {
    word: string;
    ipa: string;
    meaningId: string;
    example: string;
    cefr?: CefrLevel;
  }) => boolean;
  completeListeningSession: () => void;
  recordSpeakingSuccess: (reward: number) => void;
  setDailyGoal: (mins: number) => void;
  resetProgress: () => void;
}

const STORAGE_KEY = 'aren-english-clay-v5';

const DEFAULT_SLICE: PersistedSlice = {
  selectedNodeId: 1,
  xp: 120,
  streak: 1,
  hearts: 5,
  themeMode: 'day',
  soundEnabled: true,
  avatarConfig: {
    outfit: 'violet',
    headgear: 'cap',
    companion: 'firefly',
  },
  completedIds: [],
  completedModules: [],
  moduleBestScores: {},
  speakingPassedCount: 0,
  claimedMissions: [],
  missions: {
    grammarSolved: 0,
    flashcardsReviewed: 0,
    listeningCompleted: 0,
  },
  vocabDeck: INITIAL_VOCAB_DECK,
  masteredWordIds: [],
  weeklyXp: [30, 45, 55, 40, 70, 60, 25],
  dailyGoalMins: 15,
};

export function evaluateNodeMastery(
  node: JourneyNode,
  state: Pick<
    PersistedSlice,
    | 'vocabDeck'
    | 'masteredWordIds'
    | 'moduleBestScores'
    | 'missions'
    | 'speakingPassedCount'
    | 'completedIds'
  >
): NodeMasteryStatus {
  const prevNode = JOURNEY_NODES.find((n) => n.id === node.id - 1);
  const unlocked =
    node.id === 1 || (prevNode ? state.completedIds.includes(prevNode.id) : true);

  const masteredSet = new Set(state.masteredWordIds);
  const vocabDone = state.vocabDeck.filter(
    (card) => card.cefr === node.cefr && masteredSet.has(card.id)
  ).length;

  const bestScore = state.moduleBestScores[node.requirements.moduleId] || 0;
  const listeningDone =
    !node.requirements.needListening || state.missions.listeningCompleted >= 1;
  const speakingDone =
    !node.requirements.needSpeaking || state.speakingPassedCount >= 1;

  const vocabRatio = Math.min(1, vocabDone / Math.max(1, node.requirements.vocabNeeded));
  const drillRatio = Math.min(1, bestScore / node.requirements.minDrillScore);

  const checks: number[] = [vocabRatio, drillRatio];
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

export function getUnlockedNodeIds(
  state: Pick<PersistedSlice, 'completedIds'>
): number[] {
  const unlocked = [1];
  for (const node of JOURNEY_NODES) {
    if (node.id === 1) continue;
    if (state.completedIds.includes(node.id - 1)) {
      unlocked.push(node.id);
    }
  }
  return unlocked;
}

function recomputeMasteredIslands(
  slice: PersistedSlice
): { completedIds: number[]; newlyUnlockedNode: JourneyNode | null } {
  const nextCompleted = [...slice.completedIds];
  let newlyUnlockedNode: JourneyNode | null = null;

  for (const node of JOURNEY_NODES) {
    if (nextCompleted.includes(node.id)) continue;
    const status = evaluateNodeMastery(node, {
      ...slice,
      completedIds: nextCompleted,
    });
    if (status.mastered) {
      nextCompleted.push(node.id);
      const nextIsland = JOURNEY_NODES.find((n) => n.id === node.id + 1);
      if (nextIsland) newlyUnlockedNode = nextIsland;
    }
  }

  return { completedIds: nextCompleted, newlyUnlockedNode };
}

function loadState(): PersistedSlice {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('aren-english-clay-v4');
    if (!raw) return DEFAULT_SLICE;
    const parsed = JSON.parse(raw) as Partial<PersistedSlice>;
    return {
      ...DEFAULT_SLICE,
      ...parsed,
      avatarConfig: {
        ...DEFAULT_SLICE.avatarConfig,
        ...(parsed.avatarConfig || {}),
      },
      missions: {
        ...DEFAULT_SLICE.missions,
        ...(parsed.missions || {}),
      },
      moduleBestScores: parsed.moduleBestScores || {},
      claimedMissions: Array.isArray(parsed.claimedMissions)
        ? parsed.claimedMissions
        : [],
      vocabDeck:
        Array.isArray(parsed.vocabDeck) && parsed.vocabDeck.length > 0
          ? parsed.vocabDeck.map((c) => ({ ...c, cefr: c.cefr || 'A1' }))
          : DEFAULT_SLICE.vocabDeck,
      weeklyXp:
        Array.isArray(parsed.weeklyXp) && parsed.weeklyXp.length === 7
          ? parsed.weeklyXp
          : DEFAULT_SLICE.weeklyXp,
    };
  } catch {
    return DEFAULT_SLICE;
  }
}

function saveState(state: PersistedSlice): void {
  try {
    const payload: PersistedSlice = {
      selectedNodeId: state.selectedNodeId,
      xp: state.xp,
      streak: state.streak,
      hearts: state.hearts,
      themeMode: state.themeMode,
      soundEnabled: state.soundEnabled,
      avatarConfig: state.avatarConfig,
      completedIds: state.completedIds,
      completedModules: state.completedModules,
      moduleBestScores: state.moduleBestScores,
      speakingPassedCount: state.speakingPassedCount,
      claimedMissions: state.claimedMissions,
      missions: state.missions,
      vocabDeck: state.vocabDeck,
      masteredWordIds: state.masteredWordIds,
      weeklyXp: state.weeklyXp,
      dailyGoalMins: state.dailyGoalMins,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Abaikan jika storage penuh
  }
}

function bumpTodayXp(weekly: number[], gain: number): number[] {
  const next = [...weekly];
  next[6] = (next[6] || 0) + gain;
  return next;
}

const initial = loadState();
const initialApiCount = initial.vocabDeck.filter((c) => c.source === 'api').length;
let fxCounter = 1;

export const useArenStore = create<ArenState>((set, get) => ({
  ...initial,
  activeTab: 'home',
  preferredVocabLevel: 'A1',
  preferredLearnSubtab: 'grammar',
  preferredGrammarModuleId: 'a1-foundations',
  vocabApiLoading: false,
  vocabApiError: null,
  vocabApiSyncedCount: initialApiCount,
  fxQueue: [],

  setActiveTab: (activeTab) => {
    playSfx('tap', get().soundEnabled);
    set({ activeTab });
  },

  goToVocabLevel: (cefr) => {
    playSfx('tap', get().soundEnabled);
    set({ preferredVocabLevel: cefr, activeTab: 'vocab' });
  },

  goToLearnTab: (subtab, moduleId) => {
    playSfx('tap', get().soundEnabled);
    set((state) => ({
      preferredLearnSubtab: subtab,
      preferredGrammarModuleId: moduleId || state.preferredGrammarModuleId,
      activeTab: 'learn',
    }));
  },

  selectNode: (selectedNodeId) =>
    set((state) => {
      const unlocked = getUnlockedNodeIds(state);
      if (state.selectedNodeId !== selectedNodeId) {
        playSfx(
          unlocked.includes(selectedNodeId) ? 'hop' : 'wrong',
          state.soundEnabled
        );
      }
      const next = { ...state, selectedNodeId };
      saveState(next);
      return { selectedNodeId };
    }),

  toggleTheme: () =>
    set((state) => {
      const themeMode: ThemeMode = state.themeMode === 'day' ? 'night' : 'day';
      playSfx('tap', state.soundEnabled);
      const next = { ...state, themeMode };
      saveState(next);
      return { themeMode };
    }),

  toggleSound: () =>
    set((state) => {
      const soundEnabled = !state.soundEnabled;
      if (soundEnabled) playSfx('emote', true);
      const next = { ...state, soundEnabled };
      saveState(next);
      return { soundEnabled };
    }),

  setAvatarConfig: (partial) =>
    set((state) => {
      playSfx('emote', state.soundEnabled);
      const avatarConfig = { ...state.avatarConfig, ...partial };
      const next = { ...state, avatarConfig };
      saveState(next);
      return { avatarConfig };
    }),

  pushFx: (text, tone = 'xp') =>
    set((state) => ({
      fxQueue: [...state.fxQueue.slice(-2), { id: fxCounter++, text, tone }],
    })),

  dismissFx: (id) =>
    set((state) => ({
      fxQueue: state.fxQueue.filter((item) => item.id !== id),
    })),

  claimMissionReward: (missionId, reward) =>
    set((state) => {
      if (state.claimedMissions.includes(missionId)) return state;
      playSfx('celebrate', state.soundEnabled);
      const claimedMissions = [...state.claimedMissions, missionId];
      const xp = state.xp + reward;
      const weeklyXp = bumpTodayXp(state.weeklyXp, reward);
      const next = { ...state, claimedMissions, xp, weeklyXp };
      saveState(next);
      return {
        claimedMissions,
        xp,
        weeklyXp,
        fxQueue: [
          ...state.fxQueue.slice(-2),
          {
            id: fxCounter++,
            text: 'Quest Claimed! +' + String(reward) + ' XP',
            tone: 'celebrate',
          },
        ],
      };
    }),

  recordGrammarAnswer: (correct, bonusXp = 0) =>
    set((state) => {
      playSfx(correct ? 'correct' : 'wrong', state.soundEnabled);
      const gain = correct ? 15 + bonusXp : 0;
      const xp = state.xp + gain;
      const weeklyXp =
        gain > 0 ? bumpTodayXp(state.weeklyXp, gain) : state.weeklyXp;
      const hearts = correct ? state.hearts : Math.max(1, state.hearts - 1);
      const missions = {
        ...state.missions,
        grammarSolved: correct
          ? state.missions.grammarSolved + 1
          : state.missions.grammarSolved,
      };
      const next = { ...state, xp, weeklyXp, hearts, missions };
      saveState(next);
      return {
        xp,
        weeklyXp,
        hearts,
        missions,
        fxQueue:
          gain > 0
            ? [
                ...state.fxQueue.slice(-2),
                {
                  id: fxCounter++,
                  text:
                    bonusXp > 0
                      ? 'COMBO! +' + String(gain) + ' XP'
                      : '+' + String(gain) + ' XP',
                  tone: bonusXp > 0 ? 'combo' : 'xp',
                },
              ]
            : state.fxQueue,
      };
    }),

  completeGrammarModule: (moduleId, reward, scorePct = 100) =>
    set((state) => {
      playSfx('celebrate', state.soundEnabled);
      const prevBest = state.moduleBestScores[moduleId] || 0;
      const moduleBestScores = {
        ...state.moduleBestScores,
        [moduleId]: Math.max(prevBest, scorePct),
      };
      const passed = scorePct >= 80;
      const completedModules =
        passed && !state.completedModules.includes(moduleId)
          ? [...state.completedModules, moduleId]
          : state.completedModules;

      const xp = state.xp + reward;
      const weeklyXp = bumpTodayXp(state.weeklyXp, reward);
      const draft: PersistedSlice = {
        ...state,
        completedModules,
        moduleBestScores,
        xp,
        weeklyXp,
      };
      const { completedIds, newlyUnlockedNode } = recomputeMasteredIslands(draft);
      const next = { ...draft, completedIds };
      saveState(next);

      const toastText = newlyUnlockedNode
        ? 'Pulau ' + newlyUnlockedNode.cefr + ' Terbuka!'
        : passed
          ? 'Lulus ' + String(scorePct) + '%! +' + String(reward) + ' XP'
          : 'Skor ' + String(scorePct) + '% (Butuh 80%)';

      return {
        completedModules,
        moduleBestScores,
        completedIds,
        xp,
        weeklyXp,
        fxQueue: [
          ...state.fxQueue.slice(-2),
          {
            id: fxCounter++,
            text: toastText,
            tone: newlyUnlockedNode || passed ? 'celebrate' : 'xp',
          },
        ],
      };
    }),

  rateFlashcardSM2: (cardId, quality) =>
    set((state) => {
      playSfx(quality >= 3 ? 'correct' : 'tap', state.soundEnabled);
      const vocabDeck = state.vocabDeck.map((card) => {
        if (card.id !== cardId) return card;
        if (quality === 1) {
          return { ...card, repetitions: 0, interval: 1 };
        }
        const qMap = { 2: 3, 3: 4, 4: 5 } as const;
        const q = qMap[quality];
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
        quality >= 3 && !state.masteredWordIds.includes(cardId)
          ? [...state.masteredWordIds, cardId]
          : state.masteredWordIds;

      const gain = quality >= 3 ? 12 : 5;
      const xp = state.xp + gain;
      const weeklyXp = bumpTodayXp(state.weeklyXp, gain);
      const missions = {
        ...state.missions,
        flashcardsReviewed: state.missions.flashcardsReviewed + 1,
      };
      const draft: PersistedSlice = {
        ...state,
        vocabDeck,
        masteredWordIds,
        xp,
        weeklyXp,
        missions,
      };
      const { completedIds, newlyUnlockedNode } = recomputeMasteredIslands(draft);
      const next = { ...draft, completedIds };
      saveState(next);

      if (newlyUnlockedNode) playSfx('celebrate', state.soundEnabled);

      return {
        vocabDeck,
        masteredWordIds,
        completedIds,
        xp,
        weeklyXp,
        missions,
        fxQueue: [
          ...state.fxQueue.slice(-2),
          {
            id: fxCounter++,
            text: newlyUnlockedNode
              ? 'Pulau ' + newlyUnlockedNode.cefr + ' Terbuka!'
              : '+' + String(gain) + ' XP',
            tone: newlyUnlockedNode ? 'celebrate' : 'xp',
          },
        ],
      };
    }),

  loadApiVocabForLevel: async (cefr, limit = 6) => {
    if (get().vocabApiLoading) return 0;
    set({ vocabApiLoading: true, vocabApiError: null });
    try {
      const existing = get().vocabDeck.map((c) => c.word);
      const fetched = await fetchLevelVocabFromApi(cefr, existing, limit);
      set((state) => {
        playSfx('correct', state.soundEnabled);
        const vocabDeck = [...fetched, ...state.vocabDeck];
        const vocabApiSyncedCount = vocabDeck.filter((c) => c.source === 'api').length;
        const next = { ...state, vocabDeck };
        saveState(next);
        return {
          vocabDeck,
          vocabApiSyncedCount,
          vocabApiLoading: false,
          vocabApiError: null,
          fxQueue: [
            ...state.fxQueue.slice(-2),
            {
              id: fxCounter++,
              text: '+' + String(fetched.length) + ' Kata ' + cefr + ' dari API!',
              tone: 'celebrate',
            },
          ],
        };
      });
      return fetched.length;
    } catch {
      set({
        vocabApiLoading: false,
        vocabApiError:
          'Gagal terhubung ke API kosakata. Cek koneksi internet lalu klik Coba Lagi.',
      });
      return 0;
    }
  },

  searchAndAddWordFromApi: async (query, cefr) => {
    const clean = query.trim();
    if (!clean) return false;
    const exists = get().vocabDeck.some(
      (c) => c.word.toLowerCase() === clean.toLowerCase()
    );
    if (exists) {
      set({ vocabApiError: 'Kata "' + clean + '" sudah ada di deck Vocab kamu.' });
      return false;
    }
    set({ vocabApiLoading: true, vocabApiError: null });
    try {
      const card = await lookupSingleWordFromApi(clean, cefr);
      set((state) => {
        playSfx('celebrate', state.soundEnabled);
        const vocabDeck = [card, ...state.vocabDeck];
        const vocabApiSyncedCount = vocabDeck.filter((c) => c.source === 'api').length;
        const xp = state.xp + 10;
        const weeklyXp = bumpTodayXp(state.weeklyXp, 10);
        const next = { ...state, vocabDeck, xp, weeklyXp };
        saveState(next);
        return {
          vocabDeck,
          vocabApiSyncedCount,
          xp,
          weeklyXp,
          vocabApiLoading: false,
          vocabApiError: null,
          fxQueue: [
            ...state.fxQueue.slice(-2),
            {
              id: fxCounter++,
              text: '"' + card.word + '" ditambahkan! +10 XP',
              tone: 'celebrate',
            },
          ],
        };
      });
      return true;
    } catch (err) {
      set({
        vocabApiLoading: false,
        vocabApiError:
          err instanceof Error
            ? err.message
            : 'Kata tidak ditemukan di Dictionary API.',
      });
      return false;
    }
  },

  saveWordToDeck: (word) => {
    let added = false;
    set((state) => {
      const exists = state.vocabDeck.some(
        (c) => c.word.toLowerCase() === word.word.toLowerCase()
      );
      if (exists) return state;
      added = true;
      playSfx('correct', state.soundEnabled);
      const newCard: VocabCard = {
        id: 'saved-' + Date.now().toString(36),
        word: word.word.charAt(0).toUpperCase() + word.word.slice(1),
        cefr: word.cefr || 'B1',
        ipa: word.ipa,
        partOfSpeech: 'saved',
        meaningId: word.meaningId,
        example: word.example,
        tip: 'Disimpan langsung dari Listening Harbor.',
        category: 'Listening',
        source: 'starter',
        interval: 1,
        easeFactor: 2.5,
        repetitions: 0,
      };
      const vocabDeck = [newCard, ...state.vocabDeck];
      const xp = state.xp + 10;
      const weeklyXp = bumpTodayXp(state.weeklyXp, 10);
      const next = { ...state, vocabDeck, xp, weeklyXp };
      saveState(next);
      return {
        vocabDeck,
        xp,
        weeklyXp,
        fxQueue: [
          ...state.fxQueue.slice(-2),
          { id: fxCounter++, text: 'Saved! +10 XP', tone: 'xp' },
        ],
      };
    });
    return added;
  },

  completeListeningSession: () =>
    set((state) => {
      playSfx('celebrate', state.soundEnabled);
      const gain = 25;
      const xp = state.xp + gain;
      const weeklyXp = bumpTodayXp(state.weeklyXp, gain);
      const missions = {
        ...state.missions,
        listeningCompleted: state.missions.listeningCompleted + 1,
      };
      const draft: PersistedSlice = { ...state, xp, weeklyXp, missions };
      const { completedIds, newlyUnlockedNode } = recomputeMasteredIslands(draft);
      const next = { ...draft, completedIds };
      saveState(next);
      return {
        xp,
        weeklyXp,
        completedIds,
        missions,
        fxQueue: [
          ...state.fxQueue.slice(-2),
          {
            id: fxCounter++,
            text: newlyUnlockedNode
              ? 'Pulau ' + newlyUnlockedNode.cefr + ' Terbuka!'
              : 'Listening Done! +25 XP',
            tone: 'celebrate',
          },
        ],
      };
    }),

  recordSpeakingSuccess: (reward) =>
    set((state) => {
      playSfx('celebrate', state.soundEnabled);
      const xp = state.xp + reward;
      const weeklyXp = bumpTodayXp(state.weeklyXp, reward);
      const speakingPassedCount = state.speakingPassedCount + 1;
      const draft: PersistedSlice = {
        ...state,
        xp,
        weeklyXp,
        speakingPassedCount,
      };
      const { completedIds, newlyUnlockedNode } = recomputeMasteredIslands(draft);
      const next = { ...draft, completedIds };
      saveState(next);
      return {
        xp,
        weeklyXp,
        speakingPassedCount,
        completedIds,
        fxQueue: [
          ...state.fxQueue.slice(-2),
          {
            id: fxCounter++,
            text: newlyUnlockedNode
              ? 'Pulau ' + newlyUnlockedNode.cefr + ' Terbuka!'
              : 'Speaking Pass! +' + String(reward) + ' XP',
            tone: 'celebrate',
          },
        ],
      };
    }),

  setDailyGoal: (dailyGoalMins) =>
    set((state) => {
      playSfx('tap', state.soundEnabled);
      const next = { ...state, dailyGoalMins };
      saveState(next);
      return { dailyGoalMins };
    }),

  resetProgress: () =>
    set(() => {
      saveState(DEFAULT_SLICE);
      return {
        ...DEFAULT_SLICE,
        activeTab: 'home',
        preferredVocabLevel: 'A1',
        preferredLearnSubtab: 'grammar',
        preferredGrammarModuleId: 'a1-foundations',
        vocabApiError: null,
        vocabApiSyncedCount: 0,
        fxQueue: [],
      };
    }),
}));
