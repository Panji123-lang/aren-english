import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  Check,
  Flame,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import {
  GRAMMAR_MODULES,
  LISTENING_TRACKS,
  type TranscriptGloss,
} from '../../data/lessonsData';
import { useArenStore } from '../../store/useArenStore';
import { triggerLightHaptic } from '../../services/nativeSystem';
import { playSfx } from '../../services/soundFx';
import { springBouncy, springSnappy } from '../../styles/motionTokens';

export function GrammarView() {
  const {
    themeMode,
    soundEnabled,
    preferredGrammarModuleId,
    completedModules,
    moduleBestScores,
    vocabDeck,
    recordGrammarAnswer,
    completeGrammarModule,
    saveWordToDeck,
    completeListeningSession,
  } = useArenStore();

  const [mode, setMode] = useState<'grammar' | 'listening'>('grammar');
  const [selectedModId, setSelectedModId] = useState(preferredGrammarModuleId);
  const [qIndex, setQIndex] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [builtIndexes, setBuiltIndexes] = useState<number[]>([]);
  const [builderVerdict, setBuilderVerdict] = useState<'correct' | 'wrong' | null>(null);
  const [shakeCount, setShakeCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const [trackId, setTrackId] = useState(LISTENING_TRACKS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState(-1);
  const [rate, setRate] = useState<0.8 | 1>(1);
  const [selectedGloss, setSelectedGloss] = useState<TranscriptGloss | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const playingRef = useRef(false);

  useEffect(() => {
    setSelectedModId(preferredGrammarModuleId);
    setQIndex(0);
    setPickedOption(null);
    setBuiltIndexes([]);
    setBuilderVerdict(null);
    setCombo(0);
    setScore(0);
    setQuizDone(false);
  }, [preferredGrammarModuleId]);

  useEffect(() => {
    return () => {
      playingRef.current = false;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const isNight = themeMode === 'night';
  const activeModule =
    GRAMMAR_MODULES.find((m) => m.id === selectedModId) || GRAMMAR_MODULES[0];
  const activeQuestion = activeModule.questions[qIndex];
  const activeTrack =
    LISTENING_TRACKS.find((t) => t.id === trackId) || LISTENING_TRACKS[0];

  const resetQuestionState = () => {
    setPickedOption(null);
    setBuiltIndexes([]);
    setBuilderVerdict(null);
  };

  const switchModule = (id: string) => {
    void triggerLightHaptic();
    playSfx('tap', soundEnabled);
    setSelectedModId(id);
    setQIndex(0);
    setCombo(0);
    setScore(0);
    setQuizDone(false);
    resetQuestionState();
  };

  const handlePickOption = (idx: number) => {
    if (pickedOption !== null || activeQuestion.kind !== 'choice') return;
    void triggerLightHaptic();
    setPickedOption(idx);
    const isCorrect = idx === activeQuestion.correctIndex;
    const nextCombo = isCorrect ? combo + 1 : 0;
    setCombo(nextCombo);
    if (isCorrect) setScore((s) => s + 1);
    else setShakeCount((c) => c + 1);
    recordGrammarAnswer(isCorrect, nextCombo >= 2 ? nextCombo * 5 : 0);
  };

  const handleToggleWordTile = (wordIdx: number) => {
    if (builderVerdict !== null) return;
    void triggerLightHaptic();
    playSfx('tap', soundEnabled);
    setBuiltIndexes((prev) =>
      prev.includes(wordIdx) ? prev.filter((i) => i !== wordIdx) : [...prev, wordIdx]
    );
  };

  const handleCheckBuilder = () => {
    if (activeQuestion.kind !== 'builder' || builderVerdict !== null) return;
    void triggerLightHaptic();
    const isCorrect =
      builtIndexes.map((i) => activeQuestion.words[i]).join(' ') ===
      activeQuestion.answer.join(' ');
    setBuilderVerdict(isCorrect ? 'correct' : 'wrong');
    const nextCombo = isCorrect ? combo + 1 : 0;
    setCombo(nextCombo);
    if (isCorrect) setScore((s) => s + 1);
    else setShakeCount((c) => c + 1);
    recordGrammarAnswer(isCorrect, nextCombo >= 2 ? nextCombo * 5 : 0);
  };

  const handleNextQuestion = () => {
    void triggerLightHaptic();
    playSfx('tap', soundEnabled);
    if (qIndex + 1 < activeModule.questions.length) {
      setQIndex((i) => i + 1);
      resetQuestionState();
    } else {
      const scorePct = Math.round((score / activeModule.questions.length) * 100);
      setQuizDone(true);
      completeGrammarModule(activeModule.id, activeModule.xpReward, scorePct);
    }
  };

  const stopAudio = () => {
    playingRef.current = false;
    setIsPlaying(false);
    setActiveLineIdx(-1);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  };

  const playLineSequence = (idx: number) => {
    if (!playingRef.current || !('speechSynthesis' in window)) return;
    if (idx >= activeTrack.lines.length) {
      playingRef.current = false;
      setIsPlaying(false);
      setActiveLineIdx(-1);
      completeListeningSession();
      return;
    }
    setActiveLineIdx(idx);
    const utter = new SpeechSynthesisUtterance(activeTrack.lines[idx].text);
    utter.lang = 'en-US';
    utter.rate = rate;
    utter.onend = () => {
      if (playingRef.current) playLineSequence(idx + 1);
    };
    utter.onerror = () => stopAudio();
    window.speechSynthesis.speak(utter);
  };

  const toggleAudio = () => {
    void triggerLightHaptic();
    if (isPlaying) {
      stopAudio();
      return;
    }
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    playingRef.current = true;
    setIsPlaying(true);
    playLineSequence(0);
  };

  const speakWord = (word: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = 'en-US';
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  };

  const handleSaveGloss = (gloss: TranscriptGloss) => {
    void triggerLightHaptic();
    const added = saveWordToDeck({ ...gloss, cefr: activeTrack.cefr });
    setSavedNotice(
      added
        ? '"' + gloss.word + '" masuk ke Flashcards (+10 XP)!'
        : '"' + gloss.word + '" sudah ada di deck Flashcards kamu.'
    );
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  const renderInteractiveLine = (text: string) =>
    text.split(' ').map((token, idx) => {
      const clean = token.toLowerCase().replace(/[^a-z]/g, '');
      const match = activeTrack.glossary.find((g) => g.word.toLowerCase() === clean);
      if (!match) return <span key={idx}>{token} </span>;
      return (
        <span key={idx}>
          <button
            type="button"
            onClick={() => {
              void triggerLightHaptic();
              setSelectedGloss(match);
              speakWord(match.word);
            }}
            className="mx-0.5 inline-block rounded-lg bg-amber-300/90 px-1.5 py-0.5 font-bold text-amber-950 underline decoration-amber-600 decoration-2 underline-offset-2"
          >
            {token}
          </button>{' '}
        </span>
      );
    });

  const isGlossSaved = selectedGloss
    ? vocabDeck.some((c) => c.word.toLowerCase() === selectedGloss.word.toLowerCase())
    : false;
  const isAnswered =
    (activeQuestion.kind === 'choice' && pickedOption !== null) ||
    (activeQuestion.kind === 'builder' && builderVerdict !== null);
  const isCurrentCorrect =
    (activeQuestion.kind === 'choice' && pickedOption === activeQuestion.correctIndex) ||
    (activeQuestion.kind === 'builder' && builderVerdict === 'correct');
  const finalPct = Math.round((score / activeModule.questions.length) * 100);

  return (
    <div className="flex flex-col gap-4 px-4 pt-safe pb-32">
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-extrabold tracking-wider text-emerald-500 uppercase">
            Learn Studio
          </p>
          <h1 className="font-display text-2xl font-black">
            {mode === 'grammar' ? 'Grammar Quest' : 'Listening Harbor'}
          </h1>
        </div>
        {mode === 'grammar' && combo >= 2 ? (
          <span className="flex items-center gap-1 rounded-2xl border-2 border-amber-400 bg-linear-to-r from-orange-500 to-pink-500 px-3 py-1.5 text-xs font-black text-white">
            <Flame className="h-4 w-4 fill-amber-200" />
            <span>{combo}x COMBO</span>
          </span>
        ) : (
          <span
            className={[
              'flex items-center gap-1 rounded-2xl border-2 px-3 py-1.5 text-xs font-black tabular-nums',
              isNight
                ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                : 'border-emerald-300 bg-emerald-100 text-emerald-800',
            ].join(' ')}
          >
            <Zap className="h-4 w-4 fill-emerald-500 text-emerald-500" />
            <span>Best: {moduleBestScores[activeModule.id] || 0}%</span>
          </span>
        )}
      </header>

      <div
        className={[
          'grid grid-cols-2 gap-1.5 rounded-3xl border-2 p-1.5 shadow-sm',
          isNight ? 'border-indigo-700 bg-[#1B1936]' : 'border-amber-200 bg-white',
        ].join(' ')}
      >
        {[
          { id: 'grammar' as const, label: 'Grammar Quest', icon: BookOpen, activeBg: 'bg-emerald-500' },
          { id: 'listening' as const, label: 'Listening Lab', icon: Headphones, activeBg: 'bg-cyan-500' },
        ].map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                void triggerLightHaptic();
                stopAudio();
                setMode(item.id);
              }}
              className={[
                'relative flex min-h-12 items-center justify-center gap-2 rounded-2xl font-display text-sm font-black transition-colors',
                active ? 'text-white' : isNight ? 'text-indigo-200' : 'text-[#655E70]',
              ].join(' ')}
            >
              {active ? (
                <motion.span
                  layoutId="learn-mode-pill"
                  transition={springSnappy}
                  className={['absolute inset-0 rounded-2xl shadow-sm', item.activeBg].join(' ')}
                />
              ) : null}
              <Icon className="relative z-10 h-4 w-4" />
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>

      {mode === 'grammar' ? (
        <div className="flex flex-col gap-4">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {GRAMMAR_MODULES.map((mod) => {
              const active = mod.id === activeModule.id;
              const done = completedModules.includes(mod.id);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => switchModule(mod.id)}
                  className={[
                    'btn-tactile flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl border-2 px-3.5 text-xs font-extrabold',
                    active
                      ? 'border-emerald-700 bg-emerald-500 text-white'
                      : isNight
                        ? 'border-indigo-800 bg-[#1B1936] text-slate-100'
                        : 'border-amber-200 border-b-amber-300 bg-white text-[#2B2533]',
                  ].join(' ')}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : null}
                  <span>
                    {mod.cefr} • {mod.title}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            className={[
              'clay-card p-4',
              isNight
                ? 'border-indigo-600/50 bg-[#1B1936] text-white'
                : activeModule.accentBg + ' ' + activeModule.accentBorder,
            ].join(' ')}
          >
            <div className="flex items-center justify-between gap-2">
              <span className={['rounded-full px-3 py-1 text-[11px] font-black', activeModule.badgeClass].join(' ')}>
                RUMUS CEPAT • {activeModule.cefr}
              </span>
              <span className="text-xs font-black text-amber-500">Min 80% untuk Mastery</span>
            </div>
            <p className="font-display mt-2.5 text-base font-black">{activeModule.formula}</p>
            <p className="mt-1 text-xs leading-relaxed opacity-80">{activeModule.quickTip}</p>
          </div>

          {quizDone ? (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={springBouncy}
              className={[
                'clay-card p-6 text-center',
                isNight
                  ? 'border-emerald-500/50 bg-[#1B1936] text-white'
                  : 'border-emerald-300 bg-linear-to-br from-emerald-50 via-white to-amber-50',
              ].join(' ')}
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-400 text-white shadow-md">
                <Sparkles className="h-8 w-8" />
              </div>
              <h2 className="font-display mt-3 text-2xl font-black">
                {finalPct >= 80 ? 'Uji Pemahaman Lulus!' : 'Belum Mencapai 80%'}
              </h2>
              <p className="mt-1 text-sm opacity-80">
                Skor kamu {score}/{activeModule.questions.length} ({finalPct}%).{' '}
                {finalPct >= 80
                  ? 'Syarat drill level ' + activeModule.cefr + ' sudah terpenuhi!'
                  : 'Ulangi lagi agar benar-benar paham sebelum membuka pulau berikutnya.'}
              </p>
              <button
                type="button"
                onClick={() => switchModule(activeModule.id)}
                className="btn-tactile mt-5 flex min-h-12 w-full items-center justify-center rounded-2xl border-2 border-emerald-700 bg-emerald-500 font-display text-sm font-black text-white"
              >
                {finalPct >= 80 ? 'Latihan Ulang Modul' : 'Coba Lagi untuk 80%+'}
              </button>
            </motion.div>
          ) : (
            <motion.div
              key={activeQuestion.id + '-' + String(shakeCount)}
              initial={{ opacity: 0, x: shakeCount > 0 ? 0 : 18 }}
              animate={
                shakeCount > 0 && isAnswered && !isCurrentCorrect
                  ? { opacity: 1, x: [0, -9, 9, -6, 6, 0] }
                  : { opacity: 1, x: 0 }
              }
              className={[
                'clay-card p-5',
                isNight ? 'border-indigo-700/60 bg-[#1B1936] text-white' : 'border-amber-200 bg-white text-[#2B2533]',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-amber-100 p-0.5">
                  <motion.div
                    animate={{ scaleX: (qIndex + 1) / activeModule.questions.length }}
                    className="h-full w-full origin-left rounded-full bg-emerald-500"
                  />
                </div>
                <span className="text-xs font-black opacity-75 tabular-nums">
                  {qIndex + 1}/{activeModule.questions.length}
                </span>
              </div>

              <h3 className="font-display mt-3 text-lg leading-snug font-black">
                {activeQuestion.prompt}
              </h3>

              {activeQuestion.kind === 'choice' ? (
                <div className="mt-4 grid gap-2.5">
                  {activeQuestion.options.map((opt, idx) => {
                    const answered = pickedOption !== null;
                    const isPicked = pickedOption === idx;
                    const isRight = idx === activeQuestion.correctIndex;
                    let cls = isNight
                      ? 'border-indigo-700 bg-indigo-950/60 text-white'
                      : 'border-slate-200 border-b-slate-300 bg-slate-50 text-[#2B2533]';
                    if (answered && isRight) cls = 'border-emerald-700 bg-emerald-500 text-white';
                    else if (answered && isPicked && !isRight) cls = 'border-rose-700 bg-rose-500 text-white';
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() => handlePickOption(idx)}
                        className={[
                          'btn-tactile flex min-h-12 items-center justify-between rounded-2xl border-2 px-4 text-left font-display text-sm font-extrabold',
                          cls,
                        ].join(' ')}
                      >
                        <span>{opt}</span>
                        {answered && isRight ? <Check className="h-5 w-5" /> : null}
                        {answered && isPicked && !isRight ? <X className="h-5 w-5" /> : null}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-3 flex flex-col gap-3">
                  <p className="text-xs opacity-75">Arti: &ldquo;{activeQuestion.hintId}&rdquo;</p>
                  <div className="flex min-h-16 flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-violet-400/60 bg-violet-500/8 p-3">
                    {builtIndexes.length === 0 ? (
                      <span className="text-xs font-bold opacity-55">Tap kata di bawah...</span>
                    ) : (
                      builtIndexes.map((wordIdx) => (
                        <button
                          key={'p-' + String(wordIdx)}
                          type="button"
                          disabled={builderVerdict !== null}
                          onClick={() => handleToggleWordTile(wordIdx)}
                          className="btn-tactile min-h-10 rounded-xl border-2 border-violet-700 bg-violet-600 px-3 font-display text-xs font-black text-white"
                        >
                          {activeQuestion.words[wordIdx]}
                        </button>
                      ))
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeQuestion.words.map((word, wordIdx) => {
                      const used = builtIndexes.includes(wordIdx);
                      return (
                        <button
                          key={'b-' + String(wordIdx)}
                          type="button"
                          disabled={used || builderVerdict !== null}
                          onClick={() => handleToggleWordTile(wordIdx)}
                          className={[
                            'btn-tactile min-h-11 rounded-xl border-2 px-3 font-display text-xs font-black',
                            used ? 'opacity-25' : isNight ? 'border-indigo-700 bg-indigo-950 text-white' : 'border-amber-200 bg-white text-[#2B2533]',
                          ].join(' ')}
                        >
                          {word}
                        </button>
                      );
                    })}
                  </div>
                  {builderVerdict === null ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        aria-label="Reset susunan kata"
                        onClick={() => setBuiltIndexes([])}
                        className="btn-tactile flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-slate-300 bg-slate-100 text-slate-700"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={builtIndexes.length < activeQuestion.answer.length}
                        onClick={handleCheckBuilder}
                        className="btn-tactile flex min-h-12 flex-1 items-center justify-center rounded-2xl border-2 border-emerald-700 bg-emerald-500 font-display text-sm font-black text-white disabled:opacity-45"
                      >
                        Periksa Kalimat
                      </button>
                    </div>
                  ) : null}
                </div>
              )}

              <AnimatePresence>
                {isAnswered ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={[
                      'mt-4 rounded-2xl border-2 p-3.5',
                      isCurrentCorrect ? 'border-emerald-400 bg-emerald-500/15' : 'border-rose-400 bg-rose-500/15',
                    ].join(' ')}
                  >
                    <p className="font-display text-sm font-black">
                      {isCurrentCorrect
                        ? 'Mantap! Jawaban tepat!'
                        : activeQuestion.kind === 'builder'
                          ? 'Jawaban benar: "' + activeQuestion.answer.join(' ') + '"'
                          : 'Hampir tepat — cek penjelasannya:'}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed opacity-90">{activeQuestion.explanation}</p>
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="btn-tactile mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 border-violet-800 bg-violet-600 font-display text-sm font-black text-white"
                    >
                      <span>
                        {qIndex + 1 < activeModule.questions.length ? 'Soal Berikutnya' : 'Lihat Hasil'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {LISTENING_TRACKS.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => {
                  void triggerLightHaptic();
                  stopAudio();
                  setTrackId(track.id);
                  setSelectedGloss(null);
                }}
                className={[
                  'btn-tactile min-h-11 shrink-0 rounded-2xl border-2 px-3.5 text-xs font-extrabold',
                  track.id === activeTrack.id
                    ? 'border-cyan-700 bg-cyan-500 text-white'
                    : isNight
                      ? 'border-indigo-800 bg-[#1B1936] text-slate-100'
                      : 'border-amber-200 bg-white text-[#2B2533]',
                ].join(' ')}
              >
                {track.cefr} • {track.title}
              </button>
            ))}
          </div>

          <div
            className={[
              'clay-card p-5',
              isNight ? 'border-cyan-500/45 bg-[#1B1936] text-white' : 'border-cyan-300 bg-linear-to-br from-cyan-50 via-white to-sky-50',
            ].join(' ')}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-black">{activeTrack.title}</h2>
                <p className="text-xs opacity-75">{activeTrack.scene}</p>
              </div>
              <button
                type="button"
                onClick={() => setRate((r) => (r === 1 ? 0.8 : 1))}
                className="btn-tactile min-h-11 shrink-0 rounded-2xl border-2 border-cyan-400 bg-white px-3 text-xs font-black text-cyan-800"
              >
                {rate}x
              </button>
            </div>
            <button
              type="button"
              onClick={toggleAudio}
              className="btn-tactile mt-4 flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl border-2 border-cyan-700 bg-cyan-500 font-display text-sm font-black text-white"
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 fill-current" />}
              <span>{isPlaying ? 'Pause Audio' : 'Play Synced Audio (+25 XP)'}</span>
            </button>
          </div>

          <div className={['clay-card p-4', isNight ? 'border-indigo-700/60 bg-[#1B1936] text-white' : 'border-amber-200 bg-white'].join(' ')}>
            <div className="flex flex-col gap-2.5">
              {activeTrack.lines.map((line, idx) => (
                <div
                  key={idx}
                  className={[
                    'rounded-2xl border-2 p-3.5',
                    idx === activeLineIdx
                      ? 'border-cyan-400 bg-cyan-500/15'
                      : isNight
                        ? 'border-indigo-900 bg-slate-900/50'
                        : 'border-slate-100 bg-slate-50/70',
                  ].join(' ')}
                >
                  <p className="font-display text-xs font-black text-cyan-500 uppercase">{line.speaker}</p>
                  <p className="mt-1 text-sm leading-relaxed font-medium">{renderInteractiveLine(line.text)}</p>
                </div>
              ))}
            </div>
          </div>

          {selectedGloss ? (
            <div className={['clay-card p-4', isNight ? 'border-amber-400/50 bg-[#1B1936] text-white' : 'border-amber-300 bg-amber-50'].join(' ')}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-black capitalize">{selectedGloss.word}</h3>
                  <p className="text-sm font-bold">{selectedGloss.meaningId}</p>
                  <p className="mt-1 text-xs italic opacity-75">&ldquo;{selectedGloss.example}&rdquo;</p>
                </div>
                <button
                  type="button"
                  aria-label="Dengar pelafalan"
                  onClick={() => speakWord(selectedGloss.word)}
                  className="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-400 bg-amber-100 text-amber-800"
                >
                  <Volume2 className="h-5 w-5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleSaveGloss(selectedGloss)}
                className={[
                  'btn-tactile mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 font-display text-xs font-black',
                  isGlossSaved ? 'border-emerald-600 bg-emerald-500 text-white' : 'border-amber-600 bg-amber-400 text-[#2B2533]',
                ].join(' ')}
              >
                {isGlossSaved ? <BookmarkCheck className="h-4 w-4" /> : <BookmarkPlus className="h-4 w-4" />}
                <span>{isGlossSaved ? 'Sudah Tersimpan' : 'Simpan ke Flashcards (+10 XP)'}</span>
              </button>
            </div>
          ) : null}

          {savedNotice ? (
            <div role="status" className="rounded-2xl border-2 border-emerald-400 bg-emerald-500/20 px-4 py-2.5 text-center text-xs font-black text-emerald-500">
              {savedNotice}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
