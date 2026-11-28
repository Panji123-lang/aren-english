import { type FormEvent, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from 'framer-motion';
import {
  CheckCircle2,
  Eye,
  Layers,
  List,
  Loader2,
  Lock,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { JOURNEY_NODES } from '../../data/journeyNodes';
import type { CefrLevel } from '../../data/vocabData';
import { getUnlockedNodeIds, useArenStore } from '../../store/useArenStore';
import { triggerLightHaptic } from '../../services/nativeSystem';
import { playSfx } from '../../services/soundFx';
import { speakAudio } from '../../services/audioService';
import {
  getSavedVoice,
  setSavedVoice,
  VOICE_OPTIONS,
  type VoiceId,
} from '../../services/serverConfig';
import { springBouncy, springSnappy } from '../../styles/motionTokens';

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B1+', 'B2'];

export function VocabView() {
  const store = useArenStore();
  const {
    themeMode,
    soundEnabled,
    vocabDeck,
    masteredWordIds,
    preferredVocabLevel,
    vocabApiLoading,
    vocabApiError,
    rateFlashcardSM2,
    loadApiVocabForLevel,
    searchAndAddWordFromApi,
  } = store;

  const [selectedCefr, setSelectedCefr] = useState<CefrLevel>(preferredVocabLevel);
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeVoice, setActiveVoice] = useState<VoiceId>(() => getSavedVoice());
  const [playingAudio, setPlayingAudio] = useState(false);
  const autoFetchedRef = useRef<Set<CefrLevel>>(new Set());

  const dragX = useMotionValue(0);
  const cardRotate = useTransform(dragX, [-160, 0, 160], [-11, 0, 11]);
  const rightStampOpacity = useTransform(dragX, [35, 105], [0, 1]);
  const leftStampOpacity = useTransform(dragX, [-105, -35], [1, 0]);
  const nextCardScale = useTransform(dragX, [-160, 0, 160], [0.98, 0.94, 0.98]);

  const filteredDeck = vocabDeck.filter((c) => c.cefr === selectedCefr);

  useEffect(() => {
    if (
      filteredDeck.length < 8 &&
      !autoFetchedRef.current.has(selectedCefr) &&
      !vocabApiLoading
    ) {
      autoFetchedRef.current.add(selectedCefr);
      void loadApiVocabForLevel(selectedCefr, 6);
    }
  }, [selectedCefr, filteredDeck.length, vocabApiLoading, loadApiVocabForLevel]);

  const isNight = themeMode === 'night';
  const unlockedIds = getUnlockedNodeIds(store);
  const unlockedCefrs = new Set(
    JOURNEY_NODES.filter((n) => unlockedIds.includes(n.id)).map((n) => n.cefr)
  );

  const deck = filteredDeck.length > 0 ? filteredDeck : vocabDeck;
  const safeCardIdx = cardIdx % Math.max(1, deck.length);
  const activeCard = deck[safeCardIdx];

  const masteredInLevel = deck.filter((c) => masteredWordIds.includes(c.id)).length;
  const targetNode = JOURNEY_NODES.find((n) => n.cefr === selectedCefr);
  const neededInLevel = targetNode?.requirements.vocabNeeded || 4;

  const handleSpeak = async (text: string, directAudioUrl?: string, speed = 1) => {
    void triggerLightHaptic();
    setPlayingAudio(true);
    try {
      await speakAudio(text, {
        voice: activeVoice,
        speed,
        directAudioUrl,
      });
    } finally {
      setPlayingAudio(false);
    }
  };

  const handleChangeVoice = (voice: VoiceId) => {
    void triggerLightHaptic();
    setActiveVoice(voice);
    setSavedVoice(voice);
  };

  const handleRate = (quality: 1 | 2 | 3 | 4) => {
    if (!activeCard) return;
    void triggerLightHaptic();
    rateFlashcardSM2(activeCard.id, quality);
    setFlipped(false);
    dragX.set(0);
    window.setTimeout(() => {
      setCardIdx((i) => (i + 1) % Math.max(1, deck.length));
    }, 150);
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x > 105) handleRate(3);
    else if (info.offset.x < -105) handleRate(1);
  };

  const handleManualFetch = async () => {
    void triggerLightHaptic();
    const added = await loadApiVocabForLevel(selectedCefr, 6);
    if (added > 0) {
      setCardIdx(0);
      setFlipped(false);
    }
  };

  const handleSearchSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!searchQuery.trim() || vocabApiLoading) return;
    const ok = await searchAndAddWordFromApi(searchQuery, selectedCefr);
    if (ok) {
      setSearchQuery('');
      setCardIdx(0);
      setFlipped(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 px-4 pt-safe pb-32">
      {/* Header Bersih Tanpa Istilah Teknis */}
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-extrabold tracking-wider text-orange-500 uppercase">
            Vocab Studio
          </p>
          <h1 className="font-display text-2xl font-black">Kosakata {selectedCefr}</h1>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span
            className={[
              'inline-flex items-center gap-1 rounded-2xl border-2 px-2.5 py-1 text-[11px] font-black tabular-nums',
              isNight
                ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                : 'border-emerald-300 bg-emerald-100 text-emerald-800',
            ].join(' ')}
          >
            <Sparkles className="h-3 w-3" />
            <span>{deck.length} Kosakata</span>
          </span>
          <span className="text-[11px] font-extrabold opacity-75 tabular-nums">
            Hafal {selectedCefr}: {masteredInLevel}/{neededInLevel}
          </span>
        </div>
      </header>

      {/* Level CEFR Filter */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
        {CEFR_LEVELS.map((lvl) => {
          const active = selectedCefr === lvl;
          const unlocked = unlockedCefrs.has(lvl);
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                void triggerLightHaptic();
                setSelectedCefr(lvl);
                setCardIdx(0);
                setFlipped(false);
              }}
              className={[
                'btn-tactile flex min-h-11 shrink-0 items-center gap-1 rounded-2xl border-2 px-3.5 font-display text-xs font-black',
                active
                  ? 'border-orange-700 bg-orange-500 text-white'
                  : isNight
                    ? 'border-indigo-800 bg-[#1B1936] text-slate-200'
                    : 'border-amber-200 border-b-amber-300 bg-white text-[#2B2533]',
              ].join(' ')}
            >
              {!unlocked ? <Lock className="h-3 w-3 opacity-70" /> : null}
              <span>{lvl}</span>
            </button>
          );
        })}
      </div>

      {/* Pilihan Karakter Suara (ElevenLabs / Neural) */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <span className="shrink-0 text-[11px] font-black opacity-70">Suara:</span>
        {VOICE_OPTIONS.map((v) => {
          const selected = activeVoice === v.id;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => handleChangeVoice(v.id)}
              className={[
                'min-h-9 shrink-0 rounded-full border-2 px-3 text-[11px] font-extrabold transition-colors',
                selected
                  ? 'border-violet-600 bg-violet-600 text-white'
                  : isNight
                    ? 'border-indigo-800 bg-[#1B1936] text-indigo-200'
                    : 'border-amber-200 bg-white text-[#2B2533]',
              ].join(' ')}
            >
              {v.name} • {v.accent}
            </button>
          );
        })}
      </div>

      {/* Pencarian Kamus & Muat Kosakata Baru */}
      <div
        className={[
          'clay-card flex flex-col gap-2.5 p-3.5',
          isNight
            ? 'border-indigo-700/60 bg-[#1B1936] text-white'
            : 'border-amber-200 bg-white text-[#2B2533]',
        ].join(' ')}
      >
        <form onSubmit={(e) => void handleSearchSubmit(e)} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kata Inggris (cth: brave, focus)..."
              className={[
                'min-h-11 w-full rounded-2xl border-2 py-2 pr-3 pl-9 text-xs font-bold outline-none focus:border-orange-500',
                isNight
                  ? 'border-indigo-700 bg-slate-900/70 text-white placeholder:text-indigo-300/60'
                  : 'border-amber-200 bg-amber-50/50 text-[#2B2533] placeholder:text-slate-400',
              ].join(' ')}
            />
          </div>
          <button
            type="submit"
            disabled={vocabApiLoading || !searchQuery.trim()}
            className="btn-tactile min-h-11 shrink-0 rounded-2xl border-2 border-orange-700 bg-orange-500 px-3.5 font-display text-xs font-black text-white disabled:opacity-50"
          >
            Tambah
          </button>
        </form>

        <button
          type="button"
          disabled={vocabApiLoading}
          onClick={() => void handleManualFetch()}
          className={[
            'btn-tactile flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 font-display text-xs font-black disabled:opacity-70',
            isNight
              ? 'border-cyan-600 bg-cyan-500/20 text-cyan-200'
              : 'border-sky-400 border-b-sky-600 bg-sky-500 text-white',
          ].join(' ')}
        >
          {vocabApiLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          <span>
            {vocabApiLoading
              ? 'Menyiapkan Kosakata ' + selectedCefr + '...'
              : 'Muat +6 Kosakata Baru (' + selectedCefr + ')'}
          </span>
        </button>

        {vocabApiError ? (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-xl border border-rose-400 bg-rose-500/15 px-3 py-2 text-[11px] font-bold text-rose-500"
          >
            <span>{vocabApiError}</span>
            <button
              type="button"
              onClick={() => void handleManualFetch()}
              className="shrink-0 rounded-lg bg-rose-500 px-2 py-1 text-[10px] font-black text-white"
            >
              Coba Lagi
            </button>
          </div>
        ) : null}
      </div>

      {/* Mode Switch */}
      <div
        className={[
          'grid grid-cols-2 gap-1.5 rounded-3xl border-2 p-1.5 shadow-sm',
          isNight ? 'border-indigo-700 bg-[#1B1936]' : 'border-amber-200 bg-white',
        ].join(' ')}
      >
        {[
          { id: 'cards' as const, label: 'Flashcards', icon: Layers },
          {
            id: 'list' as const,
            label: 'Daftar Kata (' + String(deck.length) + ')',
            icon: List,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = viewMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                void triggerLightHaptic();
                playSfx('tap', soundEnabled);
                setViewMode(item.id);
              }}
              className={[
                'relative flex min-h-11 items-center justify-center gap-2 rounded-2xl font-display text-xs font-black transition-colors',
                active ? 'text-white' : isNight ? 'text-indigo-200' : 'text-[#655E70]',
              ].join(' ')}
            >
              {active ? (
                <motion.span
                  layoutId="vocab-view-pill"
                  transition={springSnappy}
                  className="absolute inset-0 rounded-2xl bg-orange-500 shadow-sm"
                />
              ) : null}
              <Icon className="relative z-10 h-4 w-4" />
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {viewMode === 'cards' && activeCard ? (
          <motion.div
            key="vocab-cards-pane"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={springSnappy}
            className="flex flex-col gap-4"
          >
            <div className="perspective-1000 relative pt-1 pb-3">
              <div
                aria-hidden="true"
                className={[
                  'pointer-events-none absolute inset-x-5 top-4 bottom-0 rounded-4xl border-2 opacity-50',
                  isNight ? 'border-violet-700 bg-[#1B1936]' : 'border-amber-200 bg-amber-100',
                ].join(' ')}
              />
              <motion.div
                aria-hidden="true"
                style={{ scale: nextCardScale }}
                className={[
                  'pointer-events-none absolute inset-x-2.5 top-2.5 bottom-1.5 rounded-4xl border-2 opacity-80',
                  isNight ? 'border-orange-500/35 bg-[#231942]' : 'border-orange-200 bg-orange-50',
                ].join(' ')}
              />

              <motion.div
                key={activeCard.id}
                initial={{ scale: 0.92, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                transition={springBouncy}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.75}
                style={{ x: dragX, rotate: cardRotate }}
                onDragEnd={handleDragEnd}
                className="relative z-10 touch-pan-y"
              >
                <motion.span
                  style={{ opacity: rightStampOpacity }}
                  className="pointer-events-none absolute top-5 left-5 z-20 -rotate-12 rounded-2xl border-2 border-emerald-200 bg-emerald-500 px-3 py-1 font-display text-xs font-black text-white shadow-md"
                >
                  PAHAM! +12 XP
                </motion.span>
                <motion.span
                  style={{ opacity: leftStampOpacity }}
                  className="pointer-events-none absolute top-5 right-5 z-20 rotate-12 rounded-2xl border-2 border-rose-200 bg-rose-500 px-3 py-1 font-display text-xs font-black text-white shadow-md"
                >
                  ULANGI
                </motion.span>

                <motion.div
                  animate={{ rotateY: flipped ? 180 : 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                  onClick={() => {
                    void triggerLightHaptic();
                    playSfx('flip', soundEnabled);
                    setFlipped((f) => !f);
                  }}
                  className="preserve-3d relative h-84 w-full cursor-pointer"
                >
                  {/* Sisi Depan (Anti-Overflow) */}
                  <div
                    className={[
                      'backface-hidden clay-card absolute inset-0 flex flex-col justify-between overflow-hidden p-6',
                      isNight
                        ? 'border-orange-500/50 bg-linear-to-br from-[#231942] via-[#1B1936] to-[#2B1B3D] text-white'
                        : 'border-orange-300 bg-linear-to-br from-amber-50 via-white to-orange-100 text-[#2B2533]',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-orange-500 px-3 py-1 text-[11px] font-black text-white">
                        {activeCard.cefr} • {activeCard.category}
                      </span>
                      <span className="text-xs font-black opacity-75 tabular-nums">
                        {safeCardIdx + 1} / {deck.length}
                      </span>
                    </div>

                    <div className="my-auto py-3 text-center">
                      <h2 className="font-display text-4xl font-black break-words">
                        {activeCard.word}
                      </h2>
                      <p className="mt-1.5 text-sm font-bold text-orange-500">
                        {activeCard.ipa} • {activeCard.partOfSpeech}
                      </p>
                      <button
                        type="button"
                        disabled={playingAudio}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleSpeak(activeCard.word, activeCard.audioUrl);
                        }}
                        className="btn-tactile mx-auto mt-4 inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-orange-400 bg-orange-500/15 px-4 text-xs font-black text-orange-500 disabled:opacity-65"
                      >
                        {playingAudio ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Volume2 className="h-4 w-4" />
                        )}
                        <span>{playingAudio ? 'Memutar...' : 'Dengar Pelafalan'}</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-center gap-1.5 text-xs font-bold opacity-75">
                      <Eye className="h-4 w-4 text-orange-500" />
                      <span>Tap untuk balik • Geser kanan jika paham</span>
                    </div>
                  </div>

                  {/* Sisi Belakang (Anti-Overflow + Inner Scroll) */}
                  <div className="backface-hidden rotate-y-180 clay-card absolute inset-0 flex flex-col justify-between overflow-hidden border-violet-400 bg-linear-to-br from-violet-600 via-indigo-600 to-purple-700 p-6 text-white">
                    <div className="flex shrink-0 items-center justify-between">
                      <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-black">
                        ARTI & KONTEKS ({activeCard.cefr})
                      </span>
                      <span className="text-xs font-bold text-violet-200 tabular-nums">
                        Next: {activeCard.interval}d
                      </span>
                    </div>

                    <div className="my-2 min-h-0 flex-1 overflow-y-auto pr-1">
                      <h3 className="font-display text-2xl leading-snug font-black break-words">
                        {activeCard.meaningId}
                      </h3>
                      <div className="mt-3 rounded-2xl bg-white/15 p-3.5 backdrop-blur-xs">
                        <p className="text-sm leading-relaxed font-medium text-white">
                          &ldquo;{activeCard.example}&rdquo;
                        </p>
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed font-medium text-amber-200">
                        {activeCard.tip}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={playingAudio}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleSpeak(activeCard.example, undefined, 0.94);
                      }}
                      className="btn-tactile flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-2xl border-2 border-violet-300 border-b-violet-900 bg-white/20 text-xs font-black text-white disabled:opacity-65"
                    >
                      {playingAudio ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                      <span>Putar Kalimat Contoh</span>
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            </div>

            <div
              className={[
                'clay-card p-4',
                isNight
                  ? 'border-indigo-700/60 bg-[#1B1936] text-white'
                  : 'border-amber-200 bg-white text-[#2B2533]',
              ].join(' ')}
            >
              <p className="text-center text-xs font-extrabold opacity-75">
                Pilih <strong>Good / Easy</strong> saat sudah hafal untuk membuka gembok {selectedCefr}:
              </p>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {[
                  { q: 1 as const, label: 'Again', sub: '1d', cls: 'border-rose-700 bg-rose-500 text-white' },
                  { q: 2 as const, label: 'Hard', sub: '2d', cls: 'border-amber-600 bg-amber-400 text-[#2B2533]' },
                  { q: 3 as const, label: 'Good', sub: '4d', cls: 'border-emerald-700 bg-emerald-500 text-white' },
                  { q: 4 as const, label: 'Easy', sub: '7d+', cls: 'border-sky-700 bg-sky-500 text-white' },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => handleRate(btn.q)}
                    className={[
                      'btn-tactile flex min-h-13 flex-col items-center justify-center rounded-2xl border-2 px-1 font-display',
                      btn.cls,
                    ].join(' ')}
                  >
                    <span className="text-xs font-black">{btn.label}</span>
                    <span className="text-[10px] font-bold opacity-85">{btn.sub}</span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="vocab-list-pane"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={springSnappy}
            className="flex flex-col gap-2.5"
          >
            {deck.map((card, idx) => {
              const isMastered = masteredWordIds.includes(card.id);
              return (
                <div
                  key={card.id}
                  className={[
                    'clay-card flex items-center justify-between gap-3 p-3.5',
                    isNight
                      ? 'border-indigo-700/60 bg-[#1B1936] text-white'
                      : 'border-amber-200 bg-white text-[#2B2533]',
                  ].join(' ')}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCardIdx(idx);
                      setFlipped(false);
                      setViewMode('cards');
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-base font-black">
                        {card.word}
                      </span>
                      <span className="text-xs font-bold text-orange-500">
                        {card.ipa}
                      </span>
                      {isMastered ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : null}
                    </div>
                    <p className="mt-0.5 truncate text-xs font-semibold opacity-80">
                      {card.meaningId}
                    </p>
                  </button>

                  <button
                    type="button"
                    aria-label={'Dengar ' + card.word}
                    onClick={() => void handleSpeak(card.word, card.audioUrl)}
                    className="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-orange-400 bg-orange-500/15 text-orange-500"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
