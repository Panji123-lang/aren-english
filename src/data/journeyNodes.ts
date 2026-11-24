import type { CefrLevel } from './vocabData';

export type LandmarkType = 'meadow' | 'camp' | 'harbor' | 'peak' | 'citadel';

export interface BiomeTheme {
  name: string;
  dotClass: string;
  emblemBg: string;
  cardBg: string;
  cardBorder: string;
  badgeBg: string;
  badgeText: string;
  btnBg: string;
  btnBorder: string;
  barBg: string;
  pillActiveBg: string;
  pillActiveBorder: string;
  islandTopHex: number;
  islandBaseHex: number;
  ringHex: number;
}

export interface MasteryRequirement {
  vocabNeeded: number;
  moduleId: string;
  minDrillScore: number;
  needListening?: boolean;
  needSpeaking?: boolean;
}

export interface JourneyNode {
  id: number;
  title: string;
  subtitle: string;
  metaLabel: string;
  cefr: CefrLevel;
  xpReward: number;
  position: [number, number, number];
  landmark: LandmarkType;
  targetTab: 'learn' | 'practice';
  requirements: MasteryRequirement;
  biome: BiomeTheme;
}

export const JOURNEY_NODES: JourneyNode[] = [
  {
    id: 1,
    title: 'Everyday Foundations',
    subtitle: 'Kosakata dasar, to be (am/is/are), & kalimat perkenalan pemula',
    metaLabel: 'Pemula A1 • Buka A2',
    cefr: 'A1',
    xpReward: 50,
    position: [-2.6, 0.05, 3.3],
    landmark: 'meadow',
    targetTab: 'practice',
    requirements: {
      vocabNeeded: 4,
      moduleId: 'a1-foundations',
      minDrillScore: 80,
    },
    biome: {
      name: 'Emerald Meadow',
      dotClass: 'bg-emerald-500',
      emblemBg: 'bg-emerald-500 text-white',
      cardBg: 'bg-linear-to-br from-emerald-50 via-white to-lime-50',
      cardBorder: 'border-emerald-300',
      badgeBg: 'bg-emerald-500/15',
      badgeText: 'text-emerald-800',
      btnBg: 'bg-emerald-500 hover:bg-emerald-600 text-white',
      btnBorder: 'border-emerald-700',
      barBg: 'bg-emerald-500',
      pillActiveBg: 'bg-emerald-500 text-white',
      pillActiveBorder: 'border-emerald-700',
      islandTopHex: 0x34d399,
      islandBaseHex: 0xb45309,
      ringHex: 0x10b981,
    },
  },
  {
    id: 2,
    title: 'Tenses Camp',
    subtitle: 'Present simple vs continuous & past tense drills',
    metaLabel: 'A2 • Buka B1',
    cefr: 'A2',
    xpReward: 65,
    position: [1.8, 0.25, 1.5],
    landmark: 'camp',
    targetTab: 'learn',
    requirements: {
      vocabNeeded: 3,
      moduleId: 'tenses-camp',
      minDrillScore: 80,
    },
    biome: {
      name: 'Sunset Coral',
      dotClass: 'bg-orange-500',
      emblemBg: 'bg-orange-500 text-white',
      cardBg: 'bg-linear-to-br from-orange-50 via-white to-rose-50',
      cardBorder: 'border-orange-300',
      badgeBg: 'bg-orange-500/15',
      badgeText: 'text-orange-800',
      btnBg: 'bg-orange-500 hover:bg-orange-600 text-white',
      btnBorder: 'border-orange-700',
      barBg: 'bg-orange-500',
      pillActiveBg: 'bg-orange-500 text-white',
      pillActiveBorder: 'border-orange-700',
      islandTopHex: 0xfb923c,
      islandBaseHex: 0x9a3412,
      ringHex: 0xf97316,
    },
  },
  {
    id: 3,
    title: 'Listening Harbor',
    subtitle: 'Passive voice, dialog tersinkron & simpan kosakata audio',
    metaLabel: 'B1 • Buka B1+',
    cefr: 'B1',
    xpReward: 80,
    position: [-1.5, 0.48, -0.7],
    landmark: 'harbor',
    targetTab: 'learn',
    requirements: {
      vocabNeeded: 3,
      moduleId: 'passive-voice',
      minDrillScore: 80,
      needListening: true,
    },
    biome: {
      name: 'Tropical Ocean',
      dotClass: 'bg-cyan-500',
      emblemBg: 'bg-cyan-500 text-white',
      cardBg: 'bg-linear-to-br from-cyan-50 via-white to-sky-50',
      cardBorder: 'border-cyan-300',
      badgeBg: 'bg-cyan-500/15',
      badgeText: 'text-cyan-800',
      btnBg: 'bg-cyan-500 hover:bg-cyan-600 text-white',
      btnBorder: 'border-cyan-700',
      barBg: 'bg-cyan-500',
      pillActiveBg: 'bg-cyan-500 text-white',
      pillActiveBorder: 'border-cyan-700',
      islandTopHex: 0x22d3ee,
      islandBaseHex: 0x0e7490,
      ringHex: 0x06b6d4,
    },
  },
  {
    id: 4,
    title: 'Speaking Peak',
    subtitle: 'Shadowing drills & uji pelafalan mikrofon langsung',
    metaLabel: 'B1+ • Buka B2',
    cefr: 'B1+',
    xpReward: 95,
    position: [2.1, 0.78, -2.5],
    landmark: 'peak',
    targetTab: 'practice',
    requirements: {
      vocabNeeded: 3,
      moduleId: 'passive-voice',
      minDrillScore: 80,
      needSpeaking: true,
    },
    biome: {
      name: 'Vivid Violet',
      dotClass: 'bg-violet-500',
      emblemBg: 'bg-violet-600 text-white',
      cardBg: 'bg-linear-to-br from-violet-50 via-white to-fuchsia-50',
      cardBorder: 'border-violet-300',
      badgeBg: 'bg-violet-500/15',
      badgeText: 'text-violet-800',
      btnBg: 'bg-violet-600 hover:bg-violet-700 text-white',
      btnBorder: 'border-violet-800',
      barBg: 'bg-violet-600',
      pillActiveBg: 'bg-violet-600 text-white',
      pillActiveBorder: 'border-violet-800',
      islandTopHex: 0xa78bfa,
      islandBaseHex: 0x5b21b6,
      ringHex: 0x8b5cf6,
    },
  },
  {
    id: 5,
    title: 'Grammar Citadel',
    subtitle: 'Conditionals, penalaran kompleks & fluency boss quest',
    metaLabel: 'B2 • Final Boss',
    cefr: 'B2',
    xpReward: 130,
    position: [-0.3, 1.12, -4.5],
    landmark: 'citadel',
    targetTab: 'learn',
    requirements: {
      vocabNeeded: 3,
      moduleId: 'conditionals',
      minDrillScore: 80,
    },
    biome: {
      name: 'Royal Berry',
      dotClass: 'bg-pink-500',
      emblemBg: 'bg-pink-600 text-white',
      cardBg: 'bg-linear-to-br from-pink-50 via-white to-amber-50',
      cardBorder: 'border-pink-300',
      badgeBg: 'bg-pink-500/15',
      badgeText: 'text-pink-800',
      btnBg: 'bg-pink-600 hover:bg-pink-700 text-white',
      btnBorder: 'border-pink-800',
      barBg: 'bg-pink-600',
      pillActiveBg: 'bg-pink-600 text-white',
      pillActiveBorder: 'border-pink-800',
      islandTopHex: 0xf472b6,
      islandBaseHex: 0x831843,
      ringHex: 0xec4899,
    },
  },
];
