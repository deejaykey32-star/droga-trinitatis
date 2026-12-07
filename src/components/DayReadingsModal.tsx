import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Loader2,
  X,
} from 'lucide-react';
import {
  getBlogDayNumber,
  getWnrExternalLinks,
  LoadedDayReadings,
  loadFullReadingsForBlogDay,
  SINGLE_PELIGRIM_OPTIONS,
  SinglePeligrimOptionId,
} from '../data/readingsLoader';
import { PilgrimageDay } from '../data/types';
import { TtsAudioPlayer } from './TtsAudioPlayer';

export type ReaderTabId = 'summary' | 'wnr' | 'nowyrhz' | 'b1' | 'b2' | 'b3' | 'b4';

interface DayReadingsModalProps {
  day: PilgrimageDay;
  displayDate?: string;
  activeVariant: SinglePeligrimOptionId;
  initialTab?: ReaderTabId;
  onChangeVariant: (opt: SinglePeligrimOptionId) => void;
  onNavigateDay: (delta: -1 | 1) => void;
  canPrev: boolean;
  canNext: boolean;
  onClose: () => void;
}

const LORD_PRAYER =
  'Ojcze nasz, któryś jest w niebie, święć się imię Twoje; przyjdź królestwo Twoje; bądź wola Twoja jako w niebie, tak i na ziemi. Chleba naszego powszedniego daj nam dzisiaj; i odpuść nam nasze winy, jako i my odpuszczamy naszym winowajcom; i nie wódź nas na pokuszenie, ale nas zbaw ode złego. Amen.';

const GLORY_BE =
  'Chwała Ojcu i Synowi, i Duchowi Świętemu. Jak była na początku, teraz i zawsze, i na wieki wieków. Amen.';

const FATIMA_PRAYER =
  'O mój Jezu, przebacz nam nasze grzechy, zachowaj nas od ognia piekielnego, zaprowadź wszystkie dusze do nieba i dopomóż szczególnie tym, którzy najbardziej potrzebują Twojego miłosierdzia.';

function cleanBibliaContentForSpeech(raw: string): string {
  const c = raw || '';
  const idx = c.search(/\n##\s*2\.\s/);
  const scripture = idx === -1 ? c : c.slice(0, idx);
  const commentary = idx === -1 ? '' : c.slice(idx);

  const cleanScripture = scripture
    .split('\n')
    .filter((line) => !/^\s*#/.test(line))
    .join('\n')
    .replace(/<werset\s+nr\s*=\s*"?\s*(?:\*\*\s*\d+[a-z]?\s*\*\*|\d+[a-z]?)?\s*"?\s*\/?>?/gi, ' ')
    .replace(/<\/?[a-z][^>]*>/gi, ' ')
    .replace(/«««?[^»]*»»»?/g, ' ')
    .replace(/\*\*\s*\d+[a-z]?(?:\s*[–-]\s*\d+[a-z]?)?\s*\*\*/gi, ' ')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, '')
    .replace(/^\s*\d+[a-z]?\s+(?=[\p{L}„«"—–\-\[\(])/gmu, '')
    .replace(/Słowo nauki i świadectwa wiary z księgi:\s*[^.]+\.\s*/gi, '')
    .replace(/\(\s*\)|<\s*>|\[\s*\]/g, ' ')
    .replace(/[<>\[\]]/g, '')
    .replace(/^\s*-{3,}\s*$/gm, '')
    .replace(/[*_]/g, '')
    .replace(/(^|\s)\.\s*(?=\s|$)/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim();

  const cleanCommentary = commentary
    .split('\n')
    .map((line) => {
      if (/^\s*#{1,6}\s*/.test(line)) return '';
      return line
        .replace(/^\s*(?:\d+\.|[-•*])\s+/, '')
        .replace(/^\s*>\s?/, '');
    })
    .join('\n')
    .replace(/^\s*-{3,}\s*$/gm, '')
    .replace(/\s*\((?:(?:por\.\s*)?(?:ww?\.|KKK|rozdz(?:iały|iał)?\.?|[1-4]?\s*\p{Lu}\p{Ll}{0,5})\s*\d[^()]*|\d+\s*,\s*\d[^()]*)\)/gu, '')
    .replace(/\s*[–-]\s*(?:[1-4]\s*)?\p{Lu}\p{Ll}{0,4}\s+\d+(?:\s*,\s*\d+(?:\s*[–-]\s*\d+)?)?(?=\))/gu, '')
    .replace(/[Ͱ-Ͽἀ-῿֐-׿]+/g, ' ')
    .replace(/\(\s*[,;\s]*\)/g, ' ')
    .replace(/[*_]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')
    .trim();

  return [cleanScripture, cleanCommentary].filter(Boolean).join('\n\n');
}

function renderCleanParagraphs(raw: string) {
  const blocks = raw
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, idx) => {
    if (block.startsWith('### ')) {
      return (
        <h4 key={idx} className="text-lg font-serif font-semibold text-[#1C1917] pt-3">
          {block.replace(/^###\s+/, '')}
        </h4>
      );
    }
    if (block.startsWith('## ')) {
      return (
        <h3
          key={idx}
          className="text-xl font-serif font-semibold text-[#8C3B1A] pt-4 border-t border-[#E5DEC9]"
        >
          {block.replace(/^##\s+/, '')}
        </h3>
      );
    }
    if (block.startsWith('# ')) {
      return (
        <h3 key={idx} className="text-2xl font-serif font-semibold text-[#1C1917] pt-2">
          {block.replace(/^#\s+/, '')}
        </h3>
      );
    }
    if (block === '---') {
      return <hr key={idx} className="border-[#DFD8CA] my-4" />;
    }
    return (
      <p key={idx} className="text-[15.5px] leading-[1.82] text-[#292524] whitespace-pre-line">
        {block}
      </p>
    );
  });
}

export function DayReadingsModal({
  day,
  displayDate,
  activeVariant,
  initialTab = 'wnr',
  onChangeVariant,
  onNavigateDay,
  canPrev,
  canNext,
  onClose,
}: DayReadingsModalProps) {
  const effectiveDate = displayDate || day.date;
  const [activeTab, setActiveTab] = useState<ReaderTabId>(initialTab);
  const [readings, setReadings] = useState<LoadedDayReadings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const blogDay = getBlogDayNumber(day.order, activeVariant);
  const extLinks = getWnrExternalLinks(blogDay);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    loadFullReadingsForBlogDay(blogDay)
      .then((data) => {
        if (!cancelled) {
          setReadings(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Błąd wczytywania tekstów.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [blogDay]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const plainTextForActiveTab = useMemo(() => {
    if (activeTab === 'summary') {
      const distancePart =
        day.distanceKm > 0
          ? `Dystans pieszy: ${day.distanceKm} kilometrów.`
          : day.seaDistanceKm
            ? `Przeprawa morska: ${day.seaDistanceKm} kilometrów, zero kilometrów pieszo.`
            : 'Dzień zatrzymania fizycznego, zero kilometrów.';
      const parts = [
        `Dzień ${day.dayLabel}, data ${effectiveDate}.`,
        `Odcinek i trasa: ${day.route}.`,
        distancePart,
        `Miejsce postoju i nocleg: ${day.overnight}.`,
        `Uwagi i symbolika dnia: ${day.notes}`,
      ];
      if (readings) {
        parts.push(
          `Teksty duchowe z wnr365.pages.dev na dzień bloga ${readings.blogDay} (${readings.blogDate}).`,
          `WnR365, Widoki na Raj: ${readings.wnr.title}.`,
          `Nowy RHZ365, ${readings.nowyRhz.cycleLabel}: ${readings.nowyRhz.title}${
            readings.nowyRhz.ref ? `, fragment ${readings.nowyRhz.ref}` : ''
          }.${readings.nowyRhz.meditation ? ` ${readings.nowyRhz.meditation}` : ''}`,
          `Biblia365, cztery cykle czytań: ${readings.biblia
            .map((b) => `Cykl ${b.year}: ${b.passage}`)
            .join('; ')}.`
        );
      }
      return parts.filter(Boolean).join('\n\n');
    }

    if (!readings) return '';
    if (activeTab === 'wnr') {
      const cleanWnr = (readings.wnr.content || '')
        .replace(/Widoki na Raj\s*[—–\-|•,]\s*(?:WnR365|Widoki na Raj 365)(?:\s*[—–\-|•,]?\s*eMBiK365(?:\s*[—–\-|•,]\s*(?:widokinaraj\.pl|Widoki na Raj,?\s*pl))?|\s*\(Dzień\s*\d+\))?/gi, ' ')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
      return `${readings.wnr.title}\n\n${cleanWnr}`;
    }
    if (activeTab === 'nowyrhz') {
      const r = readings.nowyRhz;
      const hailMarys = r.hailMaryClauses
        .map(
          (cl) =>
            `Zdrowaś Maryjo, łaski pełna, Pan z Tobą, błogosławionaś Ty między niewiastami i błogosławiony owoc żywota Twojego, Jezus, ${cl.trim().replace(/\.+$/, '')}. Święta Maryjo, Matko Boża, módl się za nami grzesznymi, teraz i w godzinę śmierci naszej. Amen.`
        )
        .join('\n');
      return [
        r.title,
        r.cycleLabel,
        r.breakDescription || '',
        `Pismo Święte (${r.ref}):\n${r.passage}`,
        `Rozważanie:\n${r.meditation}`,
        LORD_PRAYER,
        hailMarys,
        GLORY_BE,
        FATIMA_PRAYER,
        r.prayer || '',
      ]
        .filter(Boolean)
        .join('\n\n');
    }
    const idx = Number(activeTab.slice(1)) - 1;
    const b = readings.biblia[idx];
    return cleanBibliaContentForSpeech(b.content);
  }, [readings, activeTab, day, effectiveDate]);

  const activeExternalUrl =
    activeTab === 'summary'
      ? extLinks.peligrim365
      : activeTab === 'wnr'
        ? extLinks.wnr365
        : activeTab === 'nowyrhz'
          ? extLinks.nowyRhz365
          : extLinks.biblia365;

  const handleCopy = async () => {
    if (!plainTextForActiveTab) return;
    try {
      await navigator.clipboard.writeText(plainTextForActiveTab);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in sandboxed iframe
    }
  };

  const tabs: { id: ReaderTabId; label: string }[] = [
    { id: 'summary', label: 'Cały opis dnia' },
    { id: 'wnr', label: 'WnR365' },
    { id: 'nowyrhz', label: 'Nowy RHZ365' },
    { id: 'b1', label: 'Biblia · Cykl 1' },
    { id: 'b2', label: 'Biblia · Cykl 2' },
    { id: 'b3', label: 'Biblia · Cykl 3' },
    { id: 'b4', label: 'Biblia · Cykl 4' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1C1917]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Teksty dnia: Dzień ${day.dayLabel} (${effectiveDate})`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl h-full bg-[#FBF9F5] border-l border-[#D5CCBC] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-5 sm:px-8 py-4 border-b border-[#DFD8CA] bg-[#F2EDE4] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] font-mono tabular-nums">
              <span className="text-[#8C3B1A] font-medium">
                Dzień {day.dayLabel} · {effectiveDate}
                {displayDate && displayDate !== day.date ? ` (kanonicznie ${day.date})` : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {day.distanceKm > 0
                  ? `${day.distanceKm} km`
                  : day.seaDistanceKm
                    ? `${day.seaDistanceKm} km morzem`
                    : '0 km (postój)'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Blog wnr365.pages.dev: Dzień {blogDay} – {readings?.blogDate || '...'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-serif font-semibold text-[#1C1917] mt-1 leading-tight">
              {day.route}
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">{day.overnight}</p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateDay(-1)}
              disabled={!canPrev}
              title="Poprzedni dzień"
              className="p-2 text-[#44403C] hover:text-[#1C1917] hover:bg-[#E7E1D6] rounded disabled:opacity-35 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateDay(1)}
              disabled={!canNext}
              title="Następny dzień"
              className="p-2 text-[#44403C] hover:text-[#1C1917] hover:bg-[#E7E1D6] rounded disabled:opacity-35 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Zamknij czytnik"
              className="p-2 text-[#44403C] hover:text-[#1C1917] hover:bg-[#E7E1D6] rounded transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Peligrim 365 Variant Selector + External Links & Copy */}
        <div className="px-5 sm:px-8 py-3 border-b border-[#DFD8CA] bg-[#FBF9F5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[#57534E] mr-1">Wariant Peligrim 365:</span>
            {SINGLE_PELIGRIM_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeVariant(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  activeVariant === opt.id
                    ? 'bg-[#8C3B1A] text-[#FBF9F5]'
                    : 'bg-[#F2EDE4] text-[#44403C] hover:bg-[#E7E1D6]'
                }`}
              >
                {opt.shortLabel}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={activeExternalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#D5CCBC] rounded text-[#1E3A8A] hover:bg-[#F2EDE4] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Źródło wnr365.pages.dev</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={extLinks.peligrim365}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#D5CCBC] rounded text-[#44403C] hover:text-[#1C1917] hover:bg-[#F2EDE4] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Peligrim 365</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={handleCopy}
              disabled={loading || !readings}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-[#D5CCBC] rounded text-[#1C1917] hover:bg-[#F2EDE4] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#1C4532]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Skopiowano' : 'Kopiuj'}</span>
            </button>
          </div>
        </div>

        {/* Dual-Engine TTS Audio Bar (AI TTS Online + Local Browser TTS) */}
        <div className="px-5 sm:px-8 py-2.5 border-b border-[#DFD8CA] bg-[#FBF9F5]">
          <TtsAudioPlayer
            text={plainTextForActiveTab}
            compact
            label="Odsłuchaj bieżący tekst"
          />
        </div>

        {/* Section Tabs */}
        <div className="px-5 sm:px-8 py-2 border-b border-[#DFD8CA] bg-[#F5F1E8] flex items-center gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#1C1917] text-[#FBF9F5]'
                  : 'text-[#44403C] hover:text-[#1C1917] hover:bg-[#EAE4D7]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Reading Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-10 py-8">
          {day.isLeapDay && (
            <div className="mb-6 p-4 border border-[#8C3B1A]/35 bg-[#F2EDE4] text-xs text-[#44403C] leading-relaxed">
              <strong className="text-[#8C3B1A]">Rok przestępny (29 lutego · Golgota):</strong> Zgodnie z kalendarzem{' '}
              <em>wnr365.pages.dev</em>, dzień 29 lutego korzysta z czytań przypisanych dla 28 lutego przy zachowaniu
              całodziennego zatrzymania modlitewnego w Bazylice Grobu Pańskiego w Jerozolimie (0 km).
            </div>
          )}

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center text-[#57534E] gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-[#8C3B1A]" />
              <span className="text-sm">Wczytywanie pełnych tekstów z archiwum wnr365.pages.dev...</span>
            </div>
          ) : error ? (
            <div className="py-12 text-center text-sm text-[#8C3B1A]">{error}</div>
          ) : readings ? (
            <div className="max-w-2xl mx-auto space-y-5">
              {/* TAB 0: Cały opis dnia */}
              {activeTab === 'summary' && (
                <>
                  <div className="border-b border-[#DFD8CA] pb-4">
                    <div className="text-xs font-mono text-[#8C3B1A]">
                      Pełny opis etapu i czytań · Dzień {day.dayLabel} ({effectiveDate})
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-serif font-semibold text-[#1C1917] mt-1.5 leading-snug">
                      {day.route}
                    </h3>
                  </div>

                  <div className="border border-[#DFD8CA] bg-[#F2EDE4]/60 p-5 space-y-3 text-sm">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-[#DFD8CA]">
                      <div>
                        <div className="text-xs text-[#57534E]">Dystans</div>
                        <div className="font-mono font-medium text-[#1C1917] mt-0.5 tabular-nums">
                          {day.distanceKm > 0
                            ? `${day.distanceKm} km pieszo`
                            : day.seaDistanceKm
                              ? `0 km pieszo · ${day.seaDistanceKm} km morzem`
                              : '0 km (zatrzymanie fizyczne)'}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[#57534E]">Miejsce postoju (nocleg)</div>
                        <div className="font-medium text-[#1C1917] mt-0.5">{day.overnight}</div>
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-[#57534E] mb-1">Uwagi i symbolika dnia</div>
                      <p className="text-[15.5px] leading-[1.75] text-[#292524]">{day.notes}</p>
                    </div>
                  </div>

                  <div className="space-y-4 pt-2">
                    <div className="text-xs font-mono text-[#57534E]">
                      Zestawienie tekstów dnia (wnr365.pages.dev · Blog Dzień {readings.blogDay}/365 – {readings.blogDate})
                    </div>

                    <div className="border-t border-[#DFD8CA] pt-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#1C1917]">WnR365 · Widoki na Raj</span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('wnr')}
                          className="text-xs font-medium text-[#8C3B1A] hover:underline underline-offset-2 whitespace-nowrap shrink-0"
                        >
                          Otwórz pełny tekst →
                        </button>
                      </div>
                      <p className="text-[15px] text-[#292524]">{readings.wnr.title}</p>
                    </div>

                    <div className="border-t border-[#DFD8CA] pt-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#8C3B1A]">
                          Nowy RHZ365 · {readings.nowyRhz.cycleLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('nowyrhz')}
                          className="text-xs font-medium text-[#8C3B1A] hover:underline underline-offset-2 whitespace-nowrap shrink-0"
                        >
                          Otwórz tajemnicę i dziesiątkę →
                        </button>
                      </div>
                      <p className="text-[15px] font-medium text-[#1C1917]">
                        {readings.nowyRhz.title}
                        {readings.nowyRhz.ref ? ` (${readings.nowyRhz.ref})` : ''}
                      </p>
                      {readings.nowyRhz.meditation && (
                        <p className="text-sm leading-relaxed text-[#44403C]">{readings.nowyRhz.meditation}</p>
                      )}
                    </div>

                    <div className="border-t border-[#DFD8CA] pt-3 space-y-2">
                      <div className="text-xs font-semibold text-[#1E3A8A]">Biblia365 · Cztery cykle czytań</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {readings.biblia.map((b, idx) => (
                          <button
                            key={b.year}
                            type="button"
                            onClick={() => setActiveTab(`b${idx + 1}` as ReaderTabId)}
                            className="p-3 text-left border border-[#DFD8CA] bg-[#F5F1E8]/60 hover:bg-[#F2EDE4] transition-colors"
                          >
                            <div className="text-[11px] font-mono text-[#1E3A8A]">
                              Cykl {b.year} · {b.category}
                            </div>
                            <div className="text-sm font-medium text-[#1C1917] mt-0.5">{b.passage}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* TAB 1: WnR365 */}
              {activeTab === 'wnr' && (
                <>
                  <div className="border-b border-[#DFD8CA] pb-4">
                    <div className="text-xs font-mono text-[#8C3B1A]">
                      WnR365 · Widoki na Raj · Blog Dzień {readings.blogDay}/365 ({readings.blogDate})
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-serif font-semibold text-[#1C1917] mt-1.5 leading-snug">
                      {readings.wnr.title}
                    </h3>
                    {readings.wnr.subTitle && (
                      <p className="text-xs text-[#57534E] mt-1.5">{readings.wnr.subTitle}</p>
                    )}
                  </div>
                  <div className="space-y-4">{renderCleanParagraphs(readings.wnr.content)}</div>
                </>
              )}

              {/* TAB 2: Nowy RHZ365 */}
              {activeTab === 'nowyrhz' && (
                <>
                  <div className="border-b border-[#DFD8CA] pb-4">
                    <div className="text-xs font-mono text-[#8C3B1A]">
                      Nowy RHZ365 · {readings.nowyRhz.cycleLabel}
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-serif font-semibold text-[#1C1917] mt-1.5 leading-snug">
                      {readings.nowyRhz.title}
                    </h3>
                    <p className="text-xs text-[#57534E] mt-1.5">
                      {readings.nowyRhz.subtitle} · Siglum: {readings.nowyRhz.ref}
                    </p>
                  </div>

                  {readings.nowyRhz.isBreak && readings.nowyRhz.breakDescription && (
                    <div className="p-4 border border-[#DFD8CA] bg-[#F2EDE4] text-sm leading-relaxed text-[#292524]">
                      <div className="font-semibold text-[#8C3B1A] mb-1">
                        Przerwa modlitewna w Nowym RHZ365 · Kolejny cykl: {readings.nowyRhz.nextCycleDate}
                      </div>
                      <p>{readings.nowyRhz.breakDescription}</p>
                    </div>
                  )}

                  {readings.nowyRhz.passage && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-[#1C1917] tracking-wide">
                        Pismo Święte ({readings.nowyRhz.ref})
                      </h4>
                      <div className="p-4 border border-[#DFD8CA] bg-[#F5F1E8]/80 font-serif text-[17px] italic leading-relaxed text-[#1C1917] whitespace-pre-line">
                        {readings.nowyRhz.passage}
                      </div>
                    </div>
                  )}

                  {readings.nowyRhz.meditation && (
                    <div className="space-y-2 pt-2">
                      <h4 className="text-sm font-semibold text-[#1C1917] tracking-wide">Rozważanie Tajemnicy</h4>
                      {renderCleanParagraphs(readings.nowyRhz.meditation)}
                    </div>
                  )}

                  <div className="border-t border-[#DFD8CA] pt-5 space-y-2">
                    <h4 className="text-sm font-semibold text-[#1C1917]">Modlitwa Pańska (Ojcze nasz)</h4>
                    <p className="text-[15px] leading-relaxed text-[#44403C]">{LORD_PRAYER}</p>
                  </div>

                  {readings.nowyRhz.hailMaryClauses.length > 0 && (
                    <div className="border-t border-[#DFD8CA] pt-5 space-y-3">
                      <h4 className="text-sm font-semibold text-[#1C1917]">
                        10 Modlitw Zdrowaś Maryjo (z dopowiedzeniami po słowie „Jezus”)
                      </h4>
                      <ol className="space-y-2.5 text-[14.5px] leading-relaxed text-[#292524]">
                        {readings.nowyRhz.hailMaryClauses.map((clause, idx) => {
                          const trimmed = clause.trim();
                          const withPunct = /[.!?…”»"]$/.test(trimmed) ? trimmed : `${trimmed}.`;
                          return (
                            <li key={idx} className="pb-2 border-b border-[#EBE5DA] last:border-b-0">
                              <span className="font-mono text-xs text-[#8C3B1A] mr-2 tabular-nums">
                                {String(idx + 1).padStart(2, '0')}.
                              </span>
                              Zdrowaś Maryjo, łaski pełna, Pan z Tobą, błogosławionaś Ty między niewiastami i
                              błogosławiony owoc żywota Twojego, Jezus,{' '}
                              <strong className="font-semibold text-[#1C1917]">{withPunct}</strong> Święta Maryjo, Matko
                              Boża, módl się za nami grzesznymi teraz i w godzinę śmierci naszej. Amen.
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  )}

                  <div className="border-t border-[#DFD8CA] pt-5 space-y-3 text-[14.5px] leading-relaxed text-[#44403C]">
                    <div>
                      <span className="font-semibold text-[#1C1917]">Chwała Ojcu: </span>
                      {GLORY_BE}
                    </div>
                    <div>
                      <span className="font-semibold text-[#1C1917]">Modlitwa Fatimska: </span>
                      {FATIMA_PRAYER}
                    </div>
                    {readings.nowyRhz.prayer && (
                      <div className="pt-2 border-t border-[#EBE5DA]">
                        <div className="font-semibold text-[#8C3B1A] mb-1">Modlitwa owocu tajemnicy</div>
                        <p className="text-[#1C1917]">{readings.nowyRhz.prayer}</p>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* TABS 3–6: Biblia365 Cykl 1–4 */}
              {(activeTab === 'b1' || activeTab === 'b2' || activeTab === 'b3' || activeTab === 'b4') &&
                (() => {
                  const cycleIdx = Number(activeTab.slice(1)) - 1;
                  const b = readings.biblia[cycleIdx];
                  return (
                    <>
                      <div className="border-b border-[#DFD8CA] pb-4">
                        <div className="flex items-center gap-2 text-xs font-mono text-[#1E3A8A]">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>
                            Biblia365 · Cykl {b.year} z 4 · {b.category} · Blog Dzień {readings.blogDay}/365 (
                            {readings.blogDate})
                          </span>
                        </div>
                        <h3 className="text-2xl sm:text-3xl font-serif font-semibold text-[#1C1917] mt-1.5 leading-snug">
                          {b.passage}
                        </h3>
                      </div>
                      <div className="space-y-4">{renderCleanParagraphs(b.content)}</div>
                    </>
                  );
                })()}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
