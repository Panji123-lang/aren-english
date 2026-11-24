export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B1+' | 'B2';

export interface VocabCard {
  id: string;
  word: string;
  cefr: CefrLevel;
  ipa: string;
  partOfSpeech: string;
  meaningId: string;
  example: string;
  tip: string;
  category: string;
  audioUrl?: string;
  source?: 'api' | 'starter';
  interval: number;
  easeFactor: number;
  repetitions: number;
}

export const INITIAL_VOCAB_DECK: VocabCard[] = [
  {
    id: 'a1-1',
    word: 'Morning',
    cefr: 'A1',
    ipa: '/ˈmɔːr.nɪŋ/',
    partOfSpeech: 'noun',
    meaningId: 'Pagi hari',
    example: 'Good morning! Are you ready to learn English today?',
    tip: 'Sapaan paling dasar saat memulai percakapan sebelum siang.',
    category: 'Basics',
    source: 'starter',
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
  },
  {
    id: 'a1-2',
    word: 'Friend',
    cefr: 'A1',
    ipa: '/frend/',
    partOfSpeech: 'noun',
    meaningId: 'Teman / sahabat',
    example: 'My friend helps me practice speaking every afternoon.',
    tip: 'Perhatikan ejaan i-e (fr-i-e-nd), dibaca singkat "frend".',
    category: 'People',
    source: 'starter',
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
  },
  {
    id: 'a1-3',
    word: 'Always',
    cefr: 'A1',
    ipa: '/ˈɔːl.weɪz/',
    partOfSpeech: 'adverb',
    meaningId: 'Selalu / setiap saat',
    example: 'I always review four new words before sleeping.',
    tip: 'Penanda kuat untuk kalimat Present Simple (kebiasaan).',
    category: 'Routine',
    source: 'starter',
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
  },
  {
    id: 'a1-4',
    word: 'Learn',
    cefr: 'A1',
    ipa: '/lɜːrn/',
    partOfSpeech: 'verb',
    meaningId: 'Belajar / mempelajari',
    example: 'We learn faster when we practice a little every day.',
    tip: 'Bedakan: "learn" (mempelajari keterampilan) vs "study" (belajar teori/buku).',
    category: 'Action',
    source: 'starter',
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
  },
  {
    id: 'a2-1',
    word: 'Improve',
    cefr: 'A2',
    ipa: '/ɪmˈpruːv/',
    partOfSpeech: 'verb',
    meaningId: 'Meningkatkan / membaik',
    example: 'Daily listening drills will improve your accent quickly.',
    tip: 'Bisa dipakai untuk skill, aplikasi, atau performa.',
    category: 'Growth',
    source: 'starter',
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
  },
  {
    id: 'a2-2',
    word: 'Schedule',
    cefr: 'A2',
    ipa: '/ˈskedʒ.uːl/',
    partOfSpeech: 'noun',
    meaningId: 'Jadwal kegiatan',
    example: 'I set a fifteen-minute study schedule after school.',
    tip: 'Aksen US dibaca "ske-jul", aksen UK dibaca "she-dyul".',
    category: 'Routine',
    source: 'starter',
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
  },
  {
    id: 'b1-1',
    word: 'Collaborate',
    cefr: 'B1',
    ipa: '/kəˈlæb.ə.reɪt/',
    partOfSpeech: 'verb',
    meaningId: 'Bekerja sama dalam tim',
    example: 'Developers collaborate using Git and clean pull requests.',
    tip: 'Co (bersama) + labor (bekerja).',
    category: 'Workplace',
    source: 'starter',
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
  },
  {
    id: 'b1p-1',
    word: 'Articulate',
    cefr: 'B1+',
    ipa: '/ɑːrˈtɪk.jə.lət/',
    partOfSpeech: 'adjective',
    meaningId: 'Fasih dan jelas saat menyampaikan ide',
    example: 'She is very articulate when presenting her app design.',
    tip: 'Kata pujian profesional saat interview kerja.',
    category: 'Speaking',
    source: 'starter',
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
  },
  {
    id: 'b2-1',
    word: 'Deduce',
    cefr: 'B2',
    ipa: '/dɪˈduːs/',
    partOfSpeech: 'verb',
    meaningId: 'Menyimpulkan secara logis dari bukti',
    example: 'From the error logs, he deduced the root cause in minutes.',
    tip: 'Kata khas detektif dan debugging berbasis bukti.',
    category: 'Reasoning',
    source: 'starter',
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
  },
];

export interface SpeakingPrompt {
  id: string;
  cefr: CefrLevel;
  context: string;
  sentence: string;
  translationId: string;
}

export const SPEAKING_PROMPTS: SpeakingPrompt[] = [
  {
    id: 'sp-1',
    cefr: 'A1',
    context: 'Beginner Greeting',
    sentence: 'Good morning, I always learn new English words with my friend.',
    translationId: 'Selamat pagi, aku selalu belajar kata bahasa Inggris baru bersama temanku.',
  },
  {
    id: 'sp-2',
    cefr: 'A2',
    context: 'Daily Standup',
    sentence: 'I am building an interactive English app on my laptop today.',
    translationId: 'Aku sedang membangun aplikasi bahasa Inggris interaktif di laptopku hari ini.',
  },
  {
    id: 'sp-3',
    cefr: 'B1',
    context: 'Problem Solving',
    sentence: 'Let us test the new feature before we release the final update.',
    translationId: 'Mari kita uji fitur barunya sebelum merilis pembaruan akhir.',
  },
  {
    id: 'sp-4',
    cefr: 'B1+',
    context: 'Observation',
    sentence: 'Every small clue tells a clear story if you pay close attention.',
    translationId: 'Setiap petunjuk kecil menceritakan kisah yang jelas jika kamu memperhatikan dengan saksama.',
  },
  {
    id: 'sp-5',
    cefr: 'B2',
    context: 'Interview Ready',
    sentence: 'I enjoy turning complex problems into clean and playful user experiences.',
    translationId: 'Aku suka mengubah masalah rumit menjadi pengalaman pengguna yang rapi dan menyenangkan.',
  },
];
