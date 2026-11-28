export type VoiceId = 'rachel' | 'adam' | 'charlotte' | 'josh';

export interface VoiceOption {
  id: VoiceId;
  name: string;
  accent: string;
}

export const VOICE_OPTIONS: VoiceOption[] = [
  { id: 'rachel', name: 'Rachel', accent: 'US Wanita' },
  { id: 'adam', name: 'Adam', accent: 'US Pria' },
  { id: 'charlotte', name: 'Charlotte', accent: 'UK Wanita' },
  { id: 'josh', name: 'Josh', accent: 'AU Pria' },
];

const SERVER_URL_KEY = 'aren-server-url-v1';
const VOICE_KEY = 'aren-voice-id-v1';
const DEFAULT_SERVER_URL =
  (import.meta.env.VITE_API_URL as string | undefined) || 'http://127.0.0.1:3001';

export function getServerUrl(): string {
  try {
    const saved = localStorage.getItem(SERVER_URL_KEY);
    if (saved && saved.trim().length > 0) {
      return saved.trim().replace(/\/$/, '');
    }
  } catch {
    // Abaikan error storage
  }
  return DEFAULT_SERVER_URL.replace(/\/$/, '');
}

export function setServerUrl(url: string): string {
  const clean = url.trim().replace(/\/$/, '') || DEFAULT_SERVER_URL;
  try {
    localStorage.setItem(SERVER_URL_KEY, clean);
  } catch {
    // Abaikan error storage
  }
  return clean;
}

export function getSavedVoice(): VoiceId {
  try {
    const v = localStorage.getItem(VOICE_KEY) as VoiceId | null;
    if (v && VOICE_OPTIONS.some((item) => item.id === v)) return v;
  } catch {
    // Abaikan
  }
  return 'rachel';
}

export function setSavedVoice(voice: VoiceId): void {
  try {
    localStorage.setItem(VOICE_KEY, voice);
  } catch {
    // Abaikan
  }
}

export interface ServerHealth {
  ok: boolean;
  elevenLabs: boolean;
  aiCoach: boolean;
  stt: boolean;
}

export async function checkServerHealth(customUrl?: string): Promise<ServerHealth> {
  const base = (customUrl || getServerUrl()).replace(/\/$/, '');
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(base + '/api/health', { signal: controller.signal });
    if (!res.ok) throw new Error('HTTP ' + String(res.status));
    const data = (await res.json()) as Partial<ServerHealth>;
    return {
      ok: Boolean(data.ok),
      elevenLabs: Boolean(data.elevenLabs),
      aiCoach: Boolean(data.aiCoach),
      stt: Boolean(data.stt),
    };
  } finally {
    window.clearTimeout(timer);
  }
}
