import type { Transition, Variants } from 'framer-motion';

export const springSnappy: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 28,
  mass: 0.75,
};

export const springBouncy: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 20,
  mass: 0.85,
};

export const springGentle: Transition = {
  type: 'spring',
  stiffness: 280,
  damping: 26,
};

export const pageSlideVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? 24 : -24,
    scale: 0.99,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: {
      type: 'spring',
      stiffness: 390,
      damping: 30,
      mass: 0.8,
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? -16 : 16,
    scale: 0.99,
    transition: {
      duration: 0.14,
      ease: 'easeIn',
    },
  }),
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.03,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'spring',
      stiffness: 400,
      damping: 26,
    },
  },
};
