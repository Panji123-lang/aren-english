import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useArenStore } from '../../store/useArenStore';

const CONFETTI_DOTS = [
  { x: -75, y: -55, color: 'bg-amber-400' },
  { x: -35, y: -85, color: 'bg-emerald-400' },
  { x: 18, y: -90, color: 'bg-pink-500' },
  { x: 68, y: -60, color: 'bg-cyan-400' },
  { x: 90, y: -15, color: 'bg-violet-500' },
  { x: -85, y: -10, color: 'bg-orange-400' },
];

export function FeedbackOverlay() {
  const { fxQueue, dismissFx } = useArenStore();

  useEffect(() => {
    if (fxQueue.length === 0) return;
    const latest = fxQueue[fxQueue.length - 1];
    const timer = window.setTimeout(() => {
      dismissFx(latest.id);
    }, 1700);
    return () => window.clearTimeout(timer);
  }, [fxQueue, dismissFx]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-20 z-50 mx-auto flex max-w-md flex-col items-center gap-2 px-4"
    >
      <AnimatePresence>
        {fxQueue.map((item) => {
          const pillStyle =
            item.tone === 'celebrate'
              ? 'border-amber-300 bg-linear-to-r from-amber-400 via-orange-500 to-pink-500 text-white'
              : item.tone === 'combo'
                ? 'border-violet-300 bg-linear-to-r from-violet-600 to-fuchsia-500 text-white'
                : 'border-emerald-300 bg-emerald-500 text-white';

          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 24, scale: 0.75 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -28, scale: 0.85 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              className="relative"
            >
              {item.tone === 'celebrate' ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  {CONFETTI_DOTS.map((dot, idx) => (
                    <motion.span
                      key={idx}
                      initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                      animate={{ x: dot.x, y: dot.y, scale: [0, 1.3, 0.4], opacity: 0 }}
                      transition={{ duration: 0.9, ease: 'easeOut' }}
                      className={['absolute h-2.5 w-2.5 rounded-full', dot.color].join(' ')}
                    />
                  ))}
                </div>
              ) : null}

              <div
                className={[
                  'inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-1.5 font-display text-sm font-black shadow-lg',
                  pillStyle,
                ].join(' ')}
              >
                <Sparkles className="h-4 w-4 fill-current" />
                <span>{item.text}</span>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
