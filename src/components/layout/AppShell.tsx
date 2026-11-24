
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Home, Layers, Map, User } from 'lucide-react';
import { type ArenTab, useArenStore } from '../../store/useArenStore';
import { triggerLightHaptic } from '../../services/nativeSystem';
import { FeedbackOverlay } from '../ui/FeedbackOverlay';
import { springBouncy } from '../../styles/motionTokens';

interface AppShellProps {
  children: ReactNode;
}

const NAV_ITEMS: {
  id: ArenTab;
  label: string;
  icon: typeof Home;
  activePill: string;
}[] = [
  { id: 'home', label: 'Home', icon: Home, activePill: 'bg-violet-600' },
  { id: 'map', label: 'Map', icon: Map, activePill: 'bg-sky-500' },
  { id: 'vocab', label: 'Vocab', icon: Layers, activePill: 'bg-orange-500' },
  { id: 'learn', label: 'Learn', icon: BookOpen, activePill: 'bg-emerald-500' },
  { id: 'profile', label: 'Profile', icon: User, activePill: 'bg-pink-500' },
];

export function AppShell({ children }: AppShellProps) {
  const { activeTab, themeMode, missions, claimedMissions, setActiveTab } =
    useArenStore();
  const isNight = themeMode === 'night';

  const hasClaimableQuest =
    (missions.grammarSolved >= 3 && !claimedMissions.includes('m-grammar')) ||
    (missions.flashcardsReviewed >= 5 && !claimedMissions.includes('m-vocab')) ||
    (missions.listeningCompleted >= 1 && !claimedMissions.includes('m-listen'));

  return (
    <div
      className={[
        'mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-x-clip transition-colors duration-300',
        isNight ? 'aren-theme-night bg-aren-night' : 'bg-aren-day',
      ].join(' ')}
    >
      <FeedbackOverlay />
      <main className="flex-1">{children}</main>

      {/* Floating Tactile 5-Tab Clay Dock */}
      <div className="pointer-events-none fixed right-0 bottom-0 left-0 z-40 mx-auto max-w-md px-2.5 pb-safe">
        <motion.nav
          initial={{ y: 36, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={springBouncy}
          aria-label="Primary navigation"
          className={[
            'pointer-events-auto rounded-3xl border-2 p-1.5 backdrop-blur-xl transition-colors',
            isNight
              ? 'border-violet-500/45 bg-[#1B1936]/94 shadow-[0_14px_30px_-6px_rgba(0,0,0,0.68)]'
              : 'border-amber-200/90 bg-white/95 shadow-[0_12px_28px_-6px_rgba(43,37,51,0.22),0_5px_0_rgba(245,158,11,0.16)]',
          ].join(' ')}
        >
          <div className="grid grid-cols-5 gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const showBadge =
                item.id === 'home' && hasClaimableQuest && !isActive;

              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.88 }}
                  onClick={() => {
                    void triggerLightHaptic();
                    setActiveTab(item.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'relative flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 font-display text-[10px] font-black transition-colors',
                    isActive
                      ? 'text-white'
                      : isNight
                        ? 'text-indigo-200 hover:text-white'
                        : 'text-[#655E70] hover:text-[#2B2533]',
                  ].join(' ')}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="aren-clay-dock-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                      className={[
                        'absolute inset-0 rounded-2xl shadow-sm',
                        item.activePill,
                      ].join(' ')}
                    />
                  ) : null}

                  <motion.span
                    animate={{
                      y: isActive ? -1.5 : 0,
                      scale: isActive ? 1.12 : 1,
                    }}
                    transition={springBouncy}
                    className="relative z-10 flex items-center justify-center"
                  >
                    <Icon className="h-5 w-5" />
                    {showBadge ? (
                      <motion.span
                        animate={{ scale: [1, 1.35, 1] }}
                        transition={{ repeat: Infinity, duration: 1.4 }}
                        className="absolute -top-1 -right-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-400"
                      />
                    ) : null}
                  </motion.span>
                  <span className="relative z-10 leading-none">{item.label}</span>
                </motion.button>
              );
            })}
          </div>
        </motion.nav>
      </div>
    </div>
  );
}
