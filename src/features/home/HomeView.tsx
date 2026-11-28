
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Flame,
  Gift,
  Headphones,
  Layers,
  Mic,
  Moon,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { JOURNEY_NODES } from '../../data/journeyNodes';
import { OUTFIT_THEMES } from '../../data/avatarThemes';
import {
  evaluateNodeMastery,
  getUnlockedNodeIds,
  useArenStore,
} from '../../store/useArenStore';
import { ArenAvatarPreview } from '../../components/ui/ArenAvatarPreview';
import { triggerLightHaptic } from '../../services/nativeSystem';
import {
  springBouncy,
  springSnappy,
  staggerContainer,
  staggerItem,
} from '../../styles/motionTokens';

export function HomeView() {
  const store = useArenStore();
  const {
    xp,
    streak,
    themeMode,
    soundEnabled,
    avatarConfig,
    claimedMissions,
    missions,
    vocabDeck,
    toggleTheme,
    toggleSound,
    claimMissionReward,
    setActiveTab,
    goToVocabLevel,
    goToLearnTab,
  } = store;

  const isNight = themeMode === 'night';
  const unlockedIds = getUnlockedNodeIds(store);
  const currentUnlockedId = unlockedIds[unlockedIds.length - 1] || 1;
  const activeNode =
    JOURNEY_NODES.find((n) => n.id === currentUnlockedId) || JOURNEY_NODES[0];
  const mastery = evaluateNodeMastery(activeNode, store);
  const activeOutfit = OUTFIT_THEMES[avatarConfig.outfit] || OUTFIT_THEMES.violet;

  const missionItems = [
    {
      id: 'm-grammar',
      title: 'Solve 3 Grammar Drills',
      current: Math.min(3, missions.grammarSolved),
      target: 3,
      reward: 30,
      icon: BookOpen,
      iconBg: 'bg-emerald-500',
      barBg: 'bg-emerald-500',
      cardTint: isNight
        ? 'bg-emerald-950/40 border-emerald-500/35'
        : 'bg-emerald-50/75 border-emerald-200',
      action: () => goToLearnTab('grammar', activeNode.requirements.moduleId),
    },
    {
      id: 'm-vocab',
      title: 'Review 5 Vocab Flashcards',
      current: Math.min(5, missions.flashcardsReviewed),
      target: 5,
      reward: 25,
      icon: Layers,
      iconBg: 'bg-orange-500',
      barBg: 'bg-orange-500',
      cardTint: isNight
        ? 'bg-orange-950/40 border-orange-500/35'
        : 'bg-orange-50/75 border-orange-200',
      action: () => goToVocabLevel(activeNode.cefr),
    },
    {
      id: 'm-listen',
      title: 'Finish 1 Listening Clip',
      current: Math.min(1, missions.listeningCompleted),
      target: 1,
      reward: 25,
      icon: Headphones,
      iconBg: 'bg-cyan-500',
      barBg: 'bg-cyan-500',
      cardTint: isNight
        ? 'bg-cyan-950/40 border-cyan-500/35'
        : 'bg-cyan-50/75 border-cyan-200',
      action: () => goToLearnTab('listening'),
    },
  ];

  const doneMissions = missionItems.filter((m) => m.current >= m.target).length;
  const vocabMet = mastery.vocabDone >= mastery.vocabNeeded;
  const drillMet = mastery.bestScore >= mastery.minDrillScore;

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="show"
      className="flex flex-col gap-4 px-4 pt-safe pb-32"
    >
      {/* Top HUD */}
      <motion.header
        variants={staggerItem}
        className="flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-violet-400 border-b-4 border-b-violet-700 bg-violet-600 text-white shadow-sm">
            <Compass className="h-6 w-6" />
          </div>
          <div>
            <p
              className={
                isNight
                  ? 'text-[11px] font-extrabold tracking-wider text-cyan-300 uppercase'
                  : 'text-[11px] font-extrabold tracking-wider text-violet-700 uppercase'
              }
            >
              Aren : English
            </p>
            <h1 className="font-display text-xl leading-tight font-black">
              Home Hub
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5 tabular-nums">
          <div
            className={[
              'flex items-center gap-1 rounded-2xl border-2 border-b-4 px-2.5 py-1.5 text-xs font-black',
              isNight
                ? 'border-amber-500/50 bg-amber-500/20 text-amber-300'
                : 'border-amber-300 bg-amber-100 text-amber-800',
            ].join(' ')}
          >
            <Flame className="h-4 w-4 fill-orange-500 text-orange-500" />
            <span>{streak}d</span>
          </div>
          <motion.div
            key={'xp-' + String(xp)}
            initial={{ scale: 1.15 }}
            animate={{ scale: 1 }}
            transition={springBouncy}
            className={[
              'flex items-center gap-1 rounded-2xl border-2 border-b-4 px-2.5 py-1.5 text-xs font-black',
              isNight
                ? 'border-violet-500/50 bg-violet-500/25 text-violet-200'
                : 'border-violet-300 bg-violet-100 text-violet-800',
            ].join(' ')}
          >
            <Sparkles className="h-4 w-4 fill-violet-400 text-violet-500" />
            <span>{xp}</span>
          </motion.div>

          <button
            type="button"
            aria-label={soundEnabled ? 'Matikan suara efek' : 'Aktifkan suara efek'}
            onClick={() => {
              void triggerLightHaptic();
              toggleSound();
            }}
            className={[
              'btn-tactile flex h-11 w-11 items-center justify-center rounded-2xl border-2',
              isNight
                ? 'border-indigo-700 bg-[#1B1936] text-cyan-300'
                : 'border-amber-200 border-b-amber-300 bg-white text-[#2B2533]',
            ].join(' ')}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            aria-label={isNight ? 'Ganti ke Day World' : 'Ganti ke Night Arcade'}
            onClick={() => {
              void triggerLightHaptic();
              toggleTheme();
            }}
            className={[
              'btn-tactile flex h-11 w-11 items-center justify-center rounded-2xl border-2',
              isNight
                ? 'border-amber-500 bg-amber-400 text-[#1B1936]'
                : 'border-indigo-800 bg-indigo-900 text-amber-300',
            ].join(' ')}
          >
            {isNight ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </motion.header>

      {/* Active Stage Mastery Hero Card */}
      <motion.section
        variants={staggerItem}
        className={[
          'clay-card p-5 text-white transition-all',
          activeOutfit.bannerBorder,
          activeOutfit.bannerBg,
        ].join(' ')}
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl border-2 border-white/40 bg-white/20 p-1 backdrop-blur-xs">
            <ArenAvatarPreview config={avatarConfig} size="sm" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-black">
              Stage Aktif • {activeNode.cefr} ({unlockedIds.length}/5 Pulau)
            </span>
            <h2 className="font-display mt-1 truncate text-xl font-black">
              {activeNode.title}
            </h2>
            <p className={['text-xs font-medium', activeOutfit.bannerSubtext].join(' ')}>
              Vocab {mastery.vocabDone}/{mastery.vocabNeeded} • Drill {mastery.bestScore}%
            </p>
          </div>
        </div>

        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-black/20 p-0.5">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: Math.max(0.08, mastery.overallRatio) }}
            transition={springSnappy}
            className="h-full w-full origin-left rounded-full bg-amber-300"
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              void triggerLightHaptic();
              setActiveTab('map');
            }}
            className="btn-tactile flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border-2 border-white/50 bg-white/20 font-display text-xs font-black text-white backdrop-blur-xs"
          >
            <span>Buka Peta 3D</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void triggerLightHaptic();
              if (!vocabMet) goToVocabLevel(activeNode.cefr);
              else if (!drillMet) goToLearnTab('grammar', activeNode.requirements.moduleId);
              else setActiveTab('map');
            }}
            className="btn-tactile flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-500 bg-amber-400 font-display text-xs font-black text-[#2B2533]"
          >
            <span>{!vocabMet ? 'Latih Vocab' : !drillMet ? 'Mulai Kuis' : 'Lihat Pulau'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </motion.section>

      {/* Quick Launch 2x2 Arena */}
      <motion.section variants={staggerItem} className="grid grid-cols-2 gap-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => goToVocabLevel(activeNode.cefr)}
          className={[
            'clay-card flex flex-col items-start p-4 text-left',
            isNight
              ? 'border-orange-500/40 bg-[#1B1936] text-white'
              : 'border-orange-200 bg-linear-to-br from-orange-50 to-white text-[#2B2533]',
          ].join(' ')}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-xs">
            <Layers className="h-5 w-5" />
          </span>
          <h3 className="font-display mt-3 text-base font-black">Vocab Studio</h3>
          <p className="mt-0.5 text-xs font-medium opacity-75">
            {vocabDeck.length} kata + auto kamus
          </p>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => setActiveTab('map')}
          className={[
            'clay-card flex flex-col items-start p-4 text-left',
            isNight
              ? 'border-sky-500/40 bg-[#1B1936] text-white'
              : 'border-sky-200 bg-linear-to-br from-sky-50 to-white text-[#2B2533]',
          ].join(' ')}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500 text-white shadow-xs">
          </span>
          <h3 className="font-display mt-3 text-base font-black">World Map 3D</h3>
          <p className="mt-0.5 text-xs font-medium opacity-75">
            {unlockedIds.length}/5 pulau terbuka
          </p>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => goToLearnTab('grammar', activeNode.requirements.moduleId)}
          className={[
            'clay-card flex flex-col items-start p-4 text-left',
            isNight
              ? 'border-emerald-500/40 bg-[#1B1936] text-white'
              : 'border-emerald-200 bg-linear-to-br from-emerald-50 to-white text-[#2B2533]',
          ].join(' ')}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-xs">
            <BookOpen className="h-5 w-5" />
          </span>
          <h3 className="font-display mt-3 text-base font-black">Grammar</h3>
          <p className="mt-0.5 text-xs font-medium opacity-75">
            Drill & susun kalimat
          </p>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => goToLearnTab('speaking')}
          className={[
            'clay-card flex flex-col items-start p-4 text-left',
            isNight
              ? 'border-violet-500/40 bg-[#1B1936] text-white'
              : 'border-violet-200 bg-linear-to-br from-violet-50 to-white text-[#2B2533]',
          ].join(' ')}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-xs">
            <Mic className="h-5 w-5" />
          </span>
          <h3 className="font-display mt-3 text-base font-black">Speaking</h3>
          <p className="mt-0.5 text-xs font-medium opacity-75">
            Shadowing & cek mic
          </p>
        </motion.button>
      </motion.section>

      {/* Daily Quests */}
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
            <p className="text-[11px] font-extrabold tracking-wider text-orange-500 uppercase">
              Daily Quests
            </p>
            <h3 className="font-display text-lg font-black">
              Today&apos;s Missions
            </h3>
          </div>
          <span
            className={[
              'rounded-full px-3 py-1 text-xs font-black tabular-nums',
              isNight
                ? 'bg-amber-400/20 text-amber-300'
                : 'bg-amber-100 text-amber-800',
            ].join(' ')}
          >
            {doneMissions}/3 Done
          </span>
        </div>

        <div className="mt-3.5 flex flex-col gap-2.5">
          {missionItems.map((m) => {
            const Icon = m.icon;
            const ratio = m.current / m.target;
            const done = m.current >= m.target;
            const claimed = claimedMissions.includes(m.id);

            return (
              <div
                key={m.id}
                className={[
                  'flex w-full items-center gap-3 rounded-2xl border-2 p-3',
                  m.cardTint,
                ].join(' ')}
              >
                <button
                  type="button"
                  aria-label={'Buka ' + m.title}
                  onClick={() => {
                    void triggerLightHaptic();
                    m.action();
                  }}
                  className={[
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white',
                    m.iconBg,
                  ].join(' ')}
                >
                  <Icon className="h-5 w-5" />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-display text-sm font-extrabold">
                      {m.title}
                    </span>
                    {done && !claimed ? (
                      <button
                        type="button"
                        onClick={() => {
                          void triggerLightHaptic();
                          claimMissionReward(m.id, m.reward);
                        }}
                        className="btn-tactile flex min-h-9 shrink-0 items-center gap-1 rounded-xl border-2 border-amber-600 bg-amber-400 px-2.5 font-display text-[11px] font-black text-[#2B2533]"
                      >
                        <Gift className="h-3.5 w-3.5" />
                        <span>Klaim +{m.reward}</span>
                      </button>
                    ) : (
                      <span className="shrink-0 rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-black tabular-nums">
                        {claimed ? 'Claimed' : '+' + String(m.reward) + ' XP'}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-black/8 p-0.5">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: ratio }}
                        className={[
                          'h-full w-full origin-left rounded-full',
                          m.barBg,
                        ].join(' ')}
                      />
                    </div>
                    <span className="text-[11px] font-black opacity-75 tabular-nums">
                      {done ? 'MAX' : String(m.current) + '/' + String(m.target)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </motion.section>
    </motion.div>
  );
}
