
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Crown,
  Headphones,
  Layers,
  Lock,
  Mic,
  Star,
  Tent,
  Trees,
  Unlock,
} from 'lucide-react';
import { JOURNEY_NODES, type LandmarkType } from '../../data/journeyNodes';
import {
  evaluateNodeMastery,
  getUnlockedNodeIds,
  useArenStore,
} from '../../store/useArenStore';
import { triggerLightHaptic } from '../../services/nativeSystem';
import { JourneyMap3D } from './JourneyMap3D';
import { AvatarCustomizerModal } from './AvatarCustomizerModal';
import { springBouncy } from '../../styles/motionTokens';

const LANDMARK_ICONS: Record<LandmarkType, typeof Trees> = {
  meadow: Trees,
  camp: Tent,
  harbor: Headphones,
  peak: Mic,
  citadel: Crown,
};

export function MapView() {
  const store = useArenStore();
  const {
    selectedNodeId,
    themeMode,
    soundEnabled,
    avatarConfig,
    completedIds,
    selectNode,
    goToVocabLevel,
    goToLearnTab,
  } = store;

  const [customizerOpen, setCustomizerOpen] = useState(false);
  const pillStripRef = useRef<HTMLDivElement | null>(null);
  const pillBtnRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  useEffect(() => {
    const strip = pillStripRef.current;
    const btn = pillBtnRefs.current[selectedNodeId];
    if (!strip || !btn) return;
    const targetLeft =
      btn.offsetLeft - strip.clientWidth / 2 + btn.clientWidth / 2;
    strip.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
  }, [selectedNodeId]);

  const isNight = themeMode === 'night';
  const unlockedIds = getUnlockedNodeIds(store);
  const activeNode =
    JOURNEY_NODES.find((node) => node.id === selectedNodeId) || JOURNEY_NODES[0];
  const mastery = evaluateNodeMastery(activeNode, store);
  const isLocked = !mastery.unlocked;
  const isCompleted = completedIds.includes(activeNode.id) || mastery.mastered;
  const prevNode = JOURNEY_NODES.find((n) => n.id === activeNode.id - 1);
  const StageEmblem = LANDMARK_ICONS[activeNode.landmark];
  const vocabMet = mastery.vocabDone >= mastery.vocabNeeded;
  const drillMet = mastery.bestScore >= mastery.minDrillScore;

  const handlePrimaryAction = () => {
    void triggerLightHaptic();
    if (isLocked && prevNode) {
      selectNode(prevNode.id);
      return;
    }
    if (!vocabMet) {
      goToVocabLevel(activeNode.cefr);
    } else if (!drillMet) {
      goToLearnTab('grammar', activeNode.requirements.moduleId);
    } else if (!mastery.listeningDone) {
      goToLearnTab('listening');
    } else if (!mastery.speakingDone) {
      goToLearnTab('speaking');
    } else {
      goToVocabLevel(activeNode.cefr);
    }
  };

  return (
    <div className="flex flex-col gap-4 px-4 pt-safe pb-32">
      {/* Map Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-sky-400 border-b-4 border-b-sky-700 bg-sky-500 text-white shadow-sm">
          </div>
          <div>
            <p className="text-[11px] font-extrabold tracking-wider text-sky-500 uppercase">
              3D Adventure
            </p>
            <h1 className="font-display text-xl leading-tight font-black">
              World Map
            </h1>
          </div>
        </div>

        <span
          className={[
            'rounded-2xl border-2 px-3 py-1.5 text-xs font-black tabular-nums',
            isNight
              ? 'border-sky-500/40 bg-sky-500/20 text-sky-300'
              : 'border-sky-300 bg-sky-100 text-sky-800',
          ].join(' ')}
        >
          {unlockedIds.length}/5 Terbuka
        </span>
      </header>

      {/* Hero 3D Diorama Map */}
      <JourneyMap3D
        selectedNodeId={selectedNodeId}
        completedIds={completedIds}
        unlockedIds={unlockedIds}
        avatarConfig={avatarConfig}
        themeMode={themeMode}
        soundEnabled={soundEnabled}
        onSelectNode={selectNode}
        onOpenCustomizer={() => setCustomizerOpen(true)}
      />

      {/* Island Selector Pills */}
      <div className="relative -mx-1">
        <div
          ref={pillStripRef}
          className="no-scrollbar flex gap-2 overflow-x-auto px-1 py-1 pr-8"
        >
          {JOURNEY_NODES.map((node) => {
            const isActive = node.id === selectedNodeId;
            const nodeUnlocked = unlockedIds.includes(node.id);
            const nodeDone = completedIds.includes(node.id);
            return (
              <motion.button
                key={node.id}
                ref={(el) => {
                  pillBtnRefs.current[node.id] = el;
                }}
                type="button"
                whileTap={{ scale: 0.92 }}
                aria-pressed={isActive}
                onClick={() => {
                  void triggerLightHaptic();
                  selectNode(node.id);
                }}
                className={[
                  'btn-tactile flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl border-2 px-3.5 text-xs font-extrabold',
                  isActive
                    ? nodeUnlocked
                      ? node.biome.pillActiveBg + ' ' + node.biome.pillActiveBorder
                      : 'border-slate-600 bg-slate-600 text-white'
                    : !nodeUnlocked
                      ? isNight
                        ? 'border-slate-700 bg-slate-900/70 text-slate-400'
                        : 'border-slate-200 border-b-slate-300 bg-slate-100 text-slate-500'
                      : isNight
                        ? 'border-indigo-800 bg-[#1B1936] text-slate-100'
                        : 'border-amber-200 border-b-amber-300 bg-white text-[#2B2533]',
                ].join(' ')}
              >
                {nodeDone ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                ) : !nodeUnlocked ? (
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                ) : null}
                <span>
                  {node.cefr} • {node.title}
                </span>
              </motion.button>
            );
          })}
        </div>
        <div
          aria-hidden="true"
          className={[
            'pointer-events-none absolute top-0 right-0 bottom-0 w-9',
            isNight
              ? 'bg-linear-to-l from-[#0F0F23] to-transparent'
              : 'bg-linear-to-l from-[#FFF8F0] to-transparent',
          ].join(' ')}
        />
      </div>

      {/* Island Mastery Gate Card */}
      <AnimatePresence mode="wait">
        <motion.section
          key={activeNode.id + '-' + String(isLocked)}
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.97 }}
          transition={springBouncy}
          className={[
            'clay-card p-5',
            isLocked
              ? isNight
                ? 'border-slate-700 bg-slate-900/90 text-slate-200'
                : 'border-slate-300 bg-linear-to-br from-slate-100 via-white to-slate-50 text-slate-800'
              : isNight
                ? 'border-violet-500/45 bg-linear-to-br from-[#1E1B4B] via-[#1B1936] to-[#17153B] text-white'
                : activeNode.biome.cardBg + ' ' + activeNode.biome.cardBorder,
          ].join(' ')}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={[
                    'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black',
                    isLocked
                      ? 'bg-slate-500/20 text-slate-500'
                      : isNight
                        ? 'bg-violet-500/30 text-amber-300'
                        : activeNode.biome.badgeBg + ' ' + activeNode.biome.badgeText,
                  ].join(' ')}
                >
                  {isLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                  <span>
                    Level {activeNode.cefr} • +{activeNode.xpReward} XP
                  </span>
                </span>

                <span className="inline-flex items-center gap-0.5">
                  {[1, 2, 3].map((starIdx) => (
                    <Star
                      key={starIdx}
                      className={[
                        'h-4 w-4',
                        isCompleted
                          ? 'fill-amber-400 text-amber-500'
                          : !isLocked && mastery.overallRatio >= starIdx * 0.33
                            ? 'fill-amber-300 text-amber-400'
                            : 'text-slate-300',
                      ].join(' ')}
                    />
                  ))}
                </span>
              </div>

              <h2 className="font-display mt-2 text-2xl font-black">
                {activeNode.title}
              </h2>
              <p className="mt-1 text-sm leading-relaxed font-medium opacity-80">
                {activeNode.subtitle}
              </p>
            </div>

            <div
              className={[
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm',
                isCompleted
                  ? 'bg-emerald-500 text-white'
                  : isLocked
                    ? 'bg-amber-400 text-[#2B2533]'
                    : activeNode.biome.emblemBg,
              ].join(' ')}
            >
              {isCompleted ? (
                <CheckCircle2 className="h-6 w-6" />
              ) : isLocked ? (
                <Lock className="h-6 w-6" />
              ) : (
                <StageEmblem className="h-6 w-6" />
              )}
            </div>
          </div>

          {isLocked ? (
            <div
              className={[
                'mt-4 rounded-2xl border-2 border-dashed p-3.5',
                isNight
                  ? 'border-amber-400/40 bg-amber-500/10'
                  : 'border-amber-400 bg-amber-50',
              ].join(' ')}
            >
              <p className="font-display text-xs font-black text-amber-600 uppercase">
                Pulau Terkunci
              </p>
              <p className="mt-1 text-xs leading-relaxed font-semibold opacity-90">
                Selesaikan syarat penguasaan di{' '}
                <strong>
                  {prevNode?.cefr} • {prevNode?.title}
                </strong>{' '}
                terlebih dulu untuk membuka gembok pulau ini.
              </p>
            </div>
          ) : (
            <div
              className={[
                'mt-4 flex flex-col gap-2 rounded-2xl border-2 p-3',
                isNight
                  ? 'border-white/10 bg-slate-950/40'
                  : 'border-black/6 bg-white/75',
              ].join(' ')}
            >
              <p className="font-display text-[11px] font-black tracking-wide uppercase opacity-75">
                {isCompleted
                  ? 'Mastery Level ' + activeNode.cefr + ' Tuntas!'
                  : 'Syarat Buka Pulau Berikutnya:'}
              </p>

              <button
                type="button"
                onClick={() => goToVocabLevel(activeNode.cefr)}
                className="flex min-h-11 items-center justify-between gap-2 rounded-xl bg-black/4 px-3 py-2 text-left transition-colors hover:bg-black/8"
              >
                <div className="flex items-center gap-2">
                  <Layers
                    className={
                      vocabMet ? 'h-4 w-4 text-emerald-500' : 'h-4 w-4 text-orange-500'
                    }
                  />
                  <span className="text-xs font-extrabold">
                    Kuasai Kosakata {activeNode.cefr}
                  </span>
                </div>
                <span
                  className={[
                    'rounded-full px-2.5 py-0.5 text-[11px] font-black tabular-nums',
                    vocabMet
                      ? 'bg-emerald-500 text-white'
                      : 'bg-orange-500/15 text-orange-600',
                  ].join(' ')}
                >
                  {mastery.vocabDone}/{mastery.vocabNeeded}
                </span>
              </button>

              <button
                type="button"
                onClick={() => goToLearnTab('grammar', activeNode.requirements.moduleId)}
                className="flex min-h-11 items-center justify-between gap-2 rounded-xl bg-black/4 px-3 py-2 text-left transition-colors hover:bg-black/8"
              >
                <div className="flex items-center gap-2">
                  <BookOpen
                    className={
                      drillMet ? 'h-4 w-4 text-emerald-500' : 'h-4 w-4 text-violet-500'
                    }
                  />
                  <span className="text-xs font-extrabold">
                    Lulus Uji Pemahaman {activeNode.cefr} (Min {mastery.minDrillScore}%)
                  </span>
                </div>
                <span
                  className={[
                    'rounded-full px-2.5 py-0.5 text-[11px] font-black tabular-nums',
                    drillMet
                      ? 'bg-emerald-500 text-white'
                      : 'bg-violet-500/15 text-violet-600',
                  ].join(' ')}
                >
                  {mastery.bestScore}%
                </span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handlePrimaryAction}
            className={[
              'btn-tactile mt-4 flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl border-2 font-display text-sm font-black tracking-wide',
              isLocked
                ? 'border-amber-600 bg-amber-400 text-[#2B2533]'
                : activeNode.biome.btnBg + ' ' + activeNode.biome.btnBorder,
            ].join(' ')}
          >
            <span>
              {isLocked
                ? 'Kembali ke ' + (prevNode?.cefr || 'A1') + ' untuk Membuka'
                : !vocabMet
                  ? 'Buka Tab Vocab ' + activeNode.cefr
                  : !drillMet
                    ? 'Kerjakan Uji Pemahaman ' + activeNode.cefr
                    : 'Latihan Ulang Stage ' + activeNode.cefr}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </motion.section>
      </AnimatePresence>

      <AvatarCustomizerModal
        open={customizerOpen}
        onClose={() => setCustomizerOpen(false)}
      />
    </div>
  );
}
