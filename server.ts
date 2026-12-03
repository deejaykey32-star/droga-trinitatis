import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_VOICES = new Set(['Kore', 'Charon', 'Puck', 'Fenrir', 'Zephyr']);

const LANGUAGE_NAMES: Record<string, string> = {
  pl: 'Polish',
  en: 'English',
  es: 'Spanish',
  it: 'Italian',
  de: 'German',
  fr: 'French',
  pt: 'Portuguese',
  uk: 'Ukrainian',
  la: 'Classical/Ecclesiastical Latin',
  cs: 'Czech',
  sk: 'Slovak',
  hu: 'Hungarian',
  ro: 'Romanian',
  lt: 'Lithuanian',
  el: 'Greek',
  ru: 'Russian',
};

// Single module-scope Gemini text client for batch translation
const textAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Single module-scope Gemini TTS client configured with v1beta (required for speechMetadata & speechConfig)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// In-memory LRU cache for translated strings: key = `${targetLang}::${sourceText}`
const translationCache = new Map<string, string>();
const MAX_TRANSLATION_CACHE = 8000;

function setCachedTranslation(key: string, value: string) {
  if (translationCache.size >= MAX_TRANSLATION_CACHE) {
    const firstKey = translationCache.keys().next().value;
    if (firstKey) translationCache.delete(firstKey);
  }
  translationCache.set(key, value);
}

async function translateBatchWithGemini(texts: string[], targetLang: string): Promise<string[]> {
  const targetName = LANGUAGE_NAMES[targetLang] || targetLang;
  const results = new Array<string>(texts.length);
  const missingIndices: number[] = [];
  const missingTexts: string[] = [];

  texts.forEach((t, idx) => {
    const cacheKey = `${targetLang}::${t}`;
    const hit = translationCache.get(cacheKey);
    if (hit !== undefined) {
      results[idx] = hit;
    } else {
      missingIndices.push(idx);
      missingTexts.push(t);
    }
  });

  if (missingTexts.length === 0) {
    return results;
  }

  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await textAi.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: JSON.stringify(missingTexts),
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            `You are a professional literary, theological, and pilgrimage translator. ` +
            `Translate every Polish string in the input JSON array into natural, accurate ${targetName} (${targetLang}). ` +
            `Preserve exact array length and order (1-to-1). Preserve brand identifiers like "Droga365", "Via Trinitatis 365", "WnR365", "Nowy RHZ365", "Biblia365", "Peligrim 365", "wnr365.pages.dev", numbers, and geographic town names (adapt major biblical/European cities naturally where standard in ${targetName}). ` +
            `Return ONLY a JSON array of translated strings with the exact same number of elements as the input array.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
      });

      const raw = (response.text ?? '[]').trim();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length !== missingTexts.length) {
        throw new Error('Translation response length mismatch');
      }

      missingIndices.forEach((origIdx, i) => {
        const translated = typeof parsed[i] === 'string' && parsed[i].trim() ? parsed[i] : missingTexts[i];
        results[origIdx] = translated;
        setCachedTranslation(`${targetLang}::${missingTexts[i]}`, translated);
      });

      return results;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable = /\b(429|500|502|503|504|UNAVAILABLE|DEADLINE_EXCEEDED)\b/i.test(msg);
      if (attempt < maxAttempts && isRetryable) {
        await sleep(600 * attempt);
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateGeminiSpeech(text: string, voiceName: string, style?: string): Promise<string> {
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style:
                    style ||
                    'Spokojny, wyraźny, ciepły polski lektor czytający teksty duchowe, filozoficzne i biblijne w równym, kontemplacyjnym tempie',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        throw new Error('Model TTS nie zwrócił danych audio.');
      }
      return base64Audio;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable = /\b(429|500|502|503|504|UNAVAILABLE|DEADLINE_EXCEEDED)\b/i.test(msg);
      if (attempt < maxAttempts && isRetryable) {
        await sleep(800 * attempt);
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Server-side Gemini AI TTS online proxy route
  app.post('/api/tts', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'Brak skonfigurowanego klucza GEMINI_API_KEY po stronie serwera. Sprawdź ustawienia w panelu Settings > Secrets lub przełącz na lektor lokalny (przeglądarkowy).',
        });
        return;
      }

      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!rawText) {
        res.status(400).json({ error: 'Brak tekstu do odczytania.' });
        return;
      }

      // Limit single-chunk size so Gemini TTS responds quickly and reliably
      const text = rawText.slice(0, 3200);
      const requestedVoice = typeof req.body?.voice === 'string' ? req.body.voice : 'Kore';
      const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';
      const reqLang = typeof req.body?.lang === 'string' ? req.body.lang.toLowerCase() : 'pl';
      const langName = LANGUAGE_NAMES[reqLang] || 'Polish';
      const style =
        typeof req.body?.style === 'string'
          ? req.body.style.slice(0, 240)
          : reqLang === 'pl'
            ? 'Spokojny, wyraźny, ciepły polski lektor czytający teksty duchowe, filozoficzne i biblijne w równym, kontemplacyjnym tempie'
            : `Calm, clear, warm ${langName} narrator reading spiritual, philosophical, and biblical pilgrimage texts at a steady contemplative pace`;

      const audioBase64 = await generateGeminiSpeech(text, voiceName, style);
      res.json({
        audioBase64,
        mimeType: 'audio/wav',
        voice: voiceName,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Nieznany błąd usługi AI TTS.';
      console.error('[/api/tts] Error:', msg);

      let status = 500;
      let userMessage = `Błąd lektora AI TTS online: ${msg}`;

      if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(msg)) {
        status = 403;
        userMessage =
          'Klucz API Gemini jest nieprawidłowy lub nie ma uprawnień. Sprawdź konfigurację w Settings > Secrets lub użyj lektora lokalnego.';
      } else if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
        status = 429;
        userMessage =
          'Przekroczono limit zapytań AI TTS online. Odczekaj chwilę lub przełącz na lektor lokalny (przeglądarkowy).';
      }

      res.status(status).json({ error: userMessage });
    }
  });

  // Server-side batch translation proxy route (compatible with wnr365.pages.dev contract)
  app.post('/api/translate-batch', async (req, res) => {
    try {
      const targetLang =
        typeof req.body?.targetLang === 'string' ? req.body.targetLang.trim().toLowerCase() : '';
      const rawTexts = Array.isArray(req.body?.texts) ? req.body.texts : [];

      if (!targetLang || !LANGUAGE_NAMES[targetLang]) {
        res.status(400).json({ success: false, error: 'Unsupported target language.' });
        return;
      }

      const texts: string[] = rawTexts
        .slice(0, 32)
        .map((item: unknown) => (typeof item === 'string' ? item.slice(0, 1600) : ''));

      if (texts.length === 0) {
        res.json({ success: true, translations: [] });
        return;
      }

      if (targetLang === 'pl') {
        res.json({ success: true, translations: texts });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          success: false,
          error: 'GEMINI_API_KEY not configured on server.',
        });
        return;
      }

      const translations = await translateBatchWithGemini(texts, targetLang);
      res.json({ success: true, translations });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Batch translation failed.';
      console.error('[/api/translate-batch] Error:', msg);
      res.status(500).json({ success: false, error: msg });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Via Trinitatis 365 server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
