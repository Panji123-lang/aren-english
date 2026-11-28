import { getServerUrl } from './serverConfig';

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
  provider: 'ai' | 'smart-local' | 'offline-fallback';
}

function buildOfflineFallback(
  transcript: string,
  mode: 'shadowing' | 'free',
  targetSentence?: string
): AiCorrectionResult {
  const clean = transcript.trim();
  const mistakes: AiMistakeItem[] = [];
  let corrected = clean;

  const quickChecks: { re: RegExp; fix: string; reason: string }[] = [
    { re: /\bI is\b/gi, fix: 'I am', reason: 'Subjek "I" selalu berpasangan dengan "am".' },
    { re: /\bhe are\b/gi, fix: 'he is', reason: 'Subjek tunggal "he" memakai "is".' },
    { re: /\bshe are\b/gi, fix: 'she is', reason: 'Subjek tunggal "she" memakai "is".' },
    { re: /\bthey is\b/gi, fix: 'they are', reason: 'Subjek jamak "they" memakai "are".' },
    { re: /\bdont\b/gi, fix: "don't", reason: 'Tambahkan tanda petik pada "don\'t".' },
  ];

  for (const rule of quickChecks) {
    const found = corrected.match(rule.re);
    if (found) {
      mistakes.push({ original: found[0], correction: rule.fix, reasonId: rule.reason });
      corrected = corrected.replace(rule.re, rule.fix);
    }
  }

  let score = Math.max(60, 90 - mistakes.length * 15);
  if (mode === 'shadowing' && targetSentence) {
    const tWords = targetSentence.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
    const uWords = new Set(clean.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean));
    const matched = tWords.filter((w) => uWords.has(w)).length;
    score = tWords.length > 0 ? Math.round((matched / tWords.length) * 100) : 80;
    const missed = tWords.filter((w) => !uWords.has(w));
    if (missed.length > 0) {
      mistakes.push({
        original: 'Kata belum cocok',
        correction: missed.slice(0, 4).join(', '),
        reasonId: 'Ulangi bagian kata yang belum terdeteksi di atas.',
      });
    }
    corrected = targetSentence;
  }

  return {
    transcript: clean,
    score,
    correctedSentence: corrected,
    naturalAlternative: targetSentence || corrected,
    mistakes,
    pronunciationTipsId:
      'Mode offline aktif. Hubungkan Server AI di tab Profile untuk koreksi mendalam & transkrip mic Whisper.',
    coachReplyEn:
      score >= 75
        ? 'Nice job! Your sentence is clear and easy to understand.'
        : 'Good effort! Listen to the corrected version and try one more time.',
    provider: 'offline-fallback',
  };
}

export async function evaluateSpeakingWithAI(payload: {
  mode: 'shadowing' | 'free';
  targetSentence?: string;
  transcript?: string;
  audioBase64?: string;
  mimeType?: string;
}): Promise<AiCorrectionResult> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 16000);

  try {
    const res = await fetch(getServerUrl() + '/api/ai/correct', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    const data = (await res.json()) as Partial<AiCorrectionResult> & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Server AI mengembalikan error.');
    }

    return {
      transcript: data.transcript || payload.transcript || '',
      score: Number(data.score ?? 80),
      correctedSentence: data.correctedSentence || payload.targetSentence || payload.transcript || '',
      naturalAlternative: data.naturalAlternative || data.correctedSentence || '',
      mistakes: Array.isArray(data.mistakes) ? data.mistakes : [],
      pronunciationTipsId: data.pronunciationTipsId || 'Lanjutkan latihan dengan tempo santai dan jelas.',
      coachReplyEn: data.coachReplyEn || 'Great job! Let us keep practicing.',
      provider: data.provider || 'ai',
    };
  } catch (err) {
    window.clearTimeout(timer);
    if (payload.transcript && payload.transcript.trim().length > 0) {
      return buildOfflineFallback(payload.transcript, payload.mode, payload.targetSentence);
    }
    throw new Error(
      err instanceof Error
        ? err.message
        : 'Server AI belum terhubung. Atur alamat server di tab Profile atau ketik kalimatmu untuk latihan.'
    );
  }
}
