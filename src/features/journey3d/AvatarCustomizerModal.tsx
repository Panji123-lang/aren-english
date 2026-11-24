import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { Check, Sparkles, X } from 'lucide-react';
import { useArenStore } from '../../store/useArenStore';
import {
  COMPANION_LIST,
  COMPANION_THEMES,
  HEADGEAR_LIST,
  HEADGEAR_THEMES,
  OUTFIT_LIST,
  OUTFIT_THEMES,
} from '../../data/avatarThemes';
import { ArenAvatarPreview } from '../../components/ui/ArenAvatarPreview';
import { triggerLightHaptic } from '../../services/nativeSystem';
import {
  springSnappy,
  staggerContainer,
  staggerItem,
} from '../../styles/motionTokens';

interface AvatarCustomizerModalProps {
  open: boolean;
  onClose: () => void;
}

export function AvatarCustomizerModal({
  open,
  onClose,
}: AvatarCustomizerModalProps) {
  const { avatarConfig, themeMode, setAvatarConfig } = useArenStore();
  const isNight = themeMode === 'night';
  const activeOutfit =
    OUTFIT_THEMES[avatarConfig.outfit] || OUTFIT_THEMES.violet;
  const activeHeadgear =
    HEADGEAR_THEMES[avatarConfig.headgear] || HEADGEAR_THEMES.cap;
  const activeCompanion =
    COMPANION_THEMES[avatarConfig.companion] || COMPANION_THEMES.firefly;

  const handleSheetDragEnd = (
    _e: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y > 90 || info.velocity.y > 420) {
      void triggerLightHaptic();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-3 backdrop-blur-xs"
        >
          <motion.div
            drag="y"
            dragConstraints={{ top: 0, bottom: 260 }}
            dragElastic={{ top: 0.05, bottom: 0.35 }}
            onDragEnd={handleSheetDragEnd}
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 180, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 200, opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            role="dialog"
            aria-modal="true"
            aria-label="Kustomisasi Karakter Aren"
            className={[
              'clay-card max-h-[90dvh] w-full max-w-md overflow-y-auto p-5 pt-3',
              isNight
                ? 'border-violet-500/50 bg-[#1B1936] text-slate-50'
                : 'border-amber-200 bg-white text-[#2B2533]',
            ].join(' ')}
          >
            {/* Swipe-Down Handle */}
            <div className="mb-3 flex justify-center">
              <span
                className={[
                  'h-1.5 w-12 rounded-full',
                  isNight ? 'bg-violet-700' : 'bg-amber-200',
                ].join(' ')}
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <motion.span
                  key={activeOutfit.id}
                  initial={{ rotate: -14, scale: 0.82 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={springSnappy}
                  className={[
                    'flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm transition-colors',
                    activeOutfit.swatchClass,
                  ].join(' ')}
                >
                  <Sparkles className="h-5 w-5" />
                </motion.span>
                <div>
                  <h2 className="font-display text-lg font-black">
                    Aren Wardrobe 3D
                  </h2>
                  <p className={isNight ? 'text-xs text-indigo-200' : 'text-xs text-[#655E70]'}>
                    Sinkron ke Peta 3D & Kartu Profil
                  </p>
                </div>
              </div>
              <motion.button
                whileTap={{ scale: 0.9 }}
                type="button"
                aria-label="Tutup kustomisasi"
                onClick={() => {
                  void triggerLightHaptic();
                  onClose();
                }}
                className={[
                  'btn-tactile flex h-11 w-11 items-center justify-center rounded-2xl border-2',
                  isNight
                    ? 'border-violet-700 bg-violet-950 text-white'
                    : 'border-slate-200 border-b-slate-300 bg-slate-50 text-[#2B2533]',
                ].join(' ')}
              >
                <X className="h-5 w-5" />
              </motion.button>
            </div>

            {/* Live Character & Theme Preview Stage */}
            <div
              className={[
                'mt-3.5 flex items-center gap-3.5 rounded-3xl border-2 p-3 transition-colors duration-300',
                isNight
                  ? activeOutfit.previewStageNight
                  : activeOutfit.previewStageDay,
              ].join(' ')}
            >
              <ArenAvatarPreview config={avatarConfig} size="md" />
              <div className="min-w-0 flex-1">
                <span
                  className={[
                    'inline-block rounded-full px-2.5 py-0.5 text-[10px] font-black tracking-wide text-white uppercase transition-colors',
                    activeOutfit.swatchClass,
                  ].join(' ')}
                >
                  Live Preview
                </span>
                <p className="font-display mt-1 truncate text-base font-black">
                  {activeOutfit.jacketName}
                </p>
                <p className={isNight ? 'text-xs text-indigo-200' : 'text-xs text-[#655E70]'}>
                  {activeHeadgear.label} • {activeCompanion.label}
                </p>
              </div>
            </div>

            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="show"
              className="mt-4 flex flex-col gap-4"
            >
              {/* Jacket Color */}
              <motion.div variants={staggerItem}>
                <p className="font-display text-xs font-black tracking-wide uppercase opacity-75">
                  Warna Jaket
                </p>
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {OUTFIT_LIST.map((o) => {
                    const active = avatarConfig.outfit === o.id;
                    return (
                      <motion.button
                        key={o.id}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.92 }}
                        onClick={() => {
                          void triggerLightHaptic();
                          setAvatarConfig({ outfit: o.id });
                        }}
                        className={[
                          'btn-tactile flex min-h-12 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-1.5 transition-colors',
                          active
                            ? o.activeRing
                            : isNight
                              ? 'border-violet-800 bg-violet-950/50'
                              : 'border-slate-200 bg-slate-50',
                        ].join(' ')}
                      >
                        <span
                          className={[
                            'flex h-6 w-6 items-center justify-center rounded-full text-white shadow-xs',
                            o.swatchClass,
                          ].join(' ')}
                        >
                          {active ? <Check className="h-3.5 w-3.5" /> : null}
                        </span>
                        <span className="text-[10px] font-extrabold">{o.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>

              {/* Headgear */}
              <motion.div variants={staggerItem}>
                <p className="font-display text-xs font-black tracking-wide uppercase opacity-75">
                  Aksesori Kepala
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {HEADGEAR_LIST.map((h) => {
                    const active = avatarConfig.headgear === h.id;
                    return (
                      <motion.button
                        key={h.id}
                        type="button"
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          void triggerLightHaptic();
                          setAvatarConfig({ headgear: h.id });
                        }}
                        className={[
                          'btn-tactile flex min-h-12 flex-col items-start justify-center rounded-2xl border-2 px-3 py-2 text-left transition-colors',
                          active
                            ? activeOutfit.accentCard
                            : isNight
                              ? 'border-violet-800 bg-violet-950/60 text-slate-100'
                              : 'border-amber-200 border-b-amber-300 bg-amber-50/50 text-[#2B2533]',
                        ].join(' ')}
                      >
                        <span className="font-display text-xs font-black">{h.label}</span>
                        <span className={active ? 'text-[10px] text-white/85' : 'text-[10px] opacity-75'}>
                          {h.desc}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>

              {/* Companion */}
              <motion.div variants={staggerItem}>
                <p className="font-display text-xs font-black tracking-wide uppercase opacity-75">
                  Partner Pendamping
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {COMPANION_LIST.map((c) => {
                    const active = avatarConfig.companion === c.id;
                    return (
                      <motion.button
                        key={c.id}
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          void triggerLightHaptic();
                          setAvatarConfig({ companion: c.id });
                        }}
                        className={[
                          'btn-tactile flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border-2 px-2 text-xs font-extrabold transition-colors',
                          active
                            ? c.activeClass
                            : isNight
                              ? 'border-violet-800 bg-violet-950/60 text-slate-100'
                              : 'border-slate-200 border-b-slate-300 bg-slate-50 text-[#2B2533]',
                        ].join(' ')}
                      >
                        <span className={['h-2.5 w-2.5 rounded-full', c.dotClass].join(' ')} />
                        <span>{c.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                void triggerLightHaptic();
                onClose();
              }}
              className={[
                'btn-tactile mt-5 flex min-h-12 w-full items-center justify-center rounded-2xl border-2 font-display text-sm font-black transition-colors',
                activeOutfit.accentBtn,
              ].join(' ')}
            >
              Simpan Gaya Aren
            </motion.button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
