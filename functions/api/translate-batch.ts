import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

interface Env {
  GEMINI_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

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

// In-memory LRU cache within warm Worker isolate: key = `${targetLang}::${sourceText}`
const translationCache = new Map<string, string>();
const MAX_TRANSLATION_CACHE = 4000;

function setCachedTranslation(key: string, value: string) {
  if (translationCache.size >= MAX_TRANSLATION_CACHE) {
    const firstKey = translationCache.keys().next().value;
    if (firstKey) translationCache.delete(firstKey);
  }
  translationCache.set(key, value);
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function translateBatchWithGemini(
  apiKey: string,
  texts: string[],
  targetLang: string
): Promise<string[]> {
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

  const textAi = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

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
        const translated =
          typeof parsed[i] === 'string' && parsed[i].trim() ? parsed[i] : missingTexts[i];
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

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const body = (await context.request.json().catch(() => ({}))) as Record<string, unknown>;
    const targetLang =
      typeof body?.targetLang === 'string' ? body.targetLang.trim().toLowerCase() : '';
    const rawTexts = Array.isArray(body?.texts) ? body.texts : [];

    if (!targetLang || !LANGUAGE_NAMES[targetLang]) {
      return jsonResponse({ success: false, error: 'Unsupported target language.' }, 400);
    }

    const texts: string[] = rawTexts
      .slice(0, 32)
      .map((item: unknown) => (typeof item === 'string' ? item.slice(0, 1600) : ''));

    if (texts.length === 0) {
      return jsonResponse({ success: true, translations: [] });
    }

    if (targetLang === 'pl') {
      return jsonResponse({ success: true, translations: texts });
    }

    const apiKey = context.env.GEMINI_API_KEY;
    if (!apiKey) {
      return jsonResponse(
        {
          success: false,
          error: 'GEMINI_API_KEY not configured on server.',
        },
        503
      );
    }

    const translations = await translateBatchWithGemini(apiKey, texts, targetLang);
    return jsonResponse({ success: true, translations });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Batch translation failed.';
    console.error('[/api/translate-batch] Error:', msg);
    return jsonResponse({ success: false, error: msg }, 500);
  }
}
