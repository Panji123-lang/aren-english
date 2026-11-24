import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from 'framer-motion';
import {
  CheckCircle2,
  CloudDownload,
  Eye,
  Layers,
  Loader2,
  Lock,
  Mic,
  MicOff,
  RefreshCw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { JOURNEY_NODES } from '../../data/journeyNodes';
import { SPEAKING_PROMPTS, type CefrLevel } from '../../data/vocabData';
import { getUnlockedNodeIds, useArenStore } from '../../store/useArenStore';
import { triggerLightHaptic } from '../../services/nativeSystem';
import { playSfx } from '../../services/soundFx';
import { springBouncy, springSnappy } from '../../styles/motionTokens';

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B1+', 'B2'];

export function PracticeView() {
  const store = useArenStore();
  const {
    themeMode,
    soundEnabled,
    vocabDeck,
    masteredWordIds,
    preferredPracticeLevel,
    vocabApiLoading,
    vocabApiError,
    rateFlashcardSM2,
    loadApiVocabForLevel,
    recordSpeakingSuccess,
  } = store;

  const [mode, setMode] = useState<'flashcards' | 'speaking'>('flashcards');
  const [selectedCefr, setSelectedCefr] = useState<CefrLevel>(preferredPracticeLevel);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const dragX = useMotionValue(0);
  const cardRotate = useTransform(dragX, [-160, 0, 160], [-11, 0, 11]);
  const rightStampOpacity = useTransform(dragX, [35, 105], [0, 1]);
  const leftStampOpacity = useTransform(dragX, [-105, -35], [1, 0]);
  const nextCardScale = useTransform(dragX, [-160, 0, 160], [0.98, 0.94, 0.98]);

  const [promptIdx, setPromptIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [micStatus, setMicStatus] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    setSelectedCefr(preferredPracticeLevel);
    setCardIdx(0);
    setFlipped(false);
  }, [preferredPracticeLevel]);

  const isNight = themeMode === 'night';
  const unlockedIds = getUnlockedNodeIds(store);
  const unlockedCefrs = new Set(
    JOURNEY_NODES.filter((n) => unlockedIds.includes(n.id)).map((n) => n.cefr)
  );

  const filteredDeck = vocabDeck.filter((c) => c.cefr === selectedCefr);
  const deck = filteredDeck.length > 0 ? filteredDeck : vocabDeck;
  const safeCardIdx = cardIdx % Math.max(1, deck.length);
  const activeCard = deck[safeCardIdx];

  const masteredInLevel = deck.filter((c) => masteredWordIds.includes(c.id)).length;
  const targetNode = JOURNEY_NODES.find((n) => n.cefr === selectedCefr);
  const neededInLevel = targetNode?.requirements.vocabNeeded || 4;
  const activePrompt = SPEAKING_PROMPTS[promptIdx % SPEAKING_PROMPTS.length];

  const speakCard = (text: string, audioUrl?: string, speed = 0.92) => {
    void triggerLightHaptic();
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      void audio.play().catch(() => {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'en-US';
          u.rate = speed;
          window.speechSynthesis.speak(u);
        }
      });
      return;
    }
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = speed;
    window.speechSynthesis.speak(u);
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

  const handleLoadFromApi = async () => {
    void triggerLightHaptic();
    const added = await loadApiVocabForLevel(selectedCefr);
    if (added > 0) {
      setCardIdx(0);
      setFlipped(false);
    }
  };

  const getAccuracyScore = (target: string, actual: string) => {
    const cleanTarget = target.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(Boolean);
    const cleanActual = new Set(
      actual.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(Boolean)
    );
    const matched = cleanTarget.filter((w) => cleanActual.has(w)).length;
    const pct = cleanTarget.length > 0 ? Math.round((matched / cleanTarget.length) * 100) : 0;
    return { cleanTarget, cleanActual, pct };
  };

  const toggleMic = () => {
    void triggerLightHaptic();
    playSfx('tap', soundEnabled);
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setMicStatus('Browser belum mendukung Speech Recognition. Coba Chrome Android/Desktop.');
      return;
    }
    setMicStatus(null);
    setSpokenText('');
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      setSpokenText(transcript);
      const { pct } = getAccuracyScore(activePrompt.sentence, transcript);
      if (pct >= 65) recordSpeakingSuccess(30);
    };
    rec.onerror = () => {
      setMicStatus('Mikrofon tidak menangkap suara. Pastikan izin mikrofon aktif.');
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const speakingEval = spokenText ? getAccuracyScore(activePrompt.sentence, spokenText) : null;

  return (
    <div className="flex flex-col gap-4 px-4 pt-safe pb-32">
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-extrabold tracking-wider text-orange-500 uppercase">
            Vocab API + Active Recall
          </p>
          <h1 className="font-display text-2xl font-black">
            {mode === 'flashcards' ? 'SM-2 Flashcards' : 'Speaking Peak'}
          </h1>
        </div>
        <span
          className={[
            'rounded-2xl border-2 px-3 py-1.5 text-xs font-black tabular-nums',
            isNight
              ? 'border-orange-500/40 bg-orange-500/20 text-orange-300'
              : 'border-orange-300 bg-orange-100 text-orange-800',
          ].join(' ')}
        >
          {selectedCefr}: {masteredInLevel}/{neededInLevel}
        </span>
      </header>

      {/* Segmented Switch */}
      <div
        className={[
          'grid grid-cols-2 gap-1.5 rounded-3xl border-2 p-1.5 shadow-sm',
          isNight ? 'border-indigo-700 bg-[#1B1936]' : 'border-amber-200 bg-white',
        ].join(' ')}
      >
        {[
          { id: 'flashcards' as const, label: 'Flashcards', icon: Layers, activeBg: 'bg-orange-500' },
          { id: 'speaking' as const, label: 'Speaking', icon: Mic, activeBg: 'bg-violet-600' },
        ].map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                void triggerLightHaptic();
                playSfx('tap', soundEnabled);
                setMode(item.id);
              }}
              className={[
                'relative flex min-h-12 items-center justify-center gap-2 rounded-2xl font-display text-sm font-black transition-colors',
                active ? 'text-white' : isNight ? 'text-indigo-200' : 'text-[#655E70]',
              ].join(' ')}
            >
              {active ? (
                <motion.span
                  layoutId="practice-mode-pill"
                  transition={springSnappy}
                  className={['absolute inset-0 rounded-2xl shadow-sm', item.activeBg].join(' ')}
                />
              ) : null}
              <Icon className="relative z-10 h-4 w-4" />
              <span className="relative z-10">{item.label}</span>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {mode === 'flashcards' && activeCard ? (
          <motion.div
            key="flashcards-pane"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 14 }}
            transition={springSnappy}
            className="flex flex-col gap-4"
          >
            {/* CEFR Level Filter + Live API Fetch Bar */}
            <div className="flex flex-col gap-2.5">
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

              <button
                type="button"
                disabled={vocabApiLoading}
                onClick={() => void handleLoadFromApi()}
                className={[
                  'btn-tactile flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 font-display text-xs font-black disabled:opacity-65',
                  isNight
                    ? 'border-cyan-600 bg-cyan-500/20 text-cyan-200'
                    : 'border-sky-400 border-b-sky-600 bg-sky-500 text-white',
                ].join(' ')}
              >
                {vocabApiLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CloudDownload className="h-4 w-4" />
                )}
                <span>
                  {vocabApiLoading
                    ? 'Mengambil Kosakata ' + selectedCefr + ' dari Dictionary API...'
                    : 'Muat +4 Kosakata Baru (' + selectedCefr + ') dari API Gratis'}
                </span>
              </button>

              {vocabApiError ? (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-2 rounded-2xl border-2 border-rose-400 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-600"
                >
                  <span>{vocabApiError}</span>
                  <button
                    type="button"
                    onClick={() => void handleLoadFromApi()}
                    className="shrink-0 rounded-xl bg-rose-500 px-2.5 py-1 text-[11px] font-black text-white"
                  >
                    Coba Lagi
                  </button>
                </div>
              ) : null}
            </div>

            {/* Stacked Deck + 3D Swipe Card */}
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
                  className="preserve-3d relative min-h-80 w-full cursor-pointer"
                >
                  {/* Front */}
                  <div
                    className={[
                      'backface-hidden clay-card absolute inset-0 flex flex-col justify-between p-6',
                      isNight
                        ? 'border-orange-500/50 bg-linear-to-br from-[#231942] via-[#1B1936] to-[#2B1B3D] text-white'
                        : 'border-orange-300 bg-linear-to-br from-amber-50 via-white to-orange-100 text-[#2B2533]',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-orange-500 px-3 py-1 text-[11px] font-black text-white">
                        {activeCard.cefr} • {activeCard.category}
                        {activeCard.source === 'api' ? ' • API' : ''}
                      </span>
                      <span className="text-xs font-black opacity-75 tabular-nums">
                        {safeCardIdx + 1} / {deck.length}
                      </span>
                    </div>

                    <div className="my-auto py-4 text-center">
                      <h2 className="font-display text-4xl font-black">{activeCard.word}</h2>
                      <p className="mt-1.5 text-sm font-bold text-orange-500">
                        {activeCard.ipa} • {activeCard.partOfSpeech}
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakCard(activeCard.word, activeCard.audioUrl);
                        }}
                        className="btn-tactile mx-auto mt-4 inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-orange-400 bg-orange-500/15 px-4 text-xs font-black text-orange-500"
                      >
                        <Volume2 className="h-4 w-4" />
                        <span>{activeCard.audioUrl ? 'Audio Native MP3' : 'Dengar Pelafalan'}</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-center gap-1.5 text-xs font-bold opacity-75">
                      <Eye className="h-4 w-4 text-orange-500" />
                      <span>Tap untuk balik • Geser kanan jika sudah paham</span>
                    </div>
                  </div>

                  {/* Back */}
                  <div className="backface-hidden rotate-y-180 clay-card absolute inset-0 flex flex-col justify-between border-violet-400 bg-linear-to-br from-violet-600 via-indigo-600 to-purple-700 p-6 text-white">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-black">
                        ARTI & KONTEKS ({activeCard.cefr})
                      </span>
                      <span className="text-xs font-bold text-violet-200 tabular-nums">
                        Next: {activeCard.interval}d
                      </span>
                    </div>

                    <div className="my-auto py-2">
                      <h3 className="font-display text-2xl font-black">{activeCard.meaningId}</h3>
                      <div className="mt-3 rounded-2xl bg-white/15 p-3.5 backdrop-blur-xs">
                        <p className="text-sm leading-relaxed font-medium text-white">
                          &ldquo;{activeCard.example}&rdquo;
                        </p>
                      </div>
                      <p className="mt-3 text-xs font-medium text-amber-200">{activeCard.tip}</p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakCard(activeCard.example, undefined, 0.9);
                      }}
                      className="btn-tactile flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-violet-300 border-b-violet-900 bg-white/20 text-xs font-black text-white"
                    >
                      <Volume2 className="h-4 w-4" />
                      <span>Putar Kalimat Contoh</span>
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            </div>

            {/* SM-2 Rating */}
            <div
              className={[
                'clay-card p-4',
                isNight ? 'border-indigo-700/60 bg-[#1B1936] text-white' : 'border-amber-200 bg-white text-[#2B2533]',
              ].join(' ')}
            >
              <p className="text-center text-xs font-extrabold opacity-75">
                Pilih <strong>Good / Easy</strong> saat benar-benar hafal untuk progres buka gembok {selectedCefr}:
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
            key="speaking-pane"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={springSnappy}
            className="flex flex-col gap-4"
          >
            <div
              className={[
                'clay-card p-5',
                isNight
                  ? 'border-violet-500/50 bg-[#1B1936] text-white'
                  : 'border-violet-300 bg-linear-to-br from-violet-50 via-white to-fuchsia-50 text-[#2B2533]',
              ].join(' ')}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-violet-600 px-3 py-1 text-[11px] font-black text-white">
                  {activePrompt.cefr} • {activePrompt.context}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void triggerLightHaptic();
                    setPromptIdx((i) => (i + 1) % SPEAKING_PROMPTS.length);
                    setSpokenText('');
                    setMicStatus(null);
                  }}
                  className="btn-tactile flex h-11 items-center gap-1.5 rounded-2xl border-2 border-violet-400 bg-violet-500/15 px-3 text-xs font-black text-violet-500"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Ganti</span>
                </button>
              </div>
              <p className="font-display mt-4 text-xl leading-snug font-black">
                &ldquo;{activePrompt.sentence}&rdquo;
              </p>
              <p className="mt-2 text-xs font-medium opacity-75">{activePrompt.translationId}</p>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => speakCard(activePrompt.sentence, undefined, 0.92)}
                  className="btn-tactile flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-violet-500 bg-violet-600 font-display text-xs font-black text-white"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Dengar Normal</span>
                </button>
                <button
                  type="button"
                  onClick={() => speakCard(activePrompt.sentence, undefined, 0.72)}
                  className="btn-tactile flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-amber-500 bg-amber-400 font-display text-xs font-black text-[#2B2533]"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Versi Pelan</span>
                </button>
              </div>
            </div>

            <div
              className={[
                'clay-card p-6 text-center',
                isNight ? 'border-indigo-700/60 bg-[#1B1936] text-white' : 'border-amber-200 bg-white text-[#2B2533]',
              ].join(' ')}
            >
              <motion.button
                type="button"
                animate={listening ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                transition={listening ? { repeat: Infinity, duration: 1.0 } : springSnappy}
                onClick={toggleMic}
                className={[
                  'btn-tactile mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 text-white shadow-lg',
                  listening ? 'border-rose-700 bg-rose-500' : 'border-violet-800 bg-violet-600',
                ].join(' ')}
                aria-label={listening ? 'Stop mikrofon' : 'Mulai cek pelafalan'}
              >
                {listening ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
              </motion.button>
              <p className="font-display mt-3 text-sm font-black">
                {listening ? 'Mendengarkan... Ucapkan sekarang!' : 'Tap Mic & Ucapkan Kalimat di Atas'}
              </p>
              {micStatus ? (
                <p className="mt-2 rounded-2xl bg-amber-500/15 p-3 text-xs font-medium text-amber-500">
                  {micStatus}
                </p>
              ) : null}
              {speakingEval ? (
                <div className="mt-4 rounded-2xl border-2 border-violet-400/40 bg-violet-500/10 p-4 text-left">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-black">Skor Kemiripan</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1 text-xs font-black text-white tabular-nums">
                      {speakingEval.pct >= 65 ? <Sparkles className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      <span>{speakingEval.pct}%</span>
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {speakingEval.cleanTarget.map((word, idx) => (
                      <span
                        key={idx}
                        className={[
                          'rounded-lg px-2 py-0.5 text-xs font-extrabold',
                          speakingEval.cleanActual.has(word)
                            ? 'bg-emerald-500 text-white'
                            : 'bg-rose-500 text-white',
                        ].join(' ')}
                      >
                        {word}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
