import { getSavedVoice, getServerUrl, type VoiceId } from './serverConfig';

const audioBlobCache = new Map<string, string>();
let activeAudioEl: HTMLAudioElement | null = null;

export function stopCurrentAudio(): void {
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.currentTime = 0;
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function playAudioUrl(url: string, playbackRate = 1): Promise<boolean> {
  return new Promise((resolve) => {
    stopCurrentAudio();
    const audio = new Audio(url);
    audio.playbackRate = playbackRate;
    activeAudioEl = audio;

    audio.onended = () => {
      if (activeAudioEl === audio) activeAudioEl = null;
      resolve(true);
    };
    audio.onerror = () => {
      if (activeAudioEl === audio) activeAudioEl = null;
      resolve(false);
    };

    void audio.play().catch(() => {
      if (activeAudioEl === audio) activeAudioEl = null;
      resolve(false);
    });
  });
}

function speakBrowserFallback(text: string, speed = 0.92): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = speed;
    utter.onend = () => resolve(true);
    utter.onerror = () => resolve(false);
    window.speechSynthesis.speak(utter);
  });
}

export async function speakAudio(
  text: string,
  options?: {
    voice?: VoiceId;
    speed?: number;
    directAudioUrl?: string;
  }
): Promise<boolean> {
  const clean = text.trim();
  if (!clean) return false;

  const voice = options?.voice || getSavedVoice();
  const speed = options?.speed || 1;
  const cacheKey = `${voice}::${clean.toLowerCase()}`;

  // 1. Cek cache memori dulu (instan)
  const cachedUrl = audioBlobCache.get(cacheKey);
  if (cachedUrl) {
    const ok = await playAudioUrl(cachedUrl, speed);
    if (ok) return true;
  }

  // 2. Ambil MP3 asli dari backend sendiri (ElevenLabs / Fallback MP3)
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    const res = await fetch(getServerUrl() + '/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, voice }),
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (res.ok) {
      const blob = await res.blob();
      if (blob.size > 120) {
        const blobUrl = URL.createObjectURL(blob);
        audioBlobCache.set(cacheKey, blobUrl);
        const played = await playAudioUrl(blobUrl, speed);
        if (played) return true;
      }
    }
  } catch {
    // Lanjut ke fallback jika server lokal belum dinyalakan
  }

  // 3. Jika ada URL MP3 bawaan kartu (kamus), coba putar
  if (options?.directAudioUrl) {
    const played = await playAudioUrl(options.directAudioUrl, speed);
    if (played) return true;
  }

  // 4. Fallback terakhir: Google TTS MP3 langsung / SpeechSynthesis browser
  const directGtts =
    'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q=' +
    encodeURIComponent(clean.slice(0, 180));
  const playedDirect = await playAudioUrl(directGtts, speed);
  if (playedDirect) return true;

  return speakBrowserFallback(clean, speed);
}
