export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B1+' | 'B2';
export type VoiceId = 'rachel' | 'adam' | 'charlotte' | 'josh';

export interface JourneyNode {
  id: number;
  cefr: CefrLevel;
  title: string;
  subtitle: string;
  biomeName: string;
  accentHex: string;
  islandHex: string;
  xpReward: number;
  position: [number, number, number];
  requirements: {
    vocabNeeded: number;
    moduleId: string;
    minDrillScore: number;
    needListening?: boolean;
    needSpeaking?: boolean;
  };
}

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
  interval: number;
  easeFactor: number;
  repetitions: number;
}

export interface GrammarQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GrammarModule {
  id: string;
  cefr: CefrLevel;
  title: string;
  formula: string;
  quickTip: string;
  xpReward: number;
  questions: GrammarQuestion[];
}

export interface ListeningTrack {
  id: string;
  cefr: CefrLevel;
  title: string;
  scene: string;
  lines: { speaker: string; voice: VoiceId; text: string }[];
  glossary: { word: string; ipa: string; meaningId: string; example: string }[];
}

export interface SpeakingPrompt {
  id: string;
  cefr: CefrLevel;
  context: string;
  sentence: string;
  translationId: string;
}

export const VOICE_OPTIONS: { id: VoiceId; name: string; accent: string; lang: string }[] = [
  { id: 'rachel', name: 'Rachel', accent: 'US Wanita', lang: 'en-US' },
  { id: 'adam', name: 'Adam', accent: 'US Pria', lang: 'en-US' },
  { id: 'charlotte', name: 'Charlotte', accent: 'UK Wanita', lang: 'en-GB' },
  { id: 'josh', name: 'Josh', accent: 'AU Pria', lang: 'en-AU' },
];

export const JOURNEY_NODES: JourneyNode[] = [
  {
    id: 1,
    cefr: 'A1',
    title: 'Everyday Foundations',
    subtitle: 'Kosakata dasar, to be (am/is/are), & kalimat perkenalan pemula',
    biomeName: 'Emerald Meadow',
    accentHex: '#10B981',
    islandHex: '#34D399',
    xpReward: 50,
    position: [-2.6, 0, 2.2],
    requirements: { vocabNeeded: 4, moduleId: 'a1-foundations', minDrillScore: 80 },
  },
  {
    id: 2,
    cefr: 'A2',
    title: 'Tenses Camp',
    subtitle: 'Present simple, past simple, dan cerita aktivitas harian',
    biomeName: 'Amber Camp',
    accentHex: '#F59E0B',
    islandHex: '#FBBF24',
    xpReward: 70,
    position: [2.2, 0.2, 1.3],
    requirements: { vocabNeeded: 4, moduleId: 'a2-tenses', minDrillScore: 80 },
  },
  {
    id: 3,
    cefr: 'B1',
    title: 'Listening Harbor',
    subtitle: 'Dialog aktif, opini sehari-hari, dan pemahaman audio',
    biomeName: 'Azure Harbor',
    accentHex: '#0EA5E9',
    islandHex: '#38BDF8',
    xpReward: 90,
    position: [-1.8, 0.4, -0.8],
    requirements: {
      vocabNeeded: 4,
      moduleId: 'b1-active',
      minDrillScore: 80,
      needListening: true,
    },
  },
  {
    id: 4,
    cefr: 'B1+',
    title: 'Speaking Peak',
    subtitle: 'Presentasi percaya diri, wawancara, & koreksi AI Coach',
    biomeName: 'Violet Peak',
    accentHex: '#7C3AED',
    islandHex: '#A78BFA',
    xpReward: 110,
    position: [2.1, 0.65, -2.1],
    requirements: {
      vocabNeeded: 4,
      moduleId: 'b1plus-speaking',
      minDrillScore: 80,
      needSpeaking: true,
    },
  },
  {
    id: 5,
    cefr: 'B2',
    title: 'Fluency Citadel',
    subtitle: 'Argumen runtut, nuansa bahasa, & debat tingkat lanjut',
    biomeName: 'Golden Citadel',
    accentHex: '#EC4899',
    islandHex: '#F472B6',
    xpReward: 150,
    position: [0, 0.9, -4.0],
    requirements: {
      vocabNeeded: 4,
      moduleId: 'b2-fluency',
      minDrillScore: 80,
      needListening: true,
      needSpeaking: true,
    },
  },
];

export const INITIAL_VOCAB_DECK: VocabCard[] = [
  { id: 'v-a1-1', word: 'Morning', cefr: 'A1', ipa: '/ˈmɔːr.nɪŋ/', partOfSpeech: 'noun', meaningId: 'Pagi hari', example: 'Good morning! Are you ready to learn today?', tip: 'Dipakai untuk menyapa sejak bangun tidur hingga jam 12 siang.', category: 'Basics', interval: 1, easeFactor: 2.5, repetitions: 0 },
  { id: 'v-a1-2', word: 'Friend', cefr: 'A1', ipa: '/frend/', partOfSpeech: 'noun', meaningId: 'Teman', example: 'My best friend helps me practice speaking every day.', tip: 'Huruf "i" tidak diucapkan, langsung baca "frend".', category: 'People', interval: 1, easeFactor: 2.5, repetitions: 0 },
  { id: 'v-a1-3', word: 'Apple', cefr: 'A1', ipa: '/ˈæp.əl/', partOfSpeech: 'noun', meaningId: 'Apel (buah)', example: 'I eat a fresh red apple before school.', tip: 'Pakai "an apple" karena diawali bunyi vokal.', category: 'Food', interval: 1, easeFactor: 2.5, repetitions: 0 },
  { id: 'v-a1-4', word: 'School', cefr: 'A1', ipa: '/skuːl/', partOfSpeech: 'noun', meaningId: 'Sekolah', example: 'We build mobile apps together at school.', tip: 'Huruf "ch" pada school dibaca keras seperti "k".', category: 'Education', interval: 1, easeFactor: 2.5, repetitions: 0 },
  { id: 'v-a2-1', word: 'Journey', cefr: 'A2', ipa: '/ˈdʒɜːr.ni/', partOfSpeech: 'noun', meaningId: 'Perjalanan', example: 'Learning English is an exciting daily journey.', tip: 'Cocok untuk perjalanan fisik maupun proses belajar.', category: 'Travel', interval: 1, easeFactor: 2.5, repetitions: 0 },
  { id: 'v-a2-2', word: 'Prepare', cefr: 'A2', ipa: '/prɪˈper/', partOfSpeech: 'verb', meaningId: 'Mempersiapkan', example: 'Let us prepare our demo before the presentation.', tip: 'Sering diikuti "for": prepare for the test.', category: 'Work', interval: 1, easeFactor: 2.5, repetitions: 0 },
  { id: 'v-b1-1', word: 'Feature', cefr: 'B1', ipa: '/ˈfiː.tʃər/', partOfSpeech: 'noun', meaningId: 'Fitur / keunggulan', example: 'AI voice feedback is the best feature in Aren.', tip: 'Sering dipakai di dunia teknologi dan produk.', category: 'Tech', interval: 1, easeFactor: 2.5, repetitions: 0 },
  { id: 'v-b1-2', word: 'Reliable', cefr: 'B1', ipa: '/rɪˈlaɪ.ə.bəl/', partOfSpeech: 'adjective', meaningId: 'Dapat diandalkan', example: 'We built a reliable app that runs smoothly on Android.', tip: 'Berasal dari kata kerja "rely" (mengandalkan).', category: 'Tech', interval: 1, easeFactor: 2.5, repetitions: 0 },
  { id: 'v-b1p-1', word: 'Clarify', cefr: 'B1+', ipa: '/ˈklær.ə.faɪ/', partOfSpeech: 'verb', meaningId: 'Memperjelas', example: 'Could you clarify how the scoring system works?', tip: 'Sopan dipakai saat tanya jawab atau rapat.', category: 'Speaking', interval: 1, easeFactor: 2.5, repetitions: 0 },
  { id: 'v-b2-1', word: 'Coherent', cefr: 'B2', ipa: '/koʊˈhɪr.ənt/', partOfSpeech: 'adjective', meaningId: 'Runtut & masuk akal', example: 'Present your ideas in a clear and coherent order.', tip: 'Lawan katanya adalah "incoherent".', category: 'Logic', interval: 1, easeFactor: 2.5, repetitions: 0 },
];

export const GRAMMAR_MODULES: GrammarModule[] = [
  {
    id: 'a1-foundations',
    cefr: 'A1',
    title: 'Everyday Foundations',
    formula: 'I am | You / We / They are | He / She / It is',
    quickTip: 'Pasangkan subjek dengan to be yang tepat sebelum kata sifat atau benda.',
    xpReward: 40,
    questions: [
      { id: 'q-a1-1', prompt: 'Good morning! My friend and I ___ ready to learn English.', options: ['am', 'is', 'are', 'be'], correctIndex: 2, explanation: '"My friend and I" berjumlah dua orang (We), jadi memakai "are".' },
      { id: 'q-a1-2', prompt: 'She ___ very happy with her new Android app.', options: ['am', 'is', 'are', 'were'], correctIndex: 1, explanation: 'Subjek tunggal "She" selalu berpasangan dengan "is" di masa sekarang.' },
      { id: 'q-a1-3', prompt: 'I always eat ___ apple before heading to school.', options: ['a', 'an', 'the', 'are'], correctIndex: 1, explanation: 'Kata "apple" diawali bunyi vokal /æ/, sehingga memakai "an".' },
    ],
  },
  {
    id: 'a2-tenses',
    cefr: 'A2',
    title: 'Tenses Camp',
    formula: 'Past Simple: Subject + V2 (went, built, studied)',
    quickTip: 'Jika ada keterangan lampau (yesterday, last night), pakai kata kerja bentuk ke-2.',
    xpReward: 50,
    questions: [
      { id: 'q-a2-1', prompt: 'Yesterday, we ___ our English project until midnight.', options: ['finish', 'finished', 'finishing', 'finishes'], correctIndex: 1, explanation: 'Kata "Yesterday" menandakan masa lampau, sehingga memakai V2 "finished".' },
      { id: 'q-a2-2', prompt: 'Did you ___ the audio practice this morning?', options: ['try', 'tried', 'trying', 'tries'], correctIndex: 0, explanation: 'Setelah kata bantu "Did", kata kerja selalu kembali ke V1 ("try").' },
      { id: 'q-a2-3', prompt: 'He ___ to school by motorbike every weekday.', options: ['go', 'went', 'goes', 'going'], correctIndex: 2, explanation: 'Rutinitas ("every weekday") dengan subjek "He" memakai V1+es ("goes").' },
    ],
  },
  {
    id: 'b1-active',
    cefr: 'B1',
    title: 'Active Connectors',
    formula: 'Although + clause | Because + clause | However, + clause',
    quickTip: 'Gunakan kata hubung agar kalimat bahasa Inggrismu terdengar mengalir alami.',
    xpReward: 60,
    questions: [
      { id: 'q-b1-1', prompt: '___ the map is 3D, the app still runs smoothly on mobile.', options: ['Because', 'Although', 'During', 'Unless'], correctIndex: 1, explanation: '"Although" dipakai untuk menghubungkan dua hal yang kontras (meskipun).' },
      { id: 'q-b1-2', prompt: 'If you practice aloud daily, your confidence ___ grow fast.', options: ['will', 'was', 'did', 'has'], correctIndex: 0, explanation: 'Conditional Type 1 (If + Present Simple, S + will + V1).' },
      { id: 'q-b1-3', prompt: 'I have been learning React Native ___ last month.', options: ['for', 'since', 'at', 'from'], correctIndex: 1, explanation: '"Since" diikuti titik awal waktu ("last month"), sedangkan "for" diikuti durasi.' },
    ],
  },
  {
    id: 'b1plus-speaking',
    cefr: 'B1+',
    title: 'Polite & Professional',
    formula: 'Could you + V1...? | I would appreciate it if...',
    quickTip: 'Gunakan modal "could" atau "would" agar permintaan terdengar sopan dan dewasa.',
    xpReward: 70,
    questions: [
      { id: 'q-b1p-1', prompt: 'Could you please ___ how this feature solves the problem?', options: ['clarifying', 'clarified', 'clarify', 'to clarify'], correctIndex: 2, explanation: 'Setelah modal "Could you...", kata kerja selalu berbentuk dasar V1 ("clarify").' },
      { id: 'q-b1p-2', prompt: 'We need to gather ___ before launching the final version.', options: ['a feedback', 'some feedback', 'many feedbacks', 'few feedback'], correctIndex: 1, explanation: '"Feedback" adalah uncountable noun, jadi memakai "some feedback".' },
      { id: 'q-b1p-3', prompt: 'Not only is the design clean, ___ it is also very fast.', options: ['and', 'but', 'so', 'or'], correctIndex: 1, explanation: 'Pasangan baku struktur "Not only..." adalah "but also...".' },
    ],
  },
  {
    id: 'b2-fluency',
    cefr: 'B2',
    title: 'Fluency Precision',
    formula: 'Had + S + V3, S + would have + V3',
    quickTip: 'Kuasai pengandaian lampau & kolokasi tepat untuk diskusi tingkat lanjut.',
    xpReward: 85,
    questions: [
      { id: 'q-b2-1', prompt: 'Had we tested earlier, we ___ caught that bug immediately.', options: ['will have', 'would have', 'had', 'have'], correctIndex: 1, explanation: 'Inversi Conditional Type 3 berpasangan dengan "would have + V3".' },
      { id: 'q-b2-2', prompt: 'Her explanation was so ___ that every judge nodded in agreement.', options: ['coherent', 'coherence', 'coherently', 'cohere'], correctIndex: 0, explanation: 'Setelah "was so...", dibutuhkan kata sifat (adjective) "coherent".' },
      { id: 'q-b2-3', prompt: 'We must evaluate the ___ before drawing any final conclusions.', options: ['evidences', 'evidence', 'an evidence', 'evident'], correctIndex: 1, explanation: '"Evidence" adalah uncountable noun sehingga tidak ditambah -s.' },
    ],
  },
];

export const LISTENING_TRACKS: ListeningTrack[] = [
  {
    id: 'track-launch',
    cefr: 'B1',
    title: 'Coffee Shop App Launch',
    scene: 'Two indie developers reviewing their new mobile UI',
    lines: [
      { speaker: 'Maya', voice: 'rachel', text: 'Hey, your new prototype looks vibrant and super responsive on Android.' },
      { speaker: 'Aren', voice: 'adam', text: 'Thanks! I moved the screens to React Native so every animation stays smooth.' },
      { speaker: 'Maya', voice: 'rachel', text: 'That interactive map is brilliant. Users will stay consistent with their daily streak.' },
    ],
    glossary: [
      { word: 'prototype', ipa: '/ˈproʊ.tə.taɪp/', meaningId: 'Purwarupa / versi uji coba awal', example: 'We tested our mobile prototype with ten classmates.' },
      { word: 'vibrant', ipa: '/ˈvaɪ.brənt/', meaningId: 'Cerah, hidup, dan penuh energi', example: 'The app uses a vibrant color palette.' },
      { word: 'consistent', ipa: '/kənˈsɪs.tənt/', meaningId: 'Konsisten / terus terjaga', example: 'Stay consistent for fifteen minutes every day.' },
    ],
  },
  {
    id: 'track-mystery',
    cefr: 'B1+',
    title: 'The Missing USB Mystery',
    scene: 'Checking clues in the coding lab before a competition',
    lines: [
      { speaker: 'Inspector', voice: 'charlotte', text: 'Let us examine the evidence carefully before accusing anyone.' },
      { speaker: 'Aren', voice: 'adam', text: 'Good idea. We backed up the source code on GitHub ten minutes ago anyway.' },
      { speaker: 'Inspector', voice: 'charlotte', text: 'Smart move! A resilient team always prepares a backup strategy.' },
    ],
    glossary: [
      { word: 'evidence', ipa: '/ˈev.ɪ.dəns/', meaningId: 'Bukti nyata', example: 'Always check the evidence before deciding.' },
      { word: 'resilient', ipa: '/rɪˈzɪl.jənt/', meaningId: 'Tangguh / cepat bangkit', example: 'A resilient developer learns from every error.' },
      { word: 'strategy', ipa: '/ˈstræt.ə.dʒi/', meaningId: 'Strategi / rencana matang', example: 'Our backup strategy saved the presentation.' },
    ],
  },
];

export const SPEAKING_PROMPTS: SpeakingPrompt[] = [
  { id: 'sp-1', cefr: 'A1', context: 'Perkenalan Singkat', sentence: 'Hello, my name is Panji and I love building mobile apps.', translationId: 'Halo, namaku Panji dan aku suka membuat aplikasi mobile.' },
  { id: 'sp-2', cefr: 'A2', context: 'Aktivitas Harian', sentence: 'I practice English for fifteen minutes every morning before school.', translationId: 'Aku berlatih bahasa Inggris selama 15 menit setiap pagi sebelum sekolah.' },
  { id: 'sp-3', cefr: 'B1', context: 'Presentasi Produk', sentence: 'Our app combines a three D map with instant voice feedback.', translationId: 'Aplikasi kami menggabungkan peta 3D dengan umpan balik suara instan.' },
  { id: 'sp-4', cefr: 'B1+', context: 'Wawancara & Diskusi', sentence: 'Could you clarify which feature matters most to our users?', translationId: 'Bisakah kamu memperjelas fitur mana yang paling penting bagi pengguna kita?' },
];
