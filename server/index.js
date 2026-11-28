import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();
const PORT = Number(process.env.PORT || 3001);
const HTTPS = 'https' + '://';
const HTTP = 'http' + '://';

app.use(cors());
app.use(express.json({ limit: '15mb' }));

const ELEVENLABS_VOICES = {
  rachel: { id: '21m00Tcm4TlvDq8ikWAM', label: 'Rachel (US Female)', tl: 'en-US' },
  adam: { id: 'pNInz6obpgDQGcFmaJgB', label: 'Adam (US Male)', tl: 'en-US' },
  charlotte: { id: 'XB0fDUnXU5powFXDhCwa', label: 'Charlotte (UK Female)', tl: 'en-GB' },
  josh: { id: 'TxGEqnHWrfWFTfGW9XjX', label: 'Josh (Casual Male)', tl: 'en-AU' },
};

const CURATED_VOCAB = {
  A1: [
    { word: 'Apple', ipa: '/ˈæp.əl/', partOfSpeech: 'noun', meaningId: 'Apel (buah)', example: 'I eat a fresh red apple every morning.', tip: 'Gunakan "an apple" karena diawali bunyi vokal.', category: 'Food' },
    { word: 'School', ipa: '/skuːl/', partOfSpeech: 'noun', meaningId: 'Sekolah', example: 'My brother walks to school with his friends.', tip: 'Huruf "ch" pada school dibaca keras seperti "k" (skul).', category: 'Education' },
    { word: 'Water', ipa: '/ˈwɔː.tər/', partOfSpeech: 'noun', meaningId: 'Air', example: 'Please drink enough water after exercising.', tip: 'Kata benda tidak bisa dihitung (uncountable), jadi tidak pakai "a water".', category: 'Daily' },
    { word: 'Family', ipa: '/ˈfæm.ə.li/', partOfSpeech: 'noun', meaningId: 'Keluarga', example: 'We have dinner together as a family every Sunday.', tip: 'Diucapkan cepat menjadi 2-3 suku kata: "fam-li".', category: 'People' },
    { word: 'Happy', ipa: '/ˈhæp.i/', partOfSpeech: 'adjective', meaningId: 'Senang / bahagia', example: 'She feels very happy about her new project.', tip: 'Pasangkan dengan to be: "I am happy", bukan "I happy".', category: 'Feeling' },
    { word: 'Study', ipa: '/ˈstʌd.i/', partOfSpeech: 'verb', meaningId: 'Belajar (materi/pelajaran)', example: 'They study English for twenty minutes every night.', tip: 'Bentuk lampau berubah jadi "studied".', category: 'Education' },
    { word: 'Breakfast', ipa: '/ˈbrek.fəst/', partOfSpeech: 'noun', meaningId: 'Sarapan pagi', example: 'I usually have eggs and toast for breakfast.', tip: 'Dibaca "brek-fest", bukan "brik-fas".', category: 'Food' },
    { word: 'Window', ipa: '/ˈwɪn.doʊ/', partOfSpeech: 'noun', meaningId: 'Jendela', example: 'Open the window to let fresh air inside.', tip: 'Akhiran "-ow" dibaca "ou" lembut.', category: 'Home' },
  ],
  A2: [
    { word: 'Journey', ipa: '/ˈdʒɜːr.ni/', partOfSpeech: 'noun', meaningId: 'Perjalanan', example: 'Learning a new language is an exciting journey.', tip: 'Cocok untuk perjalanan fisik maupun proses belajar.', category: 'Travel' },
    { word: 'Weather', ipa: '/ˈweð.ər/', partOfSpeech: 'noun', meaningId: 'Cuaca', example: 'The weather is sunny and warm this afternoon.', tip: 'Jangan tertukar dengan "whether" (apakah).', category: 'Nature' },
    { word: 'Prepare', ipa: '/prɪˈper/', partOfSpeech: 'verb', meaningId: 'Mempersiapkan', example: 'We need to prepare our slides before the presentation.', tip: 'Sering diikuti kata "for" (prepare for the exam).', category: 'Work' },
    { word: 'Healthy', ipa: '/ˈhel.θi/', partOfSpeech: 'adjective', meaningId: 'Sehat', example: 'Sleeping eight hours keeps your mind healthy.', tip: 'Kata bendanya adalah "health" (kesehatan).', category: 'Health' },
    { word: 'Borrow', ipa: '/ˈbɑːr.oʊ/', partOfSpeech: 'verb', meaningId: 'Meminjam (dari orang lain)', example: 'Can I borrow your charger for ten minutes?', tip: 'Ingat: "borrow" = meminjam, "lend" = meminjamkan.', category: 'Daily' },
    { word: 'Message', ipa: '/ˈmes.ɪdʒ/', partOfSpeech: 'noun', meaningId: 'Pesan', example: 'Send me a quick message when you arrive home.', tip: 'Bisa dipakai sebagai kata kerja: "Message me later."', category: 'Chat' },
  ],
  B1: [
    { word: 'Feature', ipa: '/ˈfiː.tʃər/', partOfSpeech: 'noun', meaningId: 'Fitur / keunggulan', example: 'Voice correction is the most helpful feature in this app.', tip: 'Sangat sering dipakai di dunia produk & software.', category: 'Tech' },
    { word: 'Explore', ipa: '/ɪkˈsplɔːr/', partOfSpeech: 'verb', meaningId: 'Menjelajahi / mengeksplorasi', example: 'Users can explore five interactive islands on the map.', tip: 'Kata bendanya adalah "exploration".', category: 'Adventure' },
    { word: 'Achieve', ipa: '/əˈtʃiːv/', partOfSpeech: 'verb', meaningId: 'Mencapai / meraih', example: 'Small daily habits help you achieve big goals.', tip: 'Perhatikan ejaan "i" sebelum "e": a-ch-i-e-ve.', category: 'Growth' },
    { word: 'Opinion', ipa: '/əˈpɪn.jən/', partOfSpeech: 'noun', meaningId: 'Pendapat / opini', example: 'In my opinion, speaking practice builds confidence fastest.', tip: 'Frasa populer: "In my opinion..." atau "From my perspective...".', category: 'Discussion' },
    { word: 'Reliable', ipa: '/rɪˈlaɪ.ə.bəl/', partOfSpeech: 'adjective', meaningId: 'Dapat diandalkan / stabil', example: 'We built a reliable server to handle voice audio.', tip: 'Berasal dari kata kerja "rely" (mengandalkan).', category: 'Tech' },
    { word: 'Balance', ipa: '/ˈbæl.əns/', partOfSpeech: 'noun', meaningId: 'Keseimbangan', example: 'Good design finds a balance between beauty and speed.', tip: 'Bisa jadi kata kerja: "Balance study and rest."', category: 'Lifestyle' },
  ],
  'B1+': [
    { word: 'Clarify', ipa: '/ˈklær.ə.faɪ/', partOfSpeech: 'verb', meaningId: 'Memperjelas / mengklarifikasi', example: 'Could you clarify what you meant by that requirement?', tip: 'Sopan dan profesional dipakai saat rapat atau tanya jawab.', category: 'Speaking' },
    { word: 'Feedback', ipa: '/ˈfiːd.bæk/', partOfSpeech: 'noun', meaningId: 'Masukan / umpan balik', example: 'Instant feedback helps learners fix pronunciation mistakes immediately.', tip: 'Uncountable noun: pakai "some feedback", bukan "a feedback".', category: 'Growth' },
    { word: 'Strategy', ipa: '/ˈstræt.ə.dʒi/', partOfSpeech: 'noun', meaningId: 'Strategi / rencana matang', example: 'Our strategy is to master basics before advanced grammar.', tip: 'Bentuk jamak: "strategies".', category: 'Planning' },
    { word: 'Confident', ipa: '/ˈkɑːn.fɪ.dənt/', partOfSpeech: 'adjective', meaningId: 'Percaya diri', example: 'She sounded calm and confident during the English interview.', tip: 'Kata bendanya adalah "confidence".', category: 'Speaking' },
    { word: 'Persuade', ipa: '/pərˈsweɪd/', partOfSpeech: 'verb', meaningId: 'Meyakinkan / membujuk', example: 'Clear evidence will persuade the judges to support our idea.', tip: 'Pola umum: persuade + seseorang + to + V1.', category: 'Debate' },
    { word: 'Insight', ipa: '/ˈɪn.saɪt/', partOfSpeech: 'noun', meaningId: 'Wawasan mendalam / pemahaman jernih', example: 'Testing with real users gave us valuable insight into the bugs.', tip: 'Sering dipasangkan dengan "valuable" atau "deep".', category: 'Analysis' },
  ],
  B2: [
    { word: 'Evidence', ipa: '/ˈev.ɪ.dəns/', partOfSpeech: 'noun', meaningId: 'Bukti nyata', example: 'Never jump to conclusions without strong evidence.', tip: 'Uncountable noun: pakai "a piece of evidence", bukan "an evidence".', category: 'Logic' },
    { word: 'Coherent', ipa: '/koʊˈhɪr.ənt/', partOfSpeech: 'adjective', meaningId: 'Runtut / nyambung dan masuk akal', example: 'Organize your thoughts into a clear and coherent argument.', tip: 'Lawan katanya: "incoherent" (tidak runtut).', category: 'Reasoning' },
    { word: 'Evaluate', ipa: '/ɪˈvæl.ju.eɪt/', partOfSpeech: 'verb', meaningId: 'Mengevaluasi / menilai secara objektif', example: 'The coach evaluates both your grammar and sentence flow.', tip: 'Kata bendanya: "evaluation".', category: 'Analysis' },
    { word: 'Resilient', ipa: '/rɪˈzɪl.jənt/', partOfSpeech: 'adjective', meaningId: 'Tangguh / cepat bangkit dari kesulitan', example: 'A resilient developer treats every bug as a clue.', tip: 'Kata bendanya: "resilience".', category: 'Mindset' },
    { word: 'Hypothesis', ipa: '/haɪˈpɑː.θə.sɪs/', partOfSpeech: 'noun', meaningId: 'Hipotesis / dugaan awal berbasis logika', example: 'We tested our hypothesis by checking the audio logs.', tip: 'Bentuk jamak: "hypotheses".', category: 'Logic' },
    { word: 'Nuance', ipa: '/ˈnuː.ɑːns/', partOfSpeech: 'noun', meaningId: 'Nuansa / perbedaan makna yang halus', example: 'Understanding tone and nuance makes your English sound natural.', tip: 'Kata level B2/C1 yang bikin gaya bahasa makin dewasa.', category: 'Fluency' },
  ],
};

function sanitizeUrl(raw, fallback) {
  let val = String(raw || '').trim();
  const mdMatch = val.match(/\((https?:\/\/[^)]+)\)/i);
  if (mdMatch) val = mdMatch[1];
  if (!val) val = fallback;
  return val.replace(/\/+$/, '');
}

function getAiKey() {
  return (process.env.AI_API_KEY || '').trim();
}

function hasAiKey() {
  return getAiKey().length > 4;
}

function isGeminiNativeKey() {
  const key = getAiKey();
  const base = (process.env.AI_BASE_URL || '').toLowerCase();
  return (
    key.startsWith('AQ.') ||
    key.startsWith('AIza') ||
    base.includes('aiplatform.googleapis.com') ||
    base.includes('generativelanguage.googleapis.com')
  );
}

function hasElevenLabsKey() {
  return Boolean(process.env.ELEVENLABS_API_KEY && process.env.ELEVENLABS_API_KEY.trim().length > 4);
}

function cleanJsonString(raw) {
  return String(raw || '{}')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
}

async function callGeminiNativeJson(systemPrompt, userPrompt, audioPart = null) {
  const apiKey = getAiKey();
  const model = (process.env.AI_MODEL || 'gemini-2.5-flash').trim();
  const defaultBase = apiKey.startsWith('AQ.')
    ? HTTPS + '[aiplatform.googleapis.com/v1/publishers/google/models](https://aiplatform.googleapis.com/v1/publishers/google/models)'
    : HTTPS + '[generativelanguage.googleapis.com/v1beta/models](https://generativelanguage.googleapis.com/v1beta/models)';
  const baseUrl = sanitizeUrl(process.env.AI_BASE_URL, defaultBase);

  const parts = [{ text: userPrompt }];
  if (audioPart && audioPart.data) {
    parts.push({
      inlineData: {
        mimeType: (audioPart.mimeType || 'audio/webm').split(';')[0],
        data: audioPart.data,
      },
    });
  }

  const endpoint = `${baseUrl}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: 'user',
          parts,
        },
      ],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 220)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  return JSON.parse(cleanJsonString(text));
}

async function callLlmJson(systemPrompt, userPrompt, audioPart = null) {
  if (isGeminiNativeKey()) {
    return callGeminiNativeJson(systemPrompt, userPrompt, audioPart);
  }

  const baseUrl = sanitizeUrl(process.env.AI_BASE_URL, HTTPS + '[api.groq.com/openai/v1](https://api.groq.com/openai/v1)');
  const model = (process.env.AI_MODEL || 'llama-3.3-70b-versatile').trim();

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getAiKey()}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`LLM HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content || '{}';
  return JSON.parse(cleanJsonString(content));
}

async function translateGoogleClean(text) {
  const url =
    HTTPS +
    '[translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=id&dt=t&q=](https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=id&dt=t&q=)' +
    encodeURIComponent(text);
  const res = await fetch(url);
  if (!res.ok) throw new Error('Translate failed');
  const data = await res.json();
  const translated = Array.isArray(data?.[0])
    ? data[0].map((chunk) => chunk?.[0] || '').join('').trim()
    : '';
  if (!translated || translated.length > 75) {
    throw new Error('Invalid translation length');
  }
  return translated;
}

// 1. HEALTH CHECK
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'Aren English Backend',
    elevenLabs: hasElevenLabsKey(),
    aiCoach: hasAiKey(),
    aiProvider: isGeminiNativeKey() ? 'gemini' : 'openai-compatible',
    stt: Boolean(process.env.STT_API_KEY) || isGeminiNativeKey(),
    voices: Object.entries(ELEVENLABS_VOICES).map(([key, v]) => ({
      id: key,
      label: v.label,
    })),
  });
});

// 2. AUDIO TTS (ElevenLabs + Fallback MP3 Gratis)
app.post('/api/tts', async (req, res) => {
  const rawText = String(req.body?.text || '').trim().slice(0, 320);
  const voiceKey = String(req.body?.voice || 'rachel').toLowerCase();
  const voice = ELEVENLABS_VOICES[voiceKey] || ELEVENLABS_VOICES.rachel;

  if (!rawText) {
    return res.status(400).json({ error: 'Text tidak boleh kosong' });
  }

  if (hasElevenLabsKey()) {
    try {
      const elRes = await fetch(
        `${HTTPS}api.elevenlabs.io/v1/text-to-speech/${voice.id}`,
        {
          method: 'POST',
          headers: {
            'xi-api-key': process.env.ELEVENLABS_API_KEY.trim(),
            'Content-Type': 'application/json',
            Accept: 'audio/mpeg',
          },
          body: JSON.stringify({
            text: rawText,
            model_id: 'eleven_multilingual_v2',
            voice_settings: {
              stability: 0.48,
              similarity_boost: 0.78,
            },
          }),
        }
      );

      if (elRes.ok) {
        const buf = Buffer.from(await elRes.arrayBuffer());
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('X-TTS-Provider', 'elevenlabs');
        return res.send(buf);
      }
    } catch (err) {
      console.warn('ElevenLabs gagal, beralih ke fallback TTS:', err.message);
    }
  }

  try {
    const ttsUrl =
      HTTPS +
      '[translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=](https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=)' +
      encodeURIComponent(voice.tl) +
      '&q=' +
      encodeURIComponent(rawText.slice(0, 200));

    const fallbackRes = await fetch(ttsUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36',
      },
    });

    if (!fallbackRes.ok) {
      throw new Error('Fallback TTS HTTP ' + fallbackRes.status);
    }

    const buf = Buffer.from(await fallbackRes.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('X-TTS-Provider', 'fallback-mp3');
    return res.send(buf);
  } catch (err) {
    return res.status(502).json({ error: 'Gagal menghasilkan audio: ' + err.message });
  }
});

// 3. VOCAB GENERATOR & LOOKUP
app.post('/api/vocab/generate', async (req, res) => {
  const cefr = ['A1', 'A2', 'B1', 'B1+', 'B2'].includes(req.body?.cefr)
    ? req.body.cefr
    : 'A1';
  const existing = new Set(
    (Array.isArray(req.body?.existingWords) ? req.body.existingWords : []).map((w) =>
      String(w).toLowerCase()
    )
  );
  const limit = Math.min(8, Math.max(1, Number(req.body?.limit || 6)));

  if (hasAiKey()) {
    try {
      const result = await callLlmJson(
        'Kamu adalah guru bahasa Inggris profesional untuk pelajar Indonesia. Balas HANYA JSON valid dengan format {"cards":[{"word":"...","ipa":"/.../","partOfSpeech":"noun|verb|adjective|adverb","meaningId":"arti singkat & tepat maksimal 5 kata","example":"1 kalimat contoh bahasa Inggris yang 100% sesuai dengan meaningId tersebut","tip":"1 tips singkat bahasa Indonesia","category":"1 kata kategori"}]}. Pastikan arti Bahasa Indonesia dan kalimat contohnya 100% nyambung dalam konteks yang sama.',
        `Buatkan ${limit} kosakata bahasa Inggris level CEFR ${cefr} yang berguna sehari-hari. Jangan gunakan kata berikut: ${Array.from(existing).slice(0, 40).join(', ') || 'none'}.`
      );

      if (Array.isArray(result?.cards) && result.cards.length > 0) {
        const cards = result.cards
          .filter((c) => c?.word && c?.meaningId && c?.example && !existing.has(String(c.word).toLowerCase()))
          .slice(0, limit)
          .map((c) => ({
            id: 'srv-' + cefr.toLowerCase() + '-' + String(c.word).toLowerCase().replace(/[^a-z]/g, '') + '-' + Date.now().toString(36),
            word: String(c.word).trim(),
            cefr,
            ipa: String(c.ipa || '/' + String(c.word).toLowerCase() + '/'),
            partOfSpeech: String(c.partOfSpeech || 'word'),
            meaningId: String(c.meaningId).trim().slice(0, 65),
            example: String(c.example).trim(),
            tip: String(c.tip || 'Ucapkan lantang 2x agar cepat menempel di memori.').trim(),
            category: String(c.category || 'Daily').trim(),
            source: 'api',
            interval: 1,
            easeFactor: 2.5,
            repetitions: 0,
          }));

        if (cards.length > 0) {
          return res.json({ cards, provider: 'ai' });
        }
      }
    } catch (err) {
      console.warn('AI vocab fallback ke curated:', err.message);
    }
  }

  const pool = (CURATED_VOCAB[cefr] || CURATED_VOCAB.A1).filter(
    (item) => !existing.has(item.word.toLowerCase())
  );

  const cards = pool.slice(0, limit).map((item) => ({
    ...item,
    id: 'cur-' + cefr.toLowerCase() + '-' + item.word.toLowerCase() + '-' + Date.now().toString(36),
    cefr,
    source: 'api',
    interval: 1,
    easeFactor: 2.5,
    repetitions: 0,
  }));

  return res.json({ cards, provider: 'curated' });
});

app.post('/api/vocab/lookup', async (req, res) => {
  const query = String(req.body?.word || '').trim().toLowerCase();
  const cefr = ['A1', 'A2', 'B1', 'B1+', 'B2'].includes(req.body?.cefr)
    ? req.body.cefr
    : 'A1';

  if (!query || !/^[a-z -]{2,32}$/.test(query)) {
    return res.status(400).json({ error: 'Masukkan kata bahasa Inggris yang valid.' });
  }

  if (hasAiKey()) {
    try {
      const result = await callLlmJson(
        'Kamu adalah kamus pintar Inggris-Indonesia. Balas HANYA JSON valid: {"word":"...","ipa":"/.../","partOfSpeech":"...","meaningId":"arti paling umum maksimal 5 kata","example":"kalimat contoh yang 100% cocok dengan meaningId","tip":"tips singkat bahasa Indonesia","category":"1 kata"}',
        `Jelaskan kata bahasa Inggris "${query}" untuk pelajar level ${cefr}.`
      );
      if (result?.word && result?.meaningId) {
        return res.json({
          card: {
            id: 'look-' + query.replace(/\s+/g, '-') + '-' + Date.now().toString(36),
            word: result.word.charAt(0).toUpperCase() + result.word.slice(1),
            cefr,
            ipa: result.ipa || '/' + query + '/',
            partOfSpeech: result.partOfSpeech || 'word',
            meaningId: String(result.meaningId).slice(0, 65),
            example: String(result.example || `I use "${query}" in daily conversation.`),
            tip: String(result.tip || 'Latih pelafalannya dengan tombol suara.'),
            category: String(result.category || 'Kamus'),
            source: 'api',
            interval: 1,
            easeFactor: 2.5,
            repetitions: 0,
          },
        });
      }
    } catch (err) {
      console.warn('AI lookup fallback:', err.message);
    }
  }

  try {
    const dictRes = await fetch(
      HTTPS + 'api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(query)
    );
    if (!dictRes.ok) {
      return res.status(404).json({ error: `Kata "${query}" tidak ditemukan.` });
    }
    const entries = await dictRes.json();
    const entry = entries[0];
    const meaning = entry?.meanings?.[0];
    const primaryDef = meaning?.definitions?.[0];
    const ipa =
      entry?.phonetic ||
      entry?.phonetics?.find((p) => p.text)?.text ||
      '/' + query + '/';
    const meaningId = await translateGoogleClean(query).catch(
      () => primaryDef?.definition?.slice(0, 65) || query
    );
    const example =
      primaryDef?.example ||
      `I am practicing the word "${query}" in a simple sentence today.`;

    return res.json({
      card: {
        id: 'look-' + query + '-' + Date.now().toString(36),
        word: query.charAt(0).toUpperCase() + query.slice(1),
        cefr,
        ipa,
        partOfSpeech: meaning?.partOfSpeech || 'word',
        meaningId,
        example,
        tip: 'Tap tombol suara untuk mendengar pelafalan yang tepat.',
        category: 'Kamus',
        source: 'api',
        interval: 1,
        easeFactor: 2.5,
        repetitions: 0,
      },
    });
  } catch (err) {
    return res.status(502).json({ error: 'Gagal mencari kata: ' + err.message });
  }
});

// 4. SPEAKING TRANSCRIPTION & AI CORRECTION COACH
async function transcribeWithWhisper(audioBase64, mimeType = 'audio/webm') {
  const sttKey = (process.env.STT_API_KEY || '').trim();
  const sttBase = sanitizeUrl(process.env.STT_BASE_URL, '');
  if (!sttKey || !sttBase) return null;

  const sttModel = process.env.STT_MODEL || 'whisper-large-v3-turbo';
  const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';

  const buffer = Buffer.from(audioBase64, 'base64');
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimeType }), `speech.${ext}`);
  form.append('model', sttModel);
  form.append('language', 'en');

  const res = await fetch(`${sttBase}/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${sttKey}` },
    body: form,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`STT HTTP ${res.status}: ${text.slice(0, 150)}`);
  }
  const data = await res.json();
  return String(data?.text || '').trim();
}

function buildRuleBasedCorrection(transcript, targetSentence) {
  const cleanUser = transcript.trim();
  const mistakes = [];
  let corrected = cleanUser;

  const rules = [
    { re: /\bI is\b/gi, fix: 'I am', reason: 'Subjek "I" selalu berpasangan dengan "am", bukan "is".' },
    { re: /\bI are\b/gi, fix: 'I am', reason: 'Subjek "I" berpasangan dengan "am".' },
    { re: /\bhe are\b/gi, fix: 'he is', reason: 'Subjek tunggal "he" memakai "is".' },
    { re: /\bshe are\b/gi, fix: 'she is', reason: 'Subjek tunggal "she" memakai "is".' },
    { re: /\bthey is\b/gi, fix: 'they are', reason: 'Subjek jamak "they" memakai "are".' },
    { re: /\bwe is\b/gi, fix: 'we are', reason: 'Subjek jamak "we" memakai "are".' },
    { re: /\byesterday I go\b/gi, fix: 'yesterday I went', reason: 'Waktu lampau "yesterday" memakai V2 (went).' },
    { re: /\bdont\b/gi, fix: "don't", reason: 'Tambahkan apostrof pada singkatan "don\'t".' },
    { re: /\bim\b/gi, fix: "I'm", reason: 'Tulis "I\'m" dengan huruf kapital I dan apostrof.' },
  ];

  for (const r of rules) {
    const match = corrected.match(r.re);
    if (match) {
      mistakes.push({ original: match[0], correction: r.fix, reasonId: r.reason });
      corrected = corrected.replace(r.re, r.fix);
    }
  }

  let score = 84;
  if (targetSentence) {
    const targetWords = targetSentence.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
    const userWords = new Set(cleanUser.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean));
    const hits = targetWords.filter((w) => userWords.has(w)).length;
    score = targetWords.length > 0 ? Math.round((hits / targetWords.length) * 100) : 80;
    const missed = targetWords.filter((w) => !userWords.has(w));
    if (missed.length > 0) {
      mistakes.push({
        original: 'Kata terlewat',
        correction: missed.slice(0, 4).join(', '),
        reasonId: 'Coba ucapkan lebih jelas pada kata-kata yang terlewat di atas.',
      });
    }
    corrected = targetSentence;
  } else {
    score = Math.max(55, 92 - mistakes.length * 14);
  }

  return {
    transcript: cleanUser,
    score,
    correctedSentence: corrected,
    naturalAlternative: targetSentence || corrected,
    mistakes,
    pronunciationTipsId:
      score >= 80
        ? 'Pelafalan dan struktur kalimatmu sudah mantap! Pertahankan ritme bicaranya.'
        : 'Baca perlahan per frasa, dengarkan contoh suaranya, lalu coba ulang sekali lagi.',
    coachReplyEn:
      score >= 80
        ? 'Awesome job! Your English sounds clear and confident. Ready for the next challenge?'
        : 'Good try! Listen to the corrected sentence and repeat it slowly with me.',
    provider: 'smart-local',
  };
}

app.post('/api/ai/correct', async (req, res) => {
  const mode = req.body?.mode === 'free' ? 'free' : 'shadowing';
  const targetSentence = String(req.body?.targetSentence || '').trim();
  let transcript = String(req.body?.transcript || '').trim();
  const audioBase64 = req.body?.audioBase64 ? String(req.body.audioBase64) : '';
  const mimeType = String(req.body?.mimeType || 'audio/webm');

  const coachSystemPrompt =
    'Kamu adalah AI English Speaking Coach yang ramah untuk pelajar Indonesia. Balas HANYA JSON valid dengan format: {"transcript":"transkrip tepat ucapan user dalam bahasa Inggris","score":85,"correctedSentence":"...","naturalAlternative":"...","mistakes":[{"original":"...","correction":"...","reasonId":"penjelasan singkat bahasa Indonesia"}],"pronunciationTipsId":"tips pelafalan singkat bahasa Indonesia","coachReplyEn":"1 kalimat balasan penyemangat bahasa Inggris"}';

  if (!transcript && audioBase64 && isGeminiNativeKey()) {
    try {
      const audioPrompt =
        mode === 'shadowing'
          ? `Dengarkan audio ucapan user ini. Transkrip apa yang sebenarnya diucapkan user ke field "transcript", lalu bandingkan dengan target kalimat: "${targetSentence}". Beri skor 0-100, daftar kesalahan/kata terlewat, tips pelafalan bahasa Indonesia, dan balasan singkat coach dalam bahasa Inggris.`
          : 'Dengarkan audio bahasa Inggris user ini. Transkrip ucapannya ke field "transcript", lalu koreksi grammar dan pelafalannya, beri skor 0-100, versi lebih natural ala penutur asli, daftar kesalahan + alasan dalam bahasa Indonesia, serta balasan singkat coach dalam bahasa Inggris.';

      const aiRes = await callLlmJson(coachSystemPrompt, audioPrompt, {
        data: audioBase64,
        mimeType,
      });

      return res.json({
        transcript: String(aiRes.transcript || '(Audio diproses Gemini)'),
        score: Math.min(100, Math.max(0, Number(aiRes.score ?? 80))),
        correctedSentence: String(aiRes.correctedSentence || targetSentence || aiRes.transcript || ''),
        naturalAlternative: String(aiRes.naturalAlternative || aiRes.correctedSentence || ''),
        mistakes: Array.isArray(aiRes.mistakes) ? aiRes.mistakes.slice(0, 5) : [],
        pronunciationTipsId: String(
          aiRes.pronunciationTipsId || 'Ucapkan perlahan dengan intonasi jelas.'
        ),
        coachReplyEn: String(
          aiRes.coachReplyEn || 'Great effort! Keep practicing every day.'
        ),
        provider: 'ai',
      });
    } catch (err) {
      return res.status(502).json({
        error: 'Gagal menganalisis audio di Gemini: ' + err.message,
      });
    }
  }

  if (!transcript && audioBase64) {
    try {
      const sttText = await transcribeWithWhisper(audioBase64, mimeType);
      if (sttText) transcript = sttText;
    } catch (err) {
      return res.status(502).json({
        error: 'Gagal mentranskrip audio mic di server: ' + err.message,
      });
    }
  }

  if (!transcript) {
    return res.status(400).json({
      error: 'Suara belum terbaca. Coba rekam ulang atau ketik kalimatmu di kolom latihan.',
    });
  }

  if (hasAiKey()) {
    try {
      const prompt =
        mode === 'shadowing'
          ? `Mode: Shadowing.\nTarget kalimat: "${targetSentence}"\nUcapan user: "${transcript}"\nBandingkan ucapan user dengan target, nilai skor 0-100, tunjukkan kata salah/terlewat, beri tips pelafalan bahasa Indonesia, dan balasan singkat coach dalam bahasa Inggris.`
          : `Mode: Free Speaking.\nKalimat user: "${transcript}"\nKoreksi grammar dan kosakatanya, beri skor 0-100, beri versi lebih natural ala penutur asli, daftar kesalahan + alasan dalam bahasa Indonesia, serta balasan singkat coach dalam bahasa Inggris.`;

      const aiRes = await callLlmJson(coachSystemPrompt, prompt);

      return res.json({
        transcript,
        score: Math.min(100, Math.max(0, Number(aiRes.score ?? 80))),
        correctedSentence: String(aiRes.correctedSentence || targetSentence || transcript),
        naturalAlternative: String(aiRes.naturalAlternative || aiRes.correctedSentence || transcript),
        mistakes: Array.isArray(aiRes.mistakes) ? aiRes.mistakes.slice(0, 5) : [],
        pronunciationTipsId: String(
          aiRes.pronunciationTipsId || 'Ucapkan perlahan dengan intonasi jelas.'
        ),
        coachReplyEn: String(
          aiRes.coachReplyEn || 'Great effort! Keep practicing every day.'
        ),
        provider: 'ai',
      });
    } catch (err) {
      console.warn('AI correction fallback:', err.message);
    }
  }

  return res.json(buildRuleBasedCorrection(transcript, mode === 'shadowing' ? targetSentence : ''));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Aren English Server berjalan di ${HTTP}0.0.0.0:${PORT}`);
  console.log(`- ElevenLabs TTS : ${hasElevenLabsKey() ? 'AKTIF' : 'Fallback MP3 Gratis'}`);
  console.log(`- AI Coach LLM   : ${hasAiKey() ? (isGeminiNativeKey() ? 'GEMINI AKTIF' : 'OPENAI-COMPAT AKTIF') : 'Rule-Based Fallback'}`);
});
