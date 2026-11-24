type SfxType = 'tap' | 'hop' | 'correct' | 'wrong' | 'flip' | 'celebrate' | 'emote';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctor = win.AudioContext || win.webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctor();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  endFreq?: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime + startOffset;

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSfx(kind: SfxType, enabled = true): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (kind === 'tap') {
      playTone(ctx, 520, 0, 0.055, 'triangle', 0.06, 680);
    } else if (kind === 'hop') {
      playTone(ctx, 280, 0, 0.14, 'sine', 0.08, 620);
    } else if (kind === 'flip') {
      playTone(ctx, 420, 0, 0.09, 'triangle', 0.06, 760);
    } else if (kind === 'emote') {
      playTone(ctx, 523, 0, 0.09, 'sine', 0.08);
      playTone(ctx, 784, 0.08, 0.14, 'triangle', 0.08, 880);
    } else if (kind === 'correct') {
      playTone(ctx, 523.25, 0, 0.1, 'triangle', 0.08);
      playTone(ctx, 659.25, 0.07, 0.12, 'triangle', 0.08);
      playTone(ctx, 783.99, 0.14, 0.18, 'triangle', 0.09);
    } else if (kind === 'wrong') {
      playTone(ctx, 220, 0, 0.14, 'sawtooth', 0.055, 160);
      playTone(ctx, 175, 0.12, 0.18, 'sawtooth', 0.05, 130);
    } else if (kind === 'celebrate') {
      playTone(ctx, 523.25, 0, 0.1, 'triangle', 0.08);
      playTone(ctx, 659.25, 0.08, 0.1, 'triangle', 0.08);
      playTone(ctx, 783.99, 0.16, 0.12, 'triangle', 0.09);
      playTone(ctx, 1046.5, 0.25, 0.26, 'sine', 0.1);
    }
  } catch {
    // Abaikan jika audio diblokir kebijakan autoplay browser
  }
}
