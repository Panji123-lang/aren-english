import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as Speech from 'expo-speech';
import {
  VOICE_OPTIONS,
  type CefrLevel,
  type VocabCard,
  type VoiceId,
} from '../data/arenData';

export const DEFAULT_SERVER_URL = 'https' + '://server-xi-orpin-23.vercel.app';

export interface ServerHealth {
  ok: boolean;
  elevenLabs: boolean;
  aiCoach: boolean;
  stt: boolean;
}

export interface AiMistakeItem {
  original: string;
  correction: string;
  reasonId: string;
}

export interface AiCorrectionResult {
  transcript: string;
  score: number;
  correctedSentence: string;
  naturalAlternative: string;
  mistakes: AiMistakeItem[];
  pronunciationTipsId: string;
  coachReplyEn: string;
  provider: string;
}

let activeSound: Audio.Sound | null = null;
let activeRecording: Audio.Recording | null = null;

// Konversi Uint8Array -> Base64 murni (aman 100% di Hermes Android)
const B64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += B64_CHARS[(triple >> 18) & 63];
    out += B64_CHARS[(triple >> 12) & 63];
    out += i + 1 < bytes.length ? B64_CHARS[(triple >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? B64_CHARS[triple & 63] : '=';
  }
  return out;
}

function hashKey(str: string): string {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h) ^ str.charCodeAt(i);
  }
  return (h >>> 0).toString(36);
}

export async function stopAllAudio(): Promise<void> {
  Speech.stop();
  if (activeSound) {
    try {
      await activeSound.stopAsync();
      await activeSound.unloadAsync();
    } catch {
      // Abaikan jika sudah unload
    }
    activeSound = null;
  }
}

async function playLocalMp3AndWait(uri: string, rate = 1): Promise<boolean> {
  await stopAllAudio();
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    shouldDuckAndroid: true,
    playThroughEarpieceAndroid: false,
  });

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const failSafe = setTimeout(() => finish(true), 15000);

    Audio.Sound.createAsync(
      { uri },
      { shouldPlay: true, rate: Math.max(0.6, Math.min(1.4, rate)), shouldCorrectPitch: true },
      (status) => {
        if (status.isLoaded && status.didJustFinish) {
          clearTimeout(failSafe);
          void activeSound?.unloadAsync();
          activeSound = null;
          finish(true);
        }
      }
    )
      .then(({ sound }) => {
        activeSound = sound;
      })
      .catch(() => {
        clearTimeout(failSafe);
        finish(false);
      });
  });
}

function speakOfflineTts(text: string, voice: VoiceId, rate = 1): Promise<boolean> {
  const lang = VOICE_OPTIONS.find((v) => v.id === voice)?.lang || 'en-US';
  return new Promise((resolve) => {
    Speech.stop();
    const failSafe = setTimeout(() => resolve(true), 12000);
    Speech.speak(text, {
      language: lang,
      rate: Math.max(0.65, Math.min(1.2, rate * 0.95)),
      onDone: () => {
        clearTimeout(failSafe);
        resolve(true);
      },
      onError: () => {
        clearTimeout(failSafe);
        resolve(false);
      },
    });
  });
}

export async function speakAudio(
  text: string,
  serverUrl: string,
  voice: VoiceId = 'rachel',
  rate = 1
): Promise<boolean> {
  const clean = text.trim();
  if (!clean) return false;

  const base = (serverUrl || DEFAULT_SERVER_URL).replace(/\/+$/, '');
  const cacheUri = `${FileSystem.cacheDirectory}aren_tts_${voice}_${hashKey(clean.toLowerCase())}.mp3`;

  // 1. Cek cache file MP3 lokal (instan & hemat kuota)
  try {
    const info = await FileSystem.getInfoAsync(cacheUri);
    if (info.exists && (info.size || 0) > 200) {
      const ok = await playLocalMp3AndWait(cacheUri, rate);
      if (ok) return true;
    }
  } catch {
    // Lanjut fetch dari server
  }

  // 2. Ambil MP3 asli dari backend (ElevenLabs / Fallback MP3)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(`${base}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, voice }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const buffer = await res.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (bytes.length > 200) {
        const b64 = bytesToBase64(bytes);
        await FileSystem.writeAsStringAsync(cacheUri, b64, {
          encoding: FileSystem.EncodingType.Base64,
        });
        const ok = await playLocalMp3AndWait(cacheUri, rate);
        if (ok) return true;
      }
    }
  } catch {
    // Fallback ke TTS offline Android
  }

  // 3. Fallback Native Android TTS (100% bunyi walau offline)
  return speakOfflineTts(clean, voice, rate);
}

export async function startMicRecording(): Promise<void> {
  await stopAllAudio();
  const perm = await Audio.requestPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Izin mikrofon dibutuhkan untuk merekam latihan speaking.');
  }
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
  });
  const { recording } = await Audio.Recording.createAsync(
    Audio.RecordingOptionsPresets.HIGH_QUALITY
  );
  activeRecording = recording;
}

export async function stopMicRecordingAsBase64(): Promise<{
  audioBase64: string;
  mimeType: string;
}> {
  if (!activeRecording) {
    throw new Error('Tidak ada rekaman yang aktif.');
  }
  const rec = activeRecording;
  activeRecording = null;
  await rec.stopAndUnloadAsync();
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
  });

  const uri = rec.getURI();
  if (!uri) {
    throw new Error('File rekaman tidak ditemukan.');
  }
  const audioBase64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return { audioBase64, mimeType: 'audio/mp4' };
}

export async function checkServerHealth(serverUrl: string): Promise<ServerHealth> {
  const base = (serverUrl || DEFAULT_SERVER_URL).replace(/\/+$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`${base}/api/health`, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as Partial<ServerHealth>;
    return {
      ok: Boolean(data.ok),
      elevenLabs: Boolean(data.elevenLabs),
      aiCoach: Boolean(data.aiCoach),
      stt: Boolean(data.stt),
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function generateVocabFromServer(
  serverUrl: string,
  cefr: CefrLevel,
  existingWords: string[],
  limit = 6
): Promise<VocabCard[]> {
  const base = (serverUrl || DEFAULT_SERVER_URL).replace(/\/+$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  try {
    const res = await fetch(`${base}/api/vocab/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cefr, existingWords, limit }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error('Gagal memuat kosakata baru dari server.');
    const data = (await res.json()) as { cards?: VocabCard[] };
    if (!Array.isArray(data.cards) || data.cards.length === 0) {
      throw new Error('Belum ada kosakata baru yang tersedia.');
    }
    return data.cards;
  } finally {
    clearTimeout(timer);
  }
}

export async function lookupWordFromServer(
  serverUrl: string,
  word: string,
  cefr: CefrLevel
): Promise<VocabCard> {
  const base = (serverUrl || DEFAULT_SERVER_URL).replace(/\/+$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`${base}/api/vocab/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word: word.trim(), cefr }),
      signal: controller.signal,
    });
    const data = (await res.json()) as { card?: VocabCard; error?: string };
    if (!res.ok || !data.card) {
      throw new Error(data.error || `Kata "${word}" tidak ditemukan.`);
    }
    return data.card;
  } finally {
    clearTimeout(timer);
  }
}

export async function evaluateSpeakingWithAI(
  serverUrl: string,
  payload: {
    mode: 'shadowing' | 'free';
    targetSentence?: string;
    transcript?: string;
    audioBase64?: string;
    mimeType?: string;
  }
): Promise<AiCorrectionResult> {
  const base = (serverUrl || DEFAULT_SERVER_URL).replace(/\/+$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 22000);
  try {
    const res = await fetch(`${base}/api/ai/correct`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const data = (await res.json()) as Partial<AiCorrectionResult> & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'AI Coach gagal memproses jawaban.');
    }
    return {
      transcript: data.transcript || payload.transcript || '',
      score: Number(data.score ?? 80),
      correctedSentence: data.correctedSentence || payload.targetSentence || '',
      naturalAlternative: data.naturalAlternative || data.correctedSentence || '',
      mistakes: Array.isArray(data.mistakes) ? data.mistakes : [],
      pronunciationTipsId: data.pronunciationTipsId || 'Pertahankan intonasi yang jelas.',
      coachReplyEn: data.coachReplyEn || 'Great job! Keep practicing.',
      provider: data.provider || 'ai',
    };
  } finally {
    clearTimeout(timer);
  }
}
