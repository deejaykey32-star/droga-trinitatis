import { GoogleGenAI } from '@google/genai';

interface Env {
  GEMINI_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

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

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateGeminiSpeech(
  apiKey: string,
  text: string,
  voiceName: string,
  style?: string
): Promise<string> {
  const ttsAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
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

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const apiKey = context.env.GEMINI_API_KEY;
    if (!apiKey) {
      return jsonResponse(
        {
          error:
            'Brak skonfigurowanego klucza GEMINI_API_KEY po stronie serwera. Skonfiguruj zmienną GEMINI_API_KEY w ustawieniach Cloudflare Pages lub przełącz na lektor lokalny (przeglądarkowy).',
        },
        503
      );
    }

    const body = (await context.request.json().catch(() => ({}))) as Record<string, unknown>;
    const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!rawText) {
      return jsonResponse({ error: 'Brak tekstu do odczytania.' }, 400);
    }

    const text = rawText.slice(0, 3200);
    const requestedVoice = typeof body?.voice === 'string' ? body.voice : 'Kore';
    const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';
    const reqLang = typeof body?.lang === 'string' ? body.lang.toLowerCase() : 'pl';
    const langName = LANGUAGE_NAMES[reqLang] || 'Polish';
    const style =
      typeof body?.style === 'string'
        ? body.style.slice(0, 240)
        : reqLang === 'pl'
          ? 'Spokojny, wyraźny, ciepły polski lektor czytający teksty duchowe, filozoficzne i biblijne w równym, kontemplacyjnym tempie'
          : `Calm, clear, warm ${langName} narrator reading spiritual, philosophical, and biblical pilgrimage texts at a steady contemplative pace`;

    const audioBase64 = await generateGeminiSpeech(apiKey, text, voiceName, style);
    return jsonResponse({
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
        'Klucz API Gemini jest nieprawidłowy lub nie ma uprawnień. Sprawdź konfigurację w Cloudflare Pages lub użyj lektora lokalnego.';
    } else if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
      status = 429;
      userMessage =
        'Przekroczono limit zapytań AI TTS online. Odczekaj chwilę lub przełącz na lektor lokalny (przeglądarkowy).';
    }

    return jsonResponse({ error: userMessage }, status);
  }
}
