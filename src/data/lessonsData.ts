import type { CefrLevel } from './vocabData';

export type GrammarQuestion =
  | {
      id: string;
      kind: 'choice';
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }
  | {
      id: string;
      kind: 'builder';
      prompt: string;
      hintId: string;
      words: string[];
      answer: string[];
      explanation: string;
    };

export interface GrammarModule {
  id: string;
  title: string;
  cefr: CefrLevel;
  accentBg: string;
  accentBorder: string;
  badgeClass: string;
  formula: string;
  quickTip: string;
  xpReward: number;
  questions: GrammarQuestion[];
}

export const GRAMMAR_MODULES: GrammarModule[] = [
  {
    id: 'a1-foundations',
    title: 'Everyday Foundations',
    cefr: 'A1',
    accentBg: 'bg-emerald-50',
    accentBorder: 'border-emerald-300',
    badgeClass: 'bg-emerald-500 text-white',
    formula: 'I am  |  You / We / They are  |  He / She / It is',
    quickTip: 'Kunci pemula: pasangkan subjek dengan to be yang benar dan pakai a/an sebelum kata benda tunggal.',
    xpReward: 40,
    questions: [
      {
        id: 'a1-q1',
        kind: 'choice',
        prompt: 'Good morning! My friend and I ___ ready to learn English.',
        options: ['am', 'is', 'are', 'be'],
        correctIndex: 2,
        explanation: '"My friend and I" berjumlah dua orang (jamak = We), jadi wajib pakai "are".',
      },
      {
        id: 'a1-q2',
        kind: 'builder',
        prompt: 'Susun kalimat perkenalan pemula ini:',
        hintId: 'Aku selalu belajar bahasa Inggris setiap pagi.',
        words: ['English', 'always', 'every', 'I', 'morning', 'learn'],
        answer: ['I', 'always', 'learn', 'English', 'every', 'morning'],
        explanation: 'Urutan dasar bahasa Inggris: Subjek (I) + Adverb (always) + Kata Kerja (learn) + Objek + Waktu.',
      },
      {
        id: 'a1-q3',
        kind: 'choice',
        prompt: 'She ___ a helpful student in our software engineering class.',
        options: ['am', 'is', 'are', 'were'],
        correctIndex: 1,
        explanation: 'Subjek tunggal "She" di waktu sekarang memakai "is".',
      },
    ],
  },
  {
    id: 'tenses-camp',
    title: 'Tenses Camp',
    cefr: 'A2',
    accentBg: 'bg-orange-50',
    accentBorder: 'border-orange-300',
    badgeClass: 'bg-orange-500 text-white',
    formula: 'Present Simple (habit) vs Present Continuous (right now)',
    quickTip: 'Pakai V1/V-s untuk rutinitas; pakai am/is/are + V-ing untuk aksi yang sedang berlangsung sekarang.',
    xpReward: 55,
    questions: [
      {
        id: 'tc-1',
        kind: 'choice',
        prompt: 'Listen! Someone ___ the piano in the next room.',
        options: ['plays', 'is playing', 'played', 'play'],
        correctIndex: 1,
        explanation: 'Kata "Listen!" menandakan aksi terjadi saat ini -> Present Continuous (is playing).',
      },
      {
        id: 'tc-2',
        kind: 'builder',
        prompt: 'Susun kalimat Present Continuous yang tepat:',
        hintId: 'Aku sedang membangun aplikasi bahasa Inggris sekarang.',
        words: ['building', 'right', 'am', 'an', 'now', 'English', 'I', 'app'],
        answer: ['I', 'am', 'building', 'an', 'English', 'app', 'right', 'now'],
        explanation: 'Pola Present Continuous: Subject (I) + am + V-ing (building) + object + waktu.',
      },
      {
        id: 'tc-3',
        kind: 'choice',
        prompt: 'Yesterday we ___ the entire 3D map before sunset.',
        options: ['finish', 'are finishing', 'finished', 'finishes'],
        correctIndex: 2,
        explanation: 'Penanda waktu lampau "Yesterday" mewajibkan Past Simple (finished).',
      },
    ],
  },
  {
    id: 'passive-voice',
    title: 'Active vs Passive Voice',
    cefr: 'B1',
    accentBg: 'bg-cyan-50',
    accentBorder: 'border-cyan-300',
    badgeClass: 'bg-cyan-500 text-white',
    formula: 'Passive = Subject + was / were + V3 (Past Participle)',
    quickTip: 'Gunakan "was" untuk subjek tunggal (I/he/she/it) dan "were" untuk jamak (you/we/they).',
    xpReward: 65,
    questions: [
      {
        id: 'pv-1',
        kind: 'choice',
        prompt: 'The secret files ___ locked inside the vault last night.',
        options: ['was', 'were', 'is', 'are'],
        correctIndex: 1,
        explanation: '"The secret files" jamak + waktu lampau "last night" -> pakai "were".',
      },
      {
        id: 'pv-2',
        kind: 'builder',
        prompt: 'Susun kalimat Passive Voice lampau ini:',
        hintId: 'Aplikasi ini dibuat oleh sebuah tim kreatif.',
        words: ['created', 'by', 'This', 'creative', 'app', 'was', 'a', 'team'],
        answer: ['This', 'app', 'was', 'created', 'by', 'a', 'creative', 'team'],
        explanation: 'Subjek tunggal "This app" berpasangan dengan "was" + V3 "created".',
      },
      {
        id: 'pv-3',
        kind: 'choice',
        prompt: 'New vocabulary cards ___ added to your deck automatically.',
        options: ['is', 'was', 'are', 'be'],
        correctIndex: 2,
        explanation: '"New vocabulary cards" jamak dalam fakta sistem (Present Passive) -> "are added".',
      },
    ],
  },
  {
    id: 'conditionals',
    title: 'Smart Conditionals',
    cefr: 'B2',
    accentBg: 'bg-violet-50',
    accentBorder: 'border-violet-300',
    badgeClass: 'bg-violet-600 text-white',
    formula: 'Type 1: If + Present, will + V1  |  Type 2: If + Past, would + V1',
    quickTip: 'Type 1 untuk kemungkinan nyata di masa depan; Type 2 untuk pengandaian imajinatif sekarang.',
    xpReward: 80,
    questions: [
      {
        id: 'cd-1',
        kind: 'choice',
        prompt: 'If you practice ten minutes every day, your fluency ___ quickly.',
        options: ['improved', 'will improve', 'would improved', 'improving'],
        correctIndex: 1,
        explanation: 'Conditional Type 1: If + Present Simple dipasangkan dengan "will + V1".',
      },
      {
        id: 'cd-2',
        kind: 'builder',
        prompt: 'Susun kalimat Conditional Type 2:',
        hintId: 'Jika aku melihat petunjuknya, aku akan memecahkan kasus itu.',
        words: ['solve', 'If', 'would', 'I', 'the', 'clue,', 'saw', 'it', 'I'],
        answer: ['If', 'I', 'saw', 'the', 'clue,', 'I', 'would', 'solve', 'it'],
        explanation: 'Conditional Type 2 memakai Past Simple (saw) di klausa If dan "would + V1" di klausa utama.',
      },
      {
        id: 'cd-3',
        kind: 'choice',
        prompt: 'If I ___ a private studio, I would design 3D games all weekend.',
        options: ['have', 'had', 'will have', 'am having'],
        correctIndex: 1,
        explanation: 'Pengandaian masa kini (Type 2) menggunakan bentuk Past Simple -> "had".',
      },
    ],
  },
];

export interface TranscriptGloss {
  word: string;
  ipa: string;
  meaningId: string;
  example: string;
}

export interface ListeningTrack {
  id: string;
  title: string;
  cefr: CefrLevel;
  scene: string;
  lines: { speaker: string; text: string }[];
  glossary: TranscriptGloss[];
}

export const LISTENING_TRACKS: ListeningTrack[] = [
  {
    id: 'ls-1',
    title: 'Coffee Shop App Launch',
    cefr: 'B1',
    scene: 'Two indie developers reviewing their new mobile UI',
    lines: [
      {
        speaker: 'Maya',
        text: 'Hey, your new prototype looks vibrant and super responsive on Android.',
      },
      {
        speaker: 'Aren',
        text: 'Thanks! I wanted to eliminate generic layouts and make every button feel tactile.',
      },
      {
        speaker: 'Maya',
        text: 'That interactive map is brilliant. Users will stay consistent with their daily streak.',
      },
    ],
    glossary: [
      {
        word: 'prototype',
        ipa: '/ˈprəʊ.tə.taɪp/',
        meaningId: 'Purwarupa / versi awal aplikasi untuk diuji',
        example: 'We tested the clickable prototype with five classmates.',
      },
      {
        word: 'vibrant',
        ipa: '/ˈvaɪ.brənt/',
        meaningId: 'Penuh warna, cerah, dan terasa hidup',
        example: 'The vibrant palette makes the learning journey exciting.',
      },
      {
        word: 'eliminate',
        ipa: '/ɪˈlɪm.ɪ.neɪt/',
        meaningId: 'Menghilangkan / membuang sepenuhnya',
        example: 'We eliminated all slow animations to hit 60fps.',
      },
      {
        word: 'tactile',
        ipa: '/ˈtæk.taɪl/',
        meaningId: 'Terasa nyata dan enak disentuh/ditekan',
        example: 'Chunky tactile buttons give instant feedback on mobile.',
      },
      {
        word: 'consistent',
        ipa: '/kənˈsɪs.tənt/',
        meaningId: 'Konsisten, rutin tanpa putus',
        example: 'Staying consistent for ten minutes beats cramming once a week.',
      },
    ],
  },
  {
    id: 'ls-2',
    title: 'The Missing USB Mystery',
    cefr: 'B1+',
    scene: 'A sharp detective-style deduction at the tech lab',
    lines: [
      {
        speaker: 'Inspector',
        text: 'Notice how the studio door was locked from the inside, yet the window latch is loose.',
      },
      {
        speaker: 'Aren',
        text: 'That proves someone staged the scene to mislead our investigation.',
      },
      {
        speaker: 'Inspector',
        text: 'Exactly. Always verify small details before jumping to a conclusion.',
      },
    ],
    glossary: [
      {
        word: 'latch',
        ipa: '/lætʃ/',
        meaningId: 'Kait atau pengunci jendela/pintu',
        example: 'Check the window latch before leaving the lab.',
      },
      {
        word: 'staged',
        ipa: '/steɪdʒd/',
        meaningId: 'Direkayasa / diatur seolah-olah terjadi alami',
        example: 'The whole incident looked carefully staged.',
      },
      {
        word: 'mislead',
        ipa: '/ˌmɪsˈliːd/',
        meaningId: 'Menyesatkan atau mengecoh pikiran',
        example: 'Fake clues are planted to mislead beginners.',
      },
      {
        word: 'verify',
        ipa: '/ˈver.ɪ.faɪ/',
        meaningId: 'Memverifikasi / memastikan kebenarannya',
        example: 'Always verify the data before pushing to production.',
      },
    ],
  },
];
