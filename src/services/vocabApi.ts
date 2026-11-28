import type { CefrLevel, VocabCard } from '../data/vocabData';
import { getServerUrl } from './serverConfig';

// Bank cadangan offline 100% terkurasi (arti & kalimat contoh selalu nyambung)
const CLEAN_FALLBACK_BANK: Record<
  CefrLevel,
  Omit<VocabCard, 'id' | 'cefr' | 'interval' | 'easeFactor' | 'repetitions'>[]
> = {
  A1: [
    { word: 'Apple', ipa: '/ˈæp.əl/', partOfSpeech: 'noun', meaningId: 'Apel (buah)', example: 'I eat a sweet red apple every morning.', tip: 'Pakai "an apple" karena diawali bunyi vokal.', category: 'Food', source: 'starter' },
    { word: 'School', ipa: '/skuːl/', partOfSpeech: 'noun', meaningId: 'Sekolah', example: 'My friends and I arrive at school before seven.', tip: 'Huruf "ch" dibaca keras seperti "k" (skul).', category: 'Education', source: 'starter' },
    { word: 'Water', ipa: '/ˈwɔː.tər/', partOfSpeech: 'noun', meaningId: 'Air minum', example: 'Remember to drink a glass of water right now.', tip: 'Uncountable noun: pakai "a glass of water".', category: 'Daily', source: 'starter' },
    { word: 'Family', ipa: '/ˈfæm.ə.li/', partOfSpeech: 'noun', meaningId: 'Keluarga', example: 'I love spending Sunday evening with my family.', tip: 'Ucapkan natural dalam dua suku kata cepat: "fam-li".', category: 'People', source: 'starter' },
    { word: 'Happy', ipa: '/ˈhæp.i/', partOfSpeech: 'adjective', meaningId: 'Senang / bahagia', example: 'She is very happy with her English progress.', tip: 'Pasangkan dengan to be: "I am happy".', category: 'Feeling', source: 'starter' },
    { word: 'Dawn', ipa: '/dɔːn/', partOfSpeech: 'noun', meaningId: 'Fajar / waktu subuh', example: 'She woke up at dawn to catch the early train.', tip: 'Menunjuk saat matahari mulai terbit di pagi hari.', category: 'Time', source: 'starter' },
  ],
  A2: [
    { word: 'Journey', ipa: '/ˈdʒɜːr.ni/', partOfSpeech: 'noun', meaningId: 'Perjalanan', example: 'Every big skill starts with a simple daily journey.', tip: 'Bisa dipakai untuk perjalanan fisik maupun proses belajar.', category: 'Travel', source: 'starter' },
    { word: 'Weather', ipa: '/ˈweð.ər/', partOfSpeech: 'noun', meaningId: 'Cuaca', example: 'The weather looks bright and cool this morning.', tip: 'Beda ejaan & arti dengan "whether" (apakah).', category: 'Nature', source: 'starter' },
    { word: 'Prepare', ipa: '/prɪˈper/', partOfSpeech: 'verb', meaningId: 'Mempersiapkan', example: 'Let us prepare our notes before the speaking test.', tip: 'Sering diikuti "for": prepare for the meeting.', category: 'Work', source: 'starter' },
    { word: 'Healthy', ipa: '/ˈhel.θi/', partOfSpeech: 'adjective', meaningId: 'Sehat', example: 'Good sleep and exercise keep your body healthy.', tip: 'Kata bendanya adalah "health".', category: 'Health', source: 'starter' },
    { word: 'Borrow', ipa: '/ˈbɑːr.oʊ/', partOfSpeech: 'verb', meaningId: 'Meminjam', example: 'May I borrow your notebook for five minutes?', tip: '"Borrow" = meminjam, "lend" = meminjamkan.', category: 'Daily', source: 'starter' },
    { word: 'Message', ipa: '/ˈmes.ɪdʒ/', partOfSpeech: 'noun', meaningId: 'Pesan', example: 'I sent you a voice message about our homework.', tip: 'Bisa juga dipakai sebagai kata kerja.', category: 'Chat', source: 'starter' },
  ],
  B1: [
    { word: 'Feature', ipa: '/ˈfiː.tʃər/', partOfSpeech: 'noun', meaningId: 'Fitur / keunggulan', example: 'Voice correction is my favorite feature in this app.', tip: 'Sering dipakai saat membahas produk atau aplikasi.', category: 'Tech', source: 'starter' },
    { word: 'Explore', ipa: '/ɪkˈsplɔːr/', partOfSpeech: 'verb', meaningId: 'Menjelajahi', example: 'You can explore five colorful islands on the 3D map.', tip: 'Kata bendanya adalah "exploration".', category: 'Adventure', source: 'starter' },
    { word: 'Achieve', ipa: '/əˈtʃiːv/', partOfSpeech: 'verb', meaningId: 'Mencapai / meraih', example: 'Consistent practice helps you achieve real fluency.', tip: 'Ejaan "i" sebelum "e": a-ch-i-e-ve.', category: 'Growth', source: 'starter' },
    { word: 'Reliable', ipa: '/rɪˈlaɪ.ə.bəl/', partOfSpeech: 'adjective', meaningId: 'Dapat diandalkan', example: 'We need a reliable server for voice feedback.', tip: 'Berasal dari kata kerja "rely".', category: 'Tech', source: 'starter' },
    { word: 'Opinion', ipa: '/əˈpɪn.jən/', partOfSpeech: 'noun', meaningId: 'Pendapat / opini', example: 'In my opinion, daily speaking drills work best.', tip: 'Gunakan frasa "In my opinion..." untuk berpendapat.', category: 'Discussion', source: 'starter' },
    { word: 'Balance', ipa: '/ˈbæl.əns/', partOfSpeech: 'noun', meaningId: 'Keseimbangan', example: 'Find a healthy balance between coding and resting.', tip: 'Bisa dipakai sebagai kata benda maupun kerja.', category: 'Lifestyle', source: 'starter' },
  ],
  'B1+': [
    { word: 'Clarify', ipa: '/ˈklær.ə.faɪ/', partOfSpeech: 'verb', meaningId: 'Memperjelas / mengklarifikasi', example: 'Could you clarify the second step of the plan?', tip: 'Ungkapan sopan dan profesional saat bertanya.', category: 'Speaking', source: 'starter' },
    { word: 'Feedback', ipa: '/ˈfiːd.bæk/', partOfSpeech: 'noun', meaningId: 'Masukan / umpan balik', example: 'Clear feedback helps you fix grammar faster.', tip: 'Uncountable noun: pakai "some feedback".', category: 'Growth', source: 'starter' },
    { word: 'Strategy', ipa: '/ˈstræt.ə.dʒi/', partOfSpeech: 'noun', meaningId: 'Strategi', example: 'Our strategy focuses on active speaking every day.', tip: 'Bentuk jamak: "strategies".', category: 'Planning', source: 'starter' },
    { word: 'Confident', ipa: '/ˈkɑːn.fɪ.dənt/', partOfSpeech: 'adjective', meaningId: 'Percaya diri', example: 'He felt much more confident after practicing aloud.', tip: 'Kata bendanya adalah "confidence".', category: 'Speaking', source: 'starter' },
    { word: 'Persuade', ipa: '/pərˈsweɪd/', partOfSpeech: 'verb', meaningId: 'Meyakinkan', example: 'A working demo will persuade everyone immediately.', tip: 'Pola: persuade + orang + to + V1.', category: 'Debate', source: 'starter' },
    { word: 'Insight', ipa: '/ˈɪn.saɪt/', partOfSpeech: 'noun', meaningId: 'Wawasan mendalam', example: 'User testing gave us a clear insight into the bug.', tip: 'Sering dipasangkan dengan "valuable" atau "fresh".', category: 'Analysis', source: 'starter' },
  ],
  B2: [
    { word: 'Evidence', ipa: '/ˈev.ɪ.dəns/', partOfSpeech: 'noun', meaningId: 'Bukti nyata', example: 'Always look at the evidence before making a claim.', tip: 'Uncountable noun: pakai "a piece of evidence".', category: 'Logic', source: 'starter' },
    { word: 'Coherent', ipa: '/koʊˈhɪr.ənt/', partOfSpeech: 'adjective', meaningId: 'Runtut & masuk akal', example: 'She delivered a coherent explanation in under two minutes.', tip: 'Lawan katanya: "incoherent".', category: 'Reasoning', source: 'starter' },
    { word: 'Evaluate', ipa: '/ɪˈvæl.ju.eɪt/', partOfSpeech: 'verb', meaningId: 'Mengevaluasi / menilai', example: 'The coach evaluates both accuracy and natural phrasing.', tip: 'Kata bendanya adalah "evaluation".', category: 'Analysis', source: 'starter' },
    { word: 'Resilient', ipa: '/rɪˈzɪl.jənt/', partOfSpeech: 'adjective', meaningId: 'Tangguh / cepat bangkit', example: 'Resilient learners treat mistakes as stepping stones.', tip: 'Kata bendanya: "resilience".', category: 'Mindset', source: 'starter' },
    { word: 'Hypothesis', ipa: '/haɪˈpɑː.θə.sɪs/', partOfSpeech: 'noun', meaningId: 'Hipotesis / dugaan awal', example: 'We verified our hypothesis by checking the audio logs.', tip: 'Bentuk jamak: "hypotheses".', category: 'Logic', source: 'starter' },
    { word: 'Nuance', ipa: '/ˈnuː.ɑːns/', partOfSpeech: 'noun', meaningId: 'Nuansa makna halus', example: 'Noticing small nuances makes your English sound fluent.', tip: 'Kosa kata tingkat lanjut untuk diskusi mendalam.', category: 'Fluency', source: 'starter' },
  ],
};

async function fetchJsonWithTimeout<T>(
  url: string,
  init?: RequestInit,
  ms = 8000
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) throw new Error('HTTP ' + String(res.status));
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function lookupSingleWordFromApi(
  query: string,
  cefr: CefrLevel
): Promise<VocabCard> {
  const clean = query.trim().toLowerCase();
  if (!/^[a-z -]{2,32}$/.test(clean)) {
    throw new Error('Masukkan kata bahasa Inggris yang valid.');
  }

  // 1. Prioritaskan backend mandiri kita (AI / Google Translate bersih)
  try {
    const data = await fetchJsonWithTimeout<{ card?: VocabCard }>(
      getServerUrl() + '/api/vocab/lookup',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word: clean, cefr }),
      },
      7500
    );
    if (data.card?.word && data.card?.meaningId) {
      return data.card;
    }
  } catch {
    // Fallback jika server lokal belum berjalan
  }

  // 2. Fallback langsung ke kamus + Google Translate gtx (tanpa MyMemory!)
  interface DictEntry {
    phonetic?: string;
    phonetics?: { text?: string; audio?: string }[];
    meanings?: {
      partOfSpeech?: string;
      definitions?: { definition?: string; example?: string }[];
    }[];
  }

  const entries = await fetchJsonWithTimeout<DictEntry[]>(
    'https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(clean),
    undefined,
    5500
  );
  const entry = entries[0];
  const meaning = entry?.meanings?.[0];
  const primaryDef = meaning?.definitions?.[0];
  if (!primaryDef?.definition) {
    throw new Error('Kata "' + clean + '" tidak ditemukan di kamus.');
  }

  let meaningId = primaryDef.definition.slice(0, 65);
  try {
    const gtx = await fetchJsonWithTimeout<unknown[]>(
      'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=id&dt=t&q=' +
        encodeURIComponent(clean),
      undefined,
      4500
    );
    if (Array.isArray(gtx?.[0])) {
      const joined = (gtx[0] as [string][]).map((c) => c?.[0] || '').join('').trim();
      if (joined && joined.length <= 60) meaningId = joined;
    }
  } catch {
    // Gunakan definisi singkat bahasa Inggris jika offline/blocked
  }

  const ipa =
    entry.phonetic ||
    entry.phonetics?.find((p) => Boolean(p.text))?.text ||
    '/' + clean + '/';
  const audioUrl = entry.phonetics?.find((p) => p.audio && p.audio.length > 0)?.audio;

  return {
    id: 'dict-' + clean.replace(/\s+/g, '-') + '-' + Date.now().toString(36),
    word: clean.charAt(0).toUpperCase() + clean.slice(1),
    cefr,
    ipa,
    partOfSpeech: meaning?.partOfSpeech || 'word',
    meaningId,
    example:
      primaryDef.example ||
      'I am learning how to use "' + clean + '" in a clear sentence.',
    tip: 'Dengarkan pelafalannya lalu ulangi dengan lantang.',
    category: 'Kamus',
    audioUrl,
    source: 'api',
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
  };
}

export async function fetchLevelVocabFromApi(
  cefr: CefrLevel,
  existingWords: string[],
  limit = 6
): Promise<VocabCard[]> {
  // 1. Ambil dari backend mandiri kita dulu (AI / terkurasi)
  try {
    const data = await fetchJsonWithTimeout<{ cards?: VocabCard[] }>(
      getServerUrl() + '/api/vocab/generate',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cefr, existingWords, limit }),
      },
      8500
    );
    if (Array.isArray(data.cards) && data.cards.length > 0) {
      return data.cards;
    }
  } catch {
    // Fallback bersih offline jika server belum aktif
  }

  const existingSet = new Set(existingWords.map((w) => w.toLowerCase()));
  const pool = (CLEAN_FALLBACK_BANK[cefr] || CLEAN_FALLBACK_BANK.A1).filter(
    (item) => !existingSet.has(item.word.toLowerCase())
  );

  if (pool.length === 0) {
    throw new Error('Semua kosakata paket ini sudah dimuat. Coba cari kata baru di kolom pencarian.');
  }

  return pool.slice(0, limit).map((item) => ({
    ...item,
    id: 'clean-' + cefr.toLowerCase() + '-' + item.word.toLowerCase() + '-' + Date.now().toString(36),
    cefr,
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
  }));
}
