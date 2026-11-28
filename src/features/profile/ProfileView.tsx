import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Flame,
  Loader2,
  Palette,
  Server,
  Sparkles,
  Target,
  Trash2,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { useArenStore } from '../../store/useArenStore';
import {
  COMPANION_THEMES,
  HEADGEAR_THEMES,
  OUTFIT_THEMES,
} from '../../data/avatarThemes';
import { ArenAvatarPreview } from '../../components/ui/ArenAvatarPreview';
import { triggerLightHaptic } from '../../services/nativeSystem';
import { speakAudio } from '../../services/audioService';
import {
  checkServerHealth,
  getServerUrl,
  setServerUrl,
  type ServerHealth,
} from '../../services/serverConfig';
import { AvatarCustomizerModal } from '../journey3d/AvatarCustomizerModal';
import {
  springBouncy,
  springSnappy,
  staggerContainer,
  staggerItem,
} from '../../styles/motionTokens';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'];

export function ProfileView() {
  const {
    xp,
    streak,
    themeMode,
    avatarConfig,
    completedIds,
    vocabDeck,
    masteredWordIds,
    weeklyXp,
    dailyGoalMins,
    setDailyGoal,
    resetProgress,
  } = useArenStore();

  const [selectedDay, setSelectedDay] = useState(6);
  const [confirmReset, setConfirmReset] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);

  // Pengaturan Server AI & ElevenLabs
  const [serverInput, setServerInput] = useState(() => getServerUrl());
  const [checkingServer, setCheckingServer] = useState(false);
  const [serverHealth, setServerHealth] = useState<ServerHealth | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const isNight = themeMode === 'night';
  const activeOutfit =
    OUTFIT_THEMES[avatarConfig.outfit] || OUTFIT_THEMES.violet;
  const activeHeadgear =
    HEADGEAR_THEMES[avatarConfig.headgear] || HEADGEAR_THEMES.cap;
  const activeCompanion =
    COMPANION_THEMES[avatarConfig.companion] || COMPANION_THEMES.firefly;

  const maxWeekly = Math.max(100, ...weeklyXp);
  const rankTitle =
    xp >= 600
      ? 'B2 Fluency Knight'
      : xp >= 380
        ? 'B1 Harbor Navigator'
        : 'A2 Trail Explorer';

  const handleTestServer = async () => {
    void triggerLightHaptic();
    const saved = setServerUrl(serverInput);
    setServerInput(saved);
    setCheckingServer(true);
    setServerError(null);
    try {
      const health = await checkServerHealth(saved);
      setServerHealth(health);
    } catch {
      setServerHealth(null);
      setServerError(
        'Server belum merespons di ' +
          saved +
          '. Pastikan node server/index.js sudah jalan.'
      );
    } finally {
      setCheckingServer(false);
    }
  };

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-4 px-4 pt-safe pb-32"
    >
      {/* Dynamic Outfit-Synced Hero Banner */}
      <motion.section
        variants={staggerItem}
        className={[
          'clay-card p-5 text-white transition-all duration-300',
          activeOutfit.bannerBorder,
          activeOutfit.bannerBg,
        ].join(' ')}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <motion.button
              type="button"
              whileHover={{ scale: 1.06, rotate: -3 }}
              whileTap={{ scale: 0.94 }}
              transition={springBouncy}
              aria-label="Ubah gaya karakter Aren"
              onClick={() => {
                void triggerLightHaptic();
                setWardrobeOpen(true);
              }}
              className="flex h-18 w-18 shrink-0 items-center justify-center rounded-3xl border-2 border-white/45 bg-white/20 p-1 shadow-inner backdrop-blur-xs"
            >
              <ArenAvatarPreview config={avatarConfig} size="sm" />
            </motion.button>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-black">
                <Award className="h-3.5 w-3.5" />
                <span>{rankTitle}</span>
              </span>
              <h1 className="font-display mt-1 text-2xl font-black">Aren Explorer</h1>
              <p className={['text-xs font-medium', activeOutfit.bannerSubtext].join(' ')}>
                {completedIds.length}/5 Pulau • {masteredWordIds.length} Kata Dikuasai
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            aria-label="Buka Wardrobe Aren"
            onClick={() => {
              void triggerLightHaptic();
              setWardrobeOpen(true);
            }}
            className="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-white/50 bg-white/20 text-white"
          >
            <Palette className="h-5 w-5" />
          </motion.button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 tabular-nums">
          <div className="rounded-2xl bg-white/20 p-2.5 text-center backdrop-blur-xs">
            <Flame className="mx-auto h-4 w-4 text-amber-200" />
            <p className="font-display mt-1 text-lg font-black">{streak}d</p>
            <p className={['text-[10px] font-bold', activeOutfit.bannerSubtext].join(' ')}>
              Streak
            </p>
          </div>
          <div className="rounded-2xl bg-white/20 p-2.5 text-center backdrop-blur-xs">
            <Sparkles className="mx-auto h-4 w-4 text-amber-200" />
            <p className="font-display mt-1 text-lg font-black">{xp}</p>
            <p className={['text-[10px] font-bold', activeOutfit.bannerSubtext].join(' ')}>
              Total XP
            </p>
          </div>
          <div className="rounded-2xl bg-white/20 p-2.5 text-center backdrop-blur-xs">
            <Target className="mx-auto h-4 w-4 text-amber-200" />
            <p className="font-display mt-1 text-lg font-black">{dailyGoalMins}m</p>
            <p className={['text-[10px] font-bold', activeOutfit.bannerSubtext].join(' ')}>
              Goal/Hari
            </p>
          </div>
        </div>

        <p className={['mt-3 text-center text-[11px] font-bold', activeOutfit.bannerSubtext].join(' ')}>
          Equipped: {activeOutfit.jacketName} • {activeHeadgear.label} • {activeCompanion.label}
        </p>
      </motion.section>

      {/* Koneksi Server AI Coach & ElevenLabs */}
      <motion.section
        variants={staggerItem}
        className={[
          'clay-card p-5',
          isNight
            ? 'border-cyan-500/45 bg-[#1B1936] text-white'
            : 'border-sky-200 bg-white text-[#2B2533]',
        ].join(' ')}
      >
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500 text-white">
            <Server className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-base font-black">Server AI & Suara</h2>
            <p className="text-[11px] opacity-75">
              Alamat backend untuk ElevenLabs & AI Correction
            </p>
          </div>
        </div>

        <label className="mt-3 block text-[11px] font-extrabold opacity-80" htmlFor="server-url-input">
          URL Server Backend
        </label>
        <input
          id="server-url-input"
          type="url"
          value={serverInput}
          onChange={(e) => setServerInput(e.target.value)}
          placeholder="http://127.0.0.1:3001 atau https://server-kamu.onrender.com"
          className={[
            'mt-1 min-h-11 w-full rounded-2xl border-2 px-3.5 text-xs font-bold outline-none focus:border-sky-500',
            isNight
              ? 'border-indigo-700 bg-slate-900/70 text-white'
              : 'border-slate-200 bg-slate-50 text-[#2B2533]',
          ].join(' ')}
        />

        <button
          type="button"
          disabled={checkingServer}
          onClick={() => void handleTestServer()}
          className="btn-tactile mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 border-sky-700 bg-sky-500 font-display text-xs font-black text-white disabled:opacity-65"
        >
          {checkingServer ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Server className="h-4 w-4" />
          )}
          <span>{checkingServer ? 'Mengecek Koneksi...' : 'Simpan & Tes Server'}</span>
        </button>

        {serverHealth ? (
          <div className="mt-3 flex items-start gap-2 rounded-2xl border border-emerald-400 bg-emerald-500/15 p-3 text-xs font-bold text-emerald-600">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p>Server Terhubung!</p>
              <p className="mt-0.5 text-[11px] font-semibold opacity-90">
                Suara: {serverHealth.elevenLabs ? 'ElevenLabs Aktif' : 'MP3 Fallback'} • AI Coach:{' '}
                {serverHealth.aiCoach ? 'LLM Aktif' : 'Mode Lokal'}
              </p>
            </div>
          </div>
        ) : null}

        {serverError ? (
          <div className="mt-3 flex items-start gap-2 rounded-2xl border border-rose-400 bg-rose-500/15 p-3 text-xs font-bold text-rose-500">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        ) : null}
      </motion.section>

      {/* Interactive 7-Day XP Chart */}
      <motion.section
        variants={staggerItem}
        className={[
          'clay-card p-5',
          isNight
            ? 'border-indigo-700/60 bg-[#1B1936] text-white'
            : 'border-amber-200 bg-white text-[#2B2533]',
        ].join(' ')}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-extrabold tracking-wider text-pink-500 uppercase">
              Weekly Momentum
            </p>
            <h2 className="font-display text-lg font-black">Aktivitas 7 Hari</h2>
          </div>
          <motion.span
            key={selectedDay}
            initial={{ scale: 0.86, opacity: 0.7 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={springSnappy}
            className="rounded-full bg-pink-500/20 px-3 py-1 text-xs font-black text-pink-500 tabular-nums"
          >
            {DAY_LABELS[selectedDay]}: {weeklyXp[selectedDay]} XP
          </motion.span>
        </div>

        <div className="mt-5 flex h-40 items-end justify-between gap-2">
          {weeklyXp.map((val, idx) => {
            const heightPct = Math.max(18, Math.round((val / maxWeekly) * 100));
            const active = idx === selectedDay;
            return (
              <button
                key={DAY_LABELS[idx]}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  void triggerLightHaptic();
                  setSelectedDay(idx);
                }}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
              >
                <div className="flex h-full w-full flex-col items-center justify-end gap-1">
                  <span
                    className={[
                      'text-[10px] font-black tabular-nums transition-opacity',
                      active ? 'text-pink-500 opacity-100' : 'opacity-0',
                    ].join(' ')}
                  >
                    {val}
                  </span>
                  <motion.div
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      type: 'spring',
                      stiffness: 320,
                      damping: 22,
                      delay: idx * 0.04,
                    }}
                    className={[
                      'w-full origin-bottom rounded-t-xl rounded-b-md transition-colors',
                      active
                        ? activeOutfit.bannerBg + ' shadow-sm'
                        : isNight
                          ? 'bg-indigo-800 hover:bg-indigo-700'
                          : 'bg-violet-200 hover:bg-violet-300',
                    ].join(' ')}
                    style={{ height: String(heightPct) + '%' }}
                  />
                </div>
                <span
                  className={[
                    'text-[11px] font-extrabold',
                    active ? 'text-pink-500' : 'opacity-70',
                  ].join(' ')}
                >
                  {DAY_LABELS[idx]}
                </span>
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Vocab Vault */}
      <motion.section
        variants={staggerItem}
        className={[
          'clay-card p-5',
          isNight
            ? 'border-indigo-700/60 bg-[#1B1936] text-white'
            : 'border-amber-200 bg-white text-[#2B2533]',
        ].join(' ')}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-black">Vocab Vault</h2>
          <span className="text-xs font-black text-violet-500 tabular-nums">
            {vocabDeck.length} kata
          </span>
        </div>

        <div className="mt-3 flex flex-col gap-2">
          {vocabDeck.slice(0, 6).map((card) => (
            <div
              key={card.id}
              className={[
                'flex items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5',
                isNight
                  ? 'border-indigo-800 bg-slate-900/50'
                  : 'border-amber-100 bg-amber-50/50',
              ].join(' ')}
            >
              <div className="min-w-0">
                <p className="font-display text-sm font-black">
                  {card.word}{' '}
                  <span className="text-xs font-bold text-orange-500">{card.ipa}</span>
                </p>
                <p className="truncate text-xs font-medium opacity-75">
                  {card.meaningId}
                </p>
              </div>
              <button
                type="button"
                aria-label={'Pronounce ' + card.word}
                onClick={() => void speakAudio(card.word, { directAudioUrl: card.audioUrl })}
                className="btn-tactile flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-orange-400 bg-orange-500/15 text-orange-500"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Daily Goal & Reset */}
      <motion.section
        variants={staggerItem}
        className={[
          'clay-card p-5',
          isNight
            ? 'border-indigo-700/60 bg-[#1B1936] text-white'
            : 'border-amber-200 bg-white text-[#2B2533]',
        ].join(' ')}
      >
        <h2 className="font-display text-lg font-black">Target Belajar Harian</h2>
        <div className="mt-3 grid grid-cols-4 gap-2 tabular-nums">
          {[5, 10, 15, 20].map((mins) => {
            const active = dailyGoalMins === mins;
            return (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  void triggerLightHaptic();
                  setDailyGoal(mins);
                }}
                className={[
                  'btn-tactile min-h-11 rounded-2xl border-2 font-display text-sm font-black transition-colors',
                  active
                    ? activeOutfit.accentBtn
                    : isNight
                      ? 'border-indigo-800 bg-slate-900/60 text-slate-100'
                      : 'border-slate-200 border-b-slate-300 bg-slate-50 text-[#2B2533]',
                ].join(' ')}
              >
                {mins}m
              </button>
            );
          })}
        </div>

        <div className="mt-5 border-t-2 border-dashed border-amber-400/35 pt-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="btn-tactile flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 border-rose-500/50 bg-rose-500/15 font-display text-xs font-black text-rose-500"
            >
              <Trash2 className="h-4 w-4" />
              <span>Reset Semua Progres</span>
            </button>
          ) : (
            <div className="rounded-2xl border-2 border-rose-400 bg-rose-500/15 p-3.5 text-center">
              <p className="text-xs font-extrabold">
                Yakin mau reset XP, streak, dan kata tersimpan?
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="btn-tactile min-h-11 rounded-xl border-2 border-slate-400 bg-white text-xs font-black text-[#2B2533]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void triggerLightHaptic();
                    resetProgress();
                    setConfirmReset(false);
                  }}
                  className="btn-tactile min-h-11 rounded-xl border-2 border-rose-800 bg-rose-600 text-xs font-black text-white"
                >
                  Ya, Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.section>

      <AvatarCustomizerModal
        open={wardrobeOpen}
        onClose={() => setWardrobeOpen(false)}
      />
    </motion.div>
  );
}
