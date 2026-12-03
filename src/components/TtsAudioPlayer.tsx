import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Pause,
  Play,
  Radio,
  Square,
  Volume2,
} from 'lucide-react';
import { getLanguageMeta, translateStrings } from '../utils/translator';

export type TtsEngine = 'ai-online' | 'local-browser';

function getCurrentDocLang(): string {
  if (typeof document === 'undefined') return 'pl';
  const raw = (document.documentElement.lang || 'pl').toLowerCase();
  return raw.split('-')[0] || 'pl';
}

interface TtsAudioPlayerProps {
  text: string;
  label?: string;
  compact?: boolean;
}

const GEMINI_VOICES: { id: string; label: string }[] = [
  { id: 'Kore', label: 'Kore (ciepły, klarowny)' },
  { id: 'Charon', label: 'Charon (głęboki, lektorski)' },
  { id: 'Zephyr', label: 'Zephyr (spokojny, jasny)' },
  { id: 'Fenrir', label: 'Fenrir (dostojny, mocny)' },
  { id: 'Puck', label: 'Puck (naturalny, żywy)' },
];

const LOCAL_RATES = [0.85, 0.95, 1.0, 1.15, 1.3];

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/[#*_>`~]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\bWnR365\b/g, 'Widoki na Raj trzysta sześćdziesiąt pięć')
    .replace(/\bNowy RHZ365\b/g, 'Nowy Różaniec Historii Zbawienia')
    .replace(/\bRHZ365\b/g, 'Różaniec Historii Zbawienia')
    .replace(/\bBiblia365\b/g, 'Biblia trzysta sześćdziesiąt pięć')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitIntoChunks(text: string, maxLen: number): string[] {
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const sentences = cleaned.split(/(?<=[.!?…;:])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const s of sentences) {
    if (!s) continue;
    if (s.length > maxLen) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      for (let i = 0; i < s.length; i += maxLen) {
        chunks.push(s.slice(i, i + maxLen).trim());
      }
      continue;
    }
    if ((current + ' ' + s).trim().length > maxLen) {
      if (current) chunks.push(current.trim());
      current = s;
    } else {
      current = current ? `${current} ${s}` : s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function base64ToWavUrl(base64: string, mimeType = 'audio/wav'): string {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function TtsAudioPlayer({ text, label, compact = false }: TtsAudioPlayerProps) {
  const [engine, setEngine] = useState<TtsEngine>('ai-online');
  const [activeLang, setActiveLang] = useState<string>(() => getCurrentDocLang());
  const [aiVoice, setAiVoice] = useState<string>('Kore');
  const [localVoices, setLocalVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedLocalVoice, setSelectedLocalVoice] = useState<string>('');
  const [localRate, setLocalRate] = useState<number>(0.95);

  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [chunkProgress, setChunkProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Refs for safe cancellation & playback continuity
  const sessionIdRef = useRef<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeUrlRef = useRef<string | null>(null);
  const prefetchCacheRef = useRef<Map<string, Promise<string>>>(new Map());
  const localChunksRef = useRef<string[]>([]);
  const localIdxRef = useRef<number>(0);

  // Track active document language (synced with 16-language selector)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncLang = () => setActiveLang(getCurrentDocLang());
    syncLang();
    const obs = new MutationObserver(syncLang);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    return () => obs.disconnect();
  }, []);

  // Load browser speechSynthesis voices prioritized by activeLang
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices();
      if (!all.length) return;
      const matching = all.filter((v) => v.lang.toLowerCase().startsWith(activeLang));
      const sorted =
        matching.length > 0
          ? [...matching, ...all.filter((v) => !v.lang.toLowerCase().startsWith(activeLang))]
          : all;
      setLocalVoices(sorted);
      setSelectedLocalVoice(matching[0]?.name ?? sorted[0]?.name ?? '');
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [activeLang]);

  const stopAll = () => {
    sessionIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current = null;
    }
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
      activeUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setStatus('idle');
    setChunkProgress(null);
  };

  // Stop when source text or language changes, or on unmount
  useEffect(() => {
    stopAll();
    setError(null);
    return () => {
      stopAll();
    };
  }, [text, activeLang]);

  const fetchAiChunkAudio = async (chunkText: string, voice: string, langCode: string): Promise<string> => {
    const cacheKey = `${langCode}::${voice}::${chunkText}`;
    const existing = prefetchCacheRef.current.get(cacheKey);
    if (existing) return existing;

    const promise = (async () => {
      let textToSpeak = chunkText;
      if (langCode && langCode !== 'pl') {
        const [translated] = await translateStrings([chunkText], langCode);
        if (translated && translated.trim()) {
          textToSpeak = translated;
        }
      }
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToSpeak, voice, lang: langCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        prefetchCacheRef.current.delete(cacheKey);
        throw new Error(data.error || `Błąd serwera TTS (${res.status})`);
      }
      if (!data.audioBase64) {
        prefetchCacheRef.current.delete(cacheKey);
        throw new Error('Brak strumienia audio w odpowiedzi AI TTS.');
      }
      return data.audioBase64 as string;
    })();

    prefetchCacheRef.current.set(cacheKey, promise);
    // Keep cache bounded
    if (prefetchCacheRef.current.size > 16) {
      const firstKey = prefetchCacheRef.current.keys().next().value;
      if (firstKey) prefetchCacheRef.current.delete(firstKey);
    }
    return promise;
  };

  const playAiOnline = async () => {
    stopAll();
    setError(null);
    const chunks = splitIntoChunks(text, 1450);
    if (chunks.length === 0) return;

    const mySession = sessionIdRef.current;

    const playChunkAt = async (idx: number) => {
      if (sessionIdRef.current !== mySession) return;
      if (idx >= chunks.length) {
        setStatus('idle');
        setChunkProgress(null);
        return;
      }

      setStatus('loading');
      setChunkProgress({ current: idx + 1, total: chunks.length });

      try {
        const base64 = await fetchAiChunkAudio(chunks[idx], aiVoice, activeLang);
        if (sessionIdRef.current !== mySession) return;

        // Prefetch next chunk in background while playing current one
        if (idx + 1 < chunks.length) {
          fetchAiChunkAudio(chunks[idx + 1], aiVoice, activeLang).catch(() => {});
        }

        if (activeUrlRef.current) {
          URL.revokeObjectURL(activeUrlRef.current);
        }
        const wavUrl = base64ToWavUrl(base64, 'audio/wav');
        activeUrlRef.current = wavUrl;

        const audio = new Audio(wavUrl);
        audioRef.current = audio;

        audio.onended = () => {
          if (sessionIdRef.current !== mySession) return;
          playChunkAt(idx + 1);
        };
        audio.onerror = () => {
          if (sessionIdRef.current !== mySession) return;
          setError('Nie udało się odtworzyć wygenerowanego pliku WAV.');
          setStatus('idle');
          setChunkProgress(null);
        };

        setStatus('playing');
        await audio.play();
      } catch (err) {
        if (sessionIdRef.current !== mySession) return;
        setError(err instanceof Error ? err.message : 'Błąd lektora AI TTS online.');
        setStatus('idle');
        setChunkProgress(null);
      }
    };

    playChunkAt(0);
  };

  const playLocalBrowser = () => {
    stopAll();
    setError(null);

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setError('Twoja przeglądarka nie obsługuje lokalnego syntezatora mowy (Web Speech API).');
      return;
    }

    const chunks = splitIntoChunks(text, 340);
    if (chunks.length === 0) return;

    const mySession = sessionIdRef.current;
    localChunksRef.current = chunks;
    localIdxRef.current = 0;
    const langMeta = getLanguageMeta(activeLang);

    const speakNext = async (idx: number) => {
      if (sessionIdRef.current !== mySession) return;
      if (idx >= chunks.length) {
        setStatus('idle');
        setChunkProgress(null);
        return;
      }

      localIdxRef.current = idx;
      setChunkProgress({ current: idx + 1, total: chunks.length });

      let spokenText = chunks[idx];
      if (activeLang !== 'pl') {
        setStatus('loading');
        try {
          const [tr] = await translateStrings([spokenText], activeLang);
          if (sessionIdRef.current !== mySession) return;
          if (tr && tr.trim()) spokenText = tr;
        } catch {
          // Speak original if translation fails
        }
      }

      setStatus('playing');
      const utter = new SpeechSynthesisUtterance(spokenText);
      utter.lang = langMeta.bcp47;
      utter.rate = localRate;
      const chosen = localVoices.find((v) => v.name === selectedLocalVoice);
      if (chosen) utter.voice = chosen;

      utter.onend = () => {
        if (sessionIdRef.current !== mySession) return;
        speakNext(idx + 1);
      };
      utter.onerror = (ev) => {
        if (sessionIdRef.current !== mySession) return;
        if (ev.error === 'interrupted' || ev.error === 'canceled') return;
        setError('Lektor przeglądarkowy napotkał błąd odtwarzania.');
        setStatus('idle');
        setChunkProgress(null);
      };

      window.speechSynthesis.speak(utter);
    };

    speakNext(0);
  };

  const handlePlayOrResume = () => {
    if (status === 'paused') {
      if (engine === 'ai-online' && audioRef.current) {
        audioRef.current.play().catch(() => {});
        setStatus('playing');
        return;
      }
      if (engine === 'local-browser' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.resume();
        setStatus('playing');
        return;
      }
    }

    if (engine === 'ai-online') {
      playAiOnline();
    } else {
      playLocalBrowser();
    }
  };

  const handlePause = () => {
    if (status !== 'playing') return;
    if (engine === 'ai-online' && audioRef.current) {
      audioRef.current.pause();
      setStatus('paused');
    } else if (engine === 'local-browser' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
      setStatus('paused');
    }
  };

  const switchEngine = (next: TtsEngine) => {
    if (next === engine) return;
    stopAll();
    setError(null);
    setEngine(next);
  };

  const activeLangVoiceCount = useMemo(
    () => localVoices.filter((v) => v.lang.toLowerCase().startsWith(activeLang)).length,
    [localVoices, activeLang]
  );

  return (
    <div className={`border border-[#DFD8CA] bg-[#F5F1E8] ${compact ? 'p-3' : 'p-4'} space-y-3`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Engine Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-0.5 bg-[#E7E1D6] border border-[#D5CCBC] rounded">
            <button
              type="button"
              onClick={() => switchEngine('ai-online')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                engine === 'ai-online'
                  ? 'bg-[#8C3B1A] text-[#FBF9F5]'
                  : 'text-[#44403C] hover:text-[#1C1917]'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Lektor AI TTS (Online)</span>
            </button>
            <button
              type="button"
              onClick={() => switchEngine('local-browser')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                engine === 'local-browser'
                  ? 'bg-[#1C1917] text-[#FBF9F5]'
                  : 'text-[#44403C] hover:text-[#1C1917]'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Lektor lokalny (Przeglądarka)</span>
            </button>
          </div>

          {/* Voice / Speed Controls */}
          {engine === 'ai-online' ? (
            <select
              aria-label="Wybierz głos AI TTS"
              value={aiVoice}
              onChange={(e) => {
                setAiVoice(e.target.value);
                if (status !== 'idle') stopAll();
              }}
              className="px-2.5 py-1.5 text-xs bg-[#FBF9F5] border border-[#D5CCBC] rounded text-[#1C1917] focus:outline-none focus:border-[#8C3B1A]"
            >
              {GEMINI_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  Głos AI: {v.label}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                aria-label="Wybierz głos przeglądarki"
                value={selectedLocalVoice}
                onChange={(e) => {
                  setSelectedLocalVoice(e.target.value);
                  if (status !== 'idle') stopAll();
                }}
                className="px-2.5 py-1.5 text-xs bg-[#FBF9F5] border border-[#D5CCBC] rounded text-[#1C1917] max-w-[210px] truncate focus:outline-none focus:border-[#8C3B1A]"
              >
                {localVoices.length === 0 ? (
                  <option value="">Domyślny głos systemowy ({getLanguageMeta(activeLang).bcp47})</option>
                ) : (
                  localVoices.slice(0, activeLangVoiceCount > 0 ? activeLangVoiceCount + 4 : 10).map((v) => (
                    <option key={`${v.name}-${v.lang}`} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))
                )}
              </select>
              <select
                aria-label="Tempo czytania"
                value={localRate}
                onChange={(e) => setLocalRate(Number(e.target.value))}
                className="px-2 py-1.5 text-xs font-mono bg-[#FBF9F5] border border-[#D5CCBC] rounded text-[#1C1917] focus:outline-none focus:border-[#8C3B1A]"
              >
                {LOCAL_RATES.map((r) => (
                  <option key={r} value={r}>
                    {r.toFixed(2).replace(/\.00$/, '')}×
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Transport Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {chunkProgress && (
            <span className="font-mono text-[11px] text-[#57534E] tabular-nums whitespace-nowrap">
              {status === 'loading' ? 'Generowanie' : status === 'paused' ? 'Wstrzymano' : 'Czyta'} ·{' '}
              {chunkProgress.current}/{chunkProgress.total}
            </span>
          )}

          {status === 'playing' ? (
            <button
              type="button"
              onClick={handlePause}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#1C1917] text-[#FBF9F5] rounded hover:bg-[#8C3B1A] transition-colors whitespace-nowrap shrink-0"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pauza</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePlayOrResume}
              disabled={!text.trim() || status === 'loading'}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#8C3B1A] text-[#FBF9F5] rounded hover:bg-[#732F14] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {status === 'loading' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>
                {status === 'loading'
                  ? 'Synteza AI...'
                  : status === 'paused'
                    ? 'Wznów'
                    : label || 'Odsłuchaj tekst'}
              </span>
            </button>
          )}

          {status !== 'idle' && (
            <button
              type="button"
              onClick={stopAll}
              title="Zatrzymaj odtwarzanie"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#D5CCBC] text-[#44403C] hover:text-[#1C1917] hover:bg-[#E7E1D6] rounded transition-colors whitespace-nowrap shrink-0"
            >
              <Square className="w-3 h-3" />
              <span>Stop</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#DFD8CA] text-xs text-[#8C3B1A]">
          <div className="flex items-start gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
          {engine === 'ai-online' && (
            <button
              type="button"
              onClick={() => {
                setEngine('local-browser');
                setError(null);
              }}
              className="text-[#1C1917] underline underline-offset-2 hover:text-[#8C3B1A] whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              Przełącz na lektor lokalny
            </button>
          )}
        </div>
      )}
    </div>
  );
}
