import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Pause,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import { getLanguageMeta, translateStrings } from '../utils/translator';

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
  const deduped: string[] = [];
  for (const c of chunks) {
    const trimmed = c.trim();
    if (!trimmed) continue;
    const norm = trimmed.toLowerCase().replace(/\s+/g, ' ');
    const prevNorm = deduped.length > 0 ? deduped[deduped.length - 1].toLowerCase().replace(/\s+/g, ' ') : '';
    if (norm !== prevNorm) {
      deduped.push(trimmed);
    }
  }
  return deduped;
}

export function TtsAudioPlayer({ text, label, compact = false }: TtsAudioPlayerProps) {
  const [activeLang, setActiveLang] = useState<string>(() => getCurrentDocLang());
  const [localVoices, setLocalVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedLocalVoice, setSelectedLocalVoice] = useState<string>('');
  const [localRate, setLocalRate] = useState<number>(0.95);

  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [chunkProgress, setChunkProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sessionIdRef = useRef<number>(0);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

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
    const langMeta = getLanguageMeta(activeLang);

    const speakNext = async (idx: number) => {
      if (sessionIdRef.current !== mySession) return;
      if (idx >= chunks.length) {
        setStatus('idle');
        setChunkProgress(null);
        return;
      }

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
      activeUtteranceRef.current = utter;
      utter.lang = langMeta.bcp47;
      utter.rate = localRate;
      const chosen = localVoices.find((v) => v.name === selectedLocalVoice);
      if (chosen) utter.voice = chosen;

      let settled = false;

      utter.onend = () => {
        if (settled || sessionIdRef.current !== mySession) return;
        settled = true;
        speakNext(idx + 1);
      };
      utter.onerror = (ev) => {
        if (settled || sessionIdRef.current !== mySession) return;
        settled = true;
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
    if (status === 'paused' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
      setStatus('playing');
      return;
    }
    playLocalBrowser();
  };

  const handlePause = () => {
    if (status !== 'playing') return;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
      setStatus('paused');
    }
  };

  const activeLangVoiceCount = useMemo(
    () => localVoices.filter((v) => v.lang.toLowerCase().startsWith(activeLang)).length,
    [localVoices, activeLang]
  );

  return (
    <div className={`border border-[#DFD8CA] bg-[#F5F1E8] ${compact ? 'p-3' : 'p-4'} space-y-3`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Local Browser TTS Label & Voice/Speed Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#1C1917] text-[#FBF9F5] rounded whitespace-nowrap shrink-0">
            <Volume2 className="w-3.5 h-3.5" />
            <span>Lektor (Przeglądarka)</span>
          </div>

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
        </div>

        {/* Transport Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {chunkProgress && (
            <span className="font-mono text-[11px] text-[#57534E] tabular-nums whitespace-nowrap">
              {status === 'loading' ? 'Tłumaczenie' : status === 'paused' ? 'Wstrzymano' : 'Czyta'} ·{' '}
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
                  ? 'Przygotowanie...'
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
        <div className="flex items-start gap-1.5 pt-2 border-t border-[#DFD8CA] text-xs text-[#8C3B1A]">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
