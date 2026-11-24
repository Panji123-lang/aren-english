import { AnimatePresence, motion } from 'framer-motion';
import type { AvatarConfig } from '../../store/useArenStore';
import { COMPANION_THEMES, OUTFIT_THEMES } from '../../data/avatarThemes';
import { springBouncy } from '../../styles/motionTokens';

interface ArenAvatarPreviewProps {
  config: AvatarConfig;
  size?: 'sm' | 'md';
}

export function ArenAvatarPreview({
  config,
  size = 'md',
}: ArenAvatarPreviewProps) {
  const outfit = OUTFIT_THEMES[config.outfit] || OUTFIT_THEMES.violet;
  const companion =
    COMPANION_THEMES[config.companion] || COMPANION_THEMES.firefly;
  const dim = size === 'sm' ? 'h-16 w-16' : 'h-24 w-24';

  return (
    <div className={['relative flex shrink-0 items-center justify-center', dim].join(' ')}>
      <motion.svg
        key={config.outfit + '-' + config.headgear + '-' + config.companion}
        initial={{ scale: 0.88, y: 4 }}
        animate={{ scale: 1, y: 0 }}
        transition={springBouncy}
        viewBox="0 0 120 120"
        className="h-full w-full overflow-visible drop-shadow-sm"
        aria-label={'Avatar Aren memakai ' + outfit.jacketName}
      >
        {/* Ground Soft Shadow */}
        <ellipse cx="60" cy="109" rx="26" ry="6" fill="rgba(15, 23, 42, 0.16)" />

        {/* Orbiting Companion Pet */}
        <motion.g
          animate={{ y: [-3, 3, -3], x: [-1.5, 1.5, -1.5] }}
          transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
        >
          <circle
            cx="98"
            cy="38"
            r="10"
            fill="none"
            stroke={companion.ringStroke}
            strokeWidth="2.5"
            strokeOpacity="0.65"
          />
          <circle cx="98" cy="38" r="6.5" fill={companion.orbFill} />
          <circle cx="96" cy="35.5" r="2" fill="#FFFFFF" fillOpacity="0.85" />
        </motion.g>

        {/* Character Breathing Group */}
        <motion.g
          animate={{ y: [0, -2.5, 0] }}
          transition={{ repeat: Infinity, duration: 2.6, ease: 'easeInOut' }}
        >
          {/* Backpack Peek */}
          <rect x="34" y="64" width="52" height="30" rx="12" fill="#14B8A6" />

          {/* Legs & Shoes */}
          <rect x="46" y="88" width="11" height="15" rx="5.5" fill="#1E293B" />
          <rect x="63" y="88" width="11" height="15" rx="5.5" fill="#1E293B" />
          <rect x="44" y="99" width="14" height="7" rx="3.5" fill="#F97316" />
          <rect x="62" y="99" width="14" height="7" rx="3.5" fill="#F97316" />

          {/* Arms (Synced to Outfit Sleeve) */}
          <rect x="29" y="66" width="12" height="24" rx="6" fill={outfit.sleeveFill} />
          <rect x="79" y="66" width="12" height="24" rx="6" fill={outfit.sleeveFill} />
          <circle cx="35" cy="91" r="5" fill="#FFEDD5" />
          <circle cx="85" cy="91" r="5" fill="#FFEDD5" />

          {/* Jacket Torso (Synced to Outfit Jacket) */}
          <rect x="38" y="61" width="44" height="34" rx="16" fill={outfit.jacketFill} />
          <path
            d="M60 68 V93"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Scarf (Synced to Outfit Scarf) */}
          <rect x="40" y="57" width="40" height="11" rx="5.5" fill={outfit.scarfFill} />

          {/* Head */}
          <circle cx="60" cy="40" r="21" fill="#FFEDD5" />

          {/* Hair Bangs */}
          <path
            d="M39 39 C40 22, 80 22, 81 39 C74 32, 65 30, 60 32 C54 30, 46 32, 39 39 Z"
            fill="#271D1A"
          />

          {/* Expressive Eyes & Blush */}
          <circle cx="52" cy="42" r="3.4" fill="#1E1B4B" />
          <circle cx="68" cy="42" r="3.4" fill="#1E1B4B" />
          <circle cx="53.2" cy="40.8" r="1.2" fill="#FFFFFF" />
          <circle cx="69.2" cy="40.8" r="1.2" fill="#FFFFFF" />
          <circle cx="45.5" cy="46.5" r="3" fill="#FB7185" fillOpacity="0.65" />
          <circle cx="74.5" cy="46.5" r="3" fill="#FB7185" fillOpacity="0.65" />
          <path
            d="M55 48 Q60 52.5 65 48"
            fill="none"
            stroke="#7C2D12"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Swappable Headgear */}
          <AnimatePresence mode="wait">
            {config.headgear === 'cap' ? (
              <motion.g
                key="cap"
                initial={{ y: -8, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -6, opacity: 0 }}
              >
                <path d="M39 32 C40 16, 80 16, 81 32 Z" fill="#F97316" />
                <rect x="42" y="29" width="44" height="6" rx="3" fill="#EA580C" />
              </motion.g>
            ) : null}

            {config.headgear === 'wizard' ? (
              <motion.g
                key="wizard"
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -6, opacity: 0 }}
              >
                <ellipse cx="60" cy="25" rx="27" ry="6" fill="#4338CA" />
                <path d="M44 24 L59 3 L76 24 Z" fill="#4F46E5" />
                <rect x="46" y="20" width="28" height="4.5" rx="2" fill="#FBBF24" />
              </motion.g>
            ) : null}

            {config.headgear === 'crown' ? (
              <motion.g
                key="crown"
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -6, opacity: 0 }}
              >
                <path
                  d="M44 23 L47 9 L55 17 L60 7 L65 17 L73 9 L76 23 Z"
                  fill="#FBBF24"
                  stroke="#D97706"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <circle cx="60" cy="18" r="2.6" fill="#F43F5E" />
              </motion.g>
            ) : null}

            {config.headgear === 'visor' ? (
              <motion.g
                key="visor"
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.7, opacity: 0 }}
              >
                <rect
                  x="41"
                  y="36"
                  width="38"
                  height="11"
                  rx="5.5"
                  fill="#38BDF8"
                  fillOpacity="0.92"
                  stroke="#0284C7"
                  strokeWidth="2"
                />
                <path
                  d="M47 40 H57"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </motion.g>
            ) : null}
          </AnimatePresence>
        </motion.g>
      </motion.svg>
    </div>
  );
}
