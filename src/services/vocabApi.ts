
import type { CefrLevel, VocabCard } from '../data/vocabData';

const LEVEL_CONFIG: Record<
  CefrLevel,
  { topics: string[]; fallbackSeeds: string[]; minLen: number; maxLen: number }
> = {
  A1: {
    topics: ['family', 'food', 'school', 'home', 'morning', 'water'],
    fallbackSeeds: ['apple', 'family', 'school', 'water', 'happy', 'house', 'bread', 'study', 'smile', 'table'],
    minLen: 3,
    maxLen: 7,
  },
  A2: {
    topics: ['travel', 'weather', 'hobby', 'shopping', 'health', 'work'],
    fallbackSeeds: ['journey', 'weather', 'healthy', 'ticket', 'market', 'weekend', 'borrow', 'prepare', 'message', 'routine'],
    minLen: 4,
    maxLen: 9,
  },
  B1: {
    topics: ['technology', 'career', 'communication', 'nature', 'culture'],
    fallbackSeeds: ['feature', 'improve', 'connect', 'opinion', 'explore', 'quality', 'project', 'support', 'achieve', 'balance'],
    minLen: 5,
    maxLen: 11,
  },
  'B1+': {
    topics: ['presentation', 'teamwork', 'interview', 'solution', 'debate'],
    fallbackSeeds: ['clarify', 'persuade', 'feedback', 'approach', 'strategy', 'confident', 'deadline', 'proposal', 'organize', 'insight'],
    minLen: 6,
    maxLen: 12,
  },
  B2: {
    topics: ['investigation', 'deduction', 'innovation', 'analysis', 'architecture'],
    fallbackSeeds: ['evidence', 'deduce', 'analyze', 'accurate', 'coherent', 'reliable', 'evaluate', 'hypothesis', 'efficient', 'resilient'],
    minLen: 6,
    maxLen: 14,
  },
};

interface DatamuseWord {
  word: string;
}

interface DictionaryEntry {
  word?: string;
  phonetic?: string;
  phonetics?: { text?: string; audio?: string }[];
  meanings?: {
    partOfSpeech?: string;
    definitions?: { definition?: string; example?: string }[];
  }[];
}

interface MyMemoryResponse {
  responseData?: {
    translatedText?: string;
  };
}

async function fetchJsonWithTimeout<T>(url: string, ms = 6000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error('HTTP ' + String(res.status));
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

async function translateToIndonesian(word: string, fallbackDef: string): Promise<string> {
  try {
    const url =
      'https://api.mymemory.translated.net/get?q=' +
      encodeURIComponent(word) +
      '&langpair=en|id';
    const data = await fetchJsonWithTimeout<MyMemoryResponse>(url, 4000);
    const translated = data.responseData?.translatedText?.trim();
    if (translated && translated.toLowerCase() !== word.toLowerCase()) {
      return translated;
    }
  } catch {
    // Gunakan definisi bahasa Inggris singkat jika terjemahan sedang sibuk
  }
  return fallbackDef;
}

async function hydrateSingleWord(
  rawWord: string,
  cefr: CefrLevel,
  categoryLabel: string
): Promise<VocabCard | null> {
  const word = rawWord.trim().toLowerCase();
  if (!/^[a-z-]+$/.test(word)) return null;

  try {
    const entries = await fetchJsonWithTimeout<DictionaryEntry[]>(
      'https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(word),
      5000
    );
    const entry = entries[0];
    const meaning = entry?.meanings?.[0];
    const defObj =
      meaning?.definitions?.find((d) => Boolean(d.example)) ||
      meaning?.definitions?.[0];
    if (!defObj?.definition) return null;

    const ipa =
      entry.phonetic ||
      entry.phonetics?.find((p) => Boolean(p.text))?.text ||
      '/' + word + '/';
    const audioUrl = entry.phonetics?.find((p) => p.audio && p.audio.length > 0)?.audio;
    const meaningId = await translateToIndonesian(word, defObj.definition);
    const cleanWord = word.charAt(0).toUpperCase() + word.slice(1);

    return {
      id: 'api-' + cefr.toLowerCase() + '-' + word + '-' + Date.now().toString(36),
      word: cleanWord,
      cefr,
      ipa,
      partOfSpeech: meaning?.partOfSpeech || 'word',
      meaningId,
      example:
        defObj.example ||
        'Try using "' + word + '" in a short English sentence today.',
      tip: 'Sinkron otomatis dari Free Dictionary API (' + categoryLabel + ').',
      category: categoryLabel.charAt(0).toUpperCase() + categoryLabel.slice(1),
      audioUrl,
      source: 'api',
      interval: 1,
      easeFactor: 2.5,
      repetitions: 0,
    };
  } catch {
    return null;
  }
}

export async function lookupSingleWordFromApi(
  query: string,
  cefr: CefrLevel
): Promise<VocabCard> {
  const card = await hydrateSingleWord(query, cefr, 'Dictionary');
  if (!card) {
    throw new Error('Kata "' + query + '" tidak ditemukan di Dictionary API.');
  }
  return card;
}

export async function fetchLevelVocabFromApi(
  cefr: CefrLevel,
  existingWords: string[],
  limit = 6
): Promise<VocabCard[]> {
  const config = LEVEL_CONFIG[cefr];
  const topic = config.topics[Math.floor(Math.random() * config.topics.length)];
  const existingSet = new Set(existingWords.map((w) => w.toLowerCase()));

  let candidates: string[] = [];

  try {
    const dmUrl =
      'https://api.datamuse.com/words?ml=' +
      encodeURIComponent(topic) +
      '&max=45';
    const rawList = await fetchJsonWithTimeout<DatamuseWord[]>(dmUrl, 5000);
    candidates = rawList
      .map((item) => item.word.trim().toLowerCase())
      .filter(
        (w) =>
          /^[a-z]+$/.test(w) &&
          w.length >= config.minLen &&
          w.length <= config.maxLen &&
          !existingSet.has(w)
      );
  } catch {
    // Jika Datamuse lambat, gunakan daftar kata seed lalu tetap ambil definisi + audio dari Dictionary API
  }

  // Gabungkan dengan seed cadangan agar selalu punya kandidat segar
  for (const seed of config.fallbackSeeds) {
    if (!existingSet.has(seed) && !candidates.includes(seed)) {
      candidates.push(seed);
    }
  }

  // Acak urutan kandidat
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }

  // Ambil paralel agar cepat (maks ~2 detik untuk 6 kata)
  const batch = candidates.slice(0, limit + 4);
  const results = await Promise.allSettled(
    batch.map((w) => hydrateSingleWord(w, cefr, topic))
  );

  const picked: VocabCard[] = [];
  for (const res of results) {
    if (picked.length >= limit) break;
    if (res.status === 'fulfilled' && res.value) {
      picked.push(res.value);
    }
  }

  if (picked.length === 0) {
    throw new Error('Tidak dapat menghubungi Dictionary API. Cek koneksi internet kamu.');
  }

  return picked;
}
