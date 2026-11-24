import type {
  CompanionId,
  HeadgearId,
  OutfitId,
} from '../store/useArenStore';

export interface OutfitTheme {
  id: OutfitId;
  label: string;
  jacketName: string;
  swatchClass: string;
  jacketHex: number;
  sleeveHex: number;
  scarfHex: number;
  jacketFill: string;
  sleeveFill: string;
  scarfFill: string;
  bannerBg: string;
  bannerBorder: string;
  bannerSubtext: string;
  accentBtn: string;
  accentCard: string;
  previewStageDay: string;
  previewStageNight: string;
  activeRing: string;
}

export const OUTFIT_THEMES: Record<OutfitId, OutfitTheme> = {
  violet: {
    id: 'violet',
    label: 'Violet',
    jacketName: 'Violet Jacket',
    swatchClass: 'bg-violet-600',
    jacketHex: 0x7c3aed,
    sleeveHex: 0x6d28d9,
    scarfHex: 0xfacc15,
    jacketFill: '#7C3AED',
    sleeveFill: '#5B21B6',
    scarfFill: '#FACC15',
    bannerBg: 'bg-linear-to-br from-violet-600 via-purple-600 to-fuchsia-500',
    bannerBorder: 'border-violet-400',
    bannerSubtext: 'text-violet-100',
    accentBtn: 'border-violet-800 bg-violet-600 text-white',
    accentCard: 'border-violet-700 bg-violet-600 text-white',
    previewStageDay: 'border-violet-200 bg-linear-to-br from-violet-100 via-fuchsia-50 to-white',
    previewStageNight: 'border-violet-500/50 bg-linear-to-br from-violet-950/90 via-indigo-950 to-slate-900',
    activeRing: 'border-violet-500 bg-violet-500/15',
  },
  emerald: {
    id: 'emerald',
    label: 'Ranger',
    jacketName: 'Emerald Ranger',
    swatchClass: 'bg-emerald-500',
    jacketHex: 0x10b981,
    sleeveHex: 0x059669,
    scarfHex: 0xfef08a,
    jacketFill: '#10B981',
    sleeveFill: '#047857',
    scarfFill: '#FEF08A',
    bannerBg: 'bg-linear-to-br from-emerald-500 via-teal-500 to-cyan-600',
    bannerBorder: 'border-emerald-300',
    bannerSubtext: 'text-emerald-50',
    accentBtn: 'border-emerald-700 bg-emerald-500 text-white',
    accentCard: 'border-emerald-700 bg-emerald-500 text-white',
    previewStageDay: 'border-emerald-200 bg-linear-to-br from-emerald-100 via-teal-50 to-white',
    previewStageNight: 'border-emerald-500/50 bg-linear-to-br from-emerald-950/90 via-teal-950 to-slate-900',
    activeRing: 'border-emerald-500 bg-emerald-500/15',
  },
  coral: {
    id: 'coral',
    label: 'Coral',
    jacketName: 'Sunset Coral',
    swatchClass: 'bg-orange-500',
    jacketHex: 0xf97316,
    sleeveHex: 0xea580c,
    scarfHex: 0x38bdf8,
    jacketFill: '#F97316',
    sleeveFill: '#C2410C',
    scarfFill: '#38BDF8',
    bannerBg: 'bg-linear-to-br from-orange-500 via-rose-500 to-pink-500',
    bannerBorder: 'border-orange-300',
    bannerSubtext: 'text-orange-50',
    accentBtn: 'border-orange-700 bg-orange-500 text-white',
    accentCard: 'border-orange-700 bg-orange-500 text-white',
    previewStageDay: 'border-orange-200 bg-linear-to-br from-orange-100 via-rose-50 to-white',
    previewStageNight: 'border-orange-500/50 bg-linear-to-br from-orange-950/90 via-rose-950 to-slate-900',
    activeRing: 'border-orange-500 bg-orange-500/15',
  },
  cyber: {
    id: 'cyber',
    label: 'Cyber',
    jacketName: 'Cyber Cyan',
    swatchClass: 'bg-cyan-500',
    jacketHex: 0x06b6d4,
    sleeveHex: 0x0284c7,
    scarfHex: 0xf472b6,
    jacketFill: '#06B6D4',
    sleeveFill: '#0369A1',
    scarfFill: '#F472B6',
    bannerBg: 'bg-linear-to-br from-cyan-500 via-sky-500 to-blue-600',
    bannerBorder: 'border-cyan-300',
    bannerSubtext: 'text-cyan-50',
    accentBtn: 'border-cyan-700 bg-cyan-500 text-white',
    accentCard: 'border-cyan-700 bg-cyan-500 text-white',
    previewStageDay: 'border-cyan-200 bg-linear-to-br from-cyan-100 via-sky-50 to-white',
    previewStageNight: 'border-cyan-500/50 bg-linear-to-br from-cyan-950/90 via-sky-950 to-slate-900',
    activeRing: 'border-cyan-500 bg-cyan-500/15',
  },
  gold: {
    id: 'gold',
    label: 'Royal',
    jacketName: 'Royal Gold',
    swatchClass: 'bg-amber-500',
    jacketHex: 0xf59e0b,
    sleeveHex: 0xd97706,
    scarfHex: 0x4f46e5,
    jacketFill: '#F59E0B',
    sleeveFill: '#B45309',
    scarfFill: '#4F46E5',
    bannerBg: 'bg-linear-to-br from-amber-500 via-orange-500 to-yellow-500',
    bannerBorder: 'border-amber-300',
    bannerSubtext: 'text-amber-50',
    accentBtn: 'border-amber-700 bg-amber-500 text-white',
    accentCard: 'border-amber-700 bg-amber-500 text-white',
    previewStageDay: 'border-amber-200 bg-linear-to-br from-amber-100 via-yellow-50 to-white',
    previewStageNight: 'border-amber-500/50 bg-linear-to-br from-amber-950/90 via-orange-950 to-slate-900',
    activeRing: 'border-amber-500 bg-amber-500/15',
  },
};

export const OUTFIT_LIST: OutfitTheme[] = [
  OUTFIT_THEMES.violet,
  OUTFIT_THEMES.emerald,
  OUTFIT_THEMES.coral,
  OUTFIT_THEMES.cyber,
  OUTFIT_THEMES.gold,
];

export const HEADGEAR_THEMES: Record<
  HeadgearId,
  { id: HeadgearId; label: string; desc: string }
> = {
  cap: { id: 'cap', label: 'Explorer Cap', desc: 'Klasik petualang' },
  wizard: { id: 'wizard', label: 'Scholar Hat', desc: 'Topi penyihir kata' },
  crown: { id: 'crown', label: 'Streak Crown', desc: 'Mahkota emas' },
  visor: { id: 'visor', label: 'Cyber Visor', desc: 'Kacamata futuristik' },
};

export const HEADGEAR_LIST = [
  HEADGEAR_THEMES.cap,
  HEADGEAR_THEMES.wizard,
  HEADGEAR_THEMES.crown,
  HEADGEAR_THEMES.visor,
];

export const COMPANION_THEMES: Record<
  CompanionId,
  {
    id: CompanionId;
    label: string;
    dotClass: string;
    activeClass: string;
    orbFill: string;
    ringStroke: string;
    coreHex: number;
    emissiveHex: number;
    haloHex: number;
  }
> = {
  firefly: {
    id: 'firefly',
    label: 'Firefly Orb',
    dotClass: 'bg-amber-400',
    activeClass: 'border-amber-600 bg-amber-400 text-[#2B2533]',
    orbFill: '#FACC15',
    ringStroke: '#F59E0B',
    coreHex: 0xfef08a,
    emissiveHex: 0xf59e0b,
    haloHex: 0xfde047,
  },
  drone: {
    id: 'drone',
    label: 'Holo Drone',
    dotClass: 'bg-cyan-400',
    activeClass: 'border-cyan-700 bg-cyan-500 text-white',
    orbFill: '#38BDF8',
    ringStroke: '#06B6D4',
    coreHex: 0x67e8f9,
    emissiveHex: 0x06b6d4,
    haloHex: 0x38bdf8,
  },
  leaf: {
    id: 'leaf',
    label: 'Leaf Spirit',
    dotClass: 'bg-emerald-400',
    activeClass: 'border-emerald-700 bg-emerald-500 text-white',
    orbFill: '#34D399',
    ringStroke: '#10B981',
    coreHex: 0x6ee7b7,
    emissiveHex: 0x10b981,
    haloHex: 0x34d399,
  },
};

export const COMPANION_LIST = [
  COMPANION_THEMES.firefly,
  COMPANION_THEMES.drone,
  COMPANION_THEMES.leaf,
];
