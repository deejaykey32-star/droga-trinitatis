import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, CalendarClock, Download, Loader2, Moon, Printer, Sun } from 'lucide-react';
import { CartographicMap } from './components/CartographicMap';
import { DayReadingsModal, ReaderTabId } from './components/DayReadingsModal';
import { CalendarModifierMode, ScheduleSection } from './components/ScheduleSection';
import { StageBalanceSection } from './components/StageBalanceSection';
import { TheologySection } from './components/TheologySection';
import {
  findCanonicalDayForDate,
  getShiftedDateForDay,
  parseIsoDateInput,
  toIsoDateInput,
} from './data/calendarUtils';
import { ALL_DAYS, computeStageBalances } from './data/pilgrimageData';
import {
  getBlogDayNumber,
  getCatalogEntry,
  getWnrExternalLinks,
  PELIGRIM_OPTIONS,
  PeligrimOptionId,
  SINGLE_PELIGRIM_OPTIONS,
  SinglePeligrimOptionId,
} from './data/readingsLoader';
import { PilgrimageDay, StageId } from './data/types';
import {
  APP_LANGUAGES,
  attachDomTranslator,
  getLanguageMeta,
  VALID_LANG_CODES,
} from './utils/translator';

type ThemePref = 'light' | 'dark' | 'system';

const HERO_IMG = '/src/assets/images/hero_pilgrimage_horizon_1796237054991.jpg';

function escapeCsvCell(val: string | number): string {
  const s = String(val ?? '');
  if (s.includes(';') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export default function App() {
  const [heroErr, setHeroErr] = useState(false);

  // Light / Dark Mode state (same persistence & system fallback as wnr365.pages.dev)
  const [themePref, setThemePref] = useState<ThemePref>(() => {
    try {
      const urlTheme = new URLSearchParams(window.location.search).get('theme');
      if (urlTheme === 'dark' || urlTheme === 'light') return urlTheme;
      const saved = localStorage.getItem('drogowskazy_theme');
      if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });
  const [systemDark, setSystemDark] = useState<boolean>(() => {
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });
  const effectiveTheme: 'light' | 'dark' =
    themePref === 'system' ? (systemDark ? 'dark' : 'light') : themePref;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('drogowskazy_theme', themePref);
    } catch {
      // ignore
    }
  }, [themePref]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', effectiveTheme === 'dark');
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', effectiveTheme === 'dark' ? '#12100E' : '#FBF9F5');
    });
  }, [effectiveTheme]);

  const handleToggleTheme = () => {
    setThemePref(effectiveTheme === 'dark' ? 'light' : 'dark');
  };

  // 16-Language auto-translation state (matching wnr365.pages.dev)
  const [currentLang, setCurrentLang] = useState<string>(() => {
    try {
      const urlLang = (new URLSearchParams(window.location.search).get('lang') || '')
        .trim()
        .toLowerCase();
      if (urlLang && VALID_LANG_CODES.has(urlLang)) {
        localStorage.setItem('drogowskazy_lang', urlLang);
        return urlLang;
      }
      const saved = (localStorage.getItem('drogowskazy_lang') || '').trim().toLowerCase();
      if (saved && VALID_LANG_CODES.has(saved)) return saved;
    } catch {
      // ignore
    }
    return 'pl';
  });
  const [isTranslating, setIsTranslating] = useState(false);

  const handleLanguageChange = (nextLang: string) => {
    const clean = nextLang.trim().toLowerCase();
    if (!VALID_LANG_CODES.has(clean)) return;
    setCurrentLang(clean);
    try {
      localStorage.setItem('drogowskazy_lang', clean);
      document.documentElement.lang = clean === 'pl' ? 'pl-PL' : clean;
      const url = new URL(window.location.href);
      url.searchParams.set('lang', clean);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
  };

  // Attach live DOM translator (TreeWalker + MutationObserver) to #root
  useEffect(() => {
    const rootEl = document.getElementById('root');
    if (!rootEl) return;
    document.documentElement.lang = currentLang === 'pl' ? 'pl-PL' : currentLang;
    return attachDomTranslator(rootEl, currentLang, setIsTranslating);
  }, [currentLang]);

  // Support external parent postMessage language & theme sync (DROGA365_SET_LANG from wnr365.pages.dev / Peligrim365)
  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      if (!ev.data || typeof ev.data !== 'object') return;
      if (ev.data.type === 'DROGA365_SET_LANG' && typeof ev.data.lang === 'string') {
        const next = ev.data.lang.trim().toLowerCase();
        if (VALID_LANG_CODES.has(next)) {
          handleLanguageChange(next);
        }
      }
      const incomingTheme = ev.data.theme ?? ev.data.mode;
      if (incomingTheme === 'dark' || incomingTheme === 'light') {
        setThemePref(incomingTheme);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const activeLangMeta = getLanguageMeta(currentLang);

  const [activeOption, setActiveOption] = useState<PeligrimOptionId>('all_three');
  const [includeLeapDay, setIncludeLeapDay] = useState(true);
  const [focusedStageId, setFocusedStageId] = useState<StageId | null>(null);
  const [calendarDateIso, setCalendarDateIso] = useState<string>(() => toIsoDateInput(new Date()));
  const [calendarMode, setCalendarMode] = useState<CalendarModifierMode>('lookup');
  const [jumpRequest, setJumpRequest] = useState<{ order: number; nonce: number } | null>(null);
  const [readerState, setReaderState] = useState<{
    day: PilgrimageDay;
    variant: SinglePeligrimOptionId;
    tab: ReaderTabId;
  } | null>(null);

  const { totals } = useMemo(() => computeStageBalances(), []);
  const selectedCalendarDate = useMemo(() => parseIsoDateInput(calendarDateIso), [calendarDateIso]);

  const getDisplayDateForDay = (day: PilgrimageDay): string => {
    if (calendarMode === 'shift') {
      return getShiftedDateForDay(selectedCalendarDate, day).short;
    }
    return day.date;
  };

  const handleSetToday = () => {
    setCalendarDateIso(toIsoDateInput(new Date()));
  };

  const handleResetCanonicalDate = () => {
    const year = new Date().getFullYear();
    setCalendarDateIso(`${year}-06-14`);
    setCalendarMode('lookup');
  };

  const handleJumpToToday = () => {
    const now = new Date();
    setCalendarDateIso(toIsoDateInput(now));
    setCalendarMode('lookup');
    const todayDay = findCanonicalDayForDate(now);
    setJumpRequest({ order: todayDay.order, nonce: Date.now() });
  };

  const navigableDays = useMemo(
    () => ALL_DAYS.filter((d) => includeLeapDay || !d.isLeapDay),
    [includeLeapDay]
  );

  const handleSelectStageAndScroll = (stageId: StageId) => {
    setFocusedStageId(stageId);
    const el = document.getElementById('harmonogram');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNavigateReader = (delta: -1 | 1) => {
    if (!readerState) return;
    const idx = navigableDays.findIndex(
      (d) => d.dayLabel === readerState.day.dayLabel && d.date === readerState.day.date
    );
    const next = navigableDays[idx + delta];
    if (next) {
      setReaderState({ ...readerState, day: next });
    }
  };

  const handleExportCsv = () => {
    const baseHeader = [
      'Dzień',
      'Data',
      'Odcinek / Trasa',
      'Dystans pieszy (km)',
      'Dystans morski (km)',
      'Miejsce postoju (nocleg)',
      'Uwagi / Symbolika dnia',
    ];

    if (activeOption === 'all_three') {
      const header = [
        ...baseHeader,
        ...SINGLE_PELIGRIM_OPTIONS.flatMap((opt) => [
          `${opt.variantLabel} — Dzień bloga`,
          `${opt.variantLabel} — WnR365`,
          `${opt.variantLabel} — Nowy RHZ365`,
          `${opt.variantLabel} — Biblia365 (4 cykle)`,
          `${opt.variantLabel} — Odnośnik wnr365.pages.dev`,
        ]),
      ];

      const lines = [header.map(escapeCsvCell).join(';')];
      for (const day of navigableDays) {
        const variantCols = SINGLE_PELIGRIM_OPTIONS.flatMap((opt) => {
          const bd = getBlogDayNumber(day.order, opt.id);
          const cat = getCatalogEntry(day.order, opt.id);
          const ext = getWnrExternalLinks(bd);
          return [
            `Dzień ${bd} – ${cat.dd}`,
            cat.wt,
            `${cat.rhz.title}${cat.rhz.ref ? ` (${cat.rhz.ref})` : ''}`,
            cat.b.join(' | '),
            ext.wnr365,
          ];
        });

        lines.push(
          [
            day.dayLabel,
            getDisplayDateForDay(day),
            day.route,
            day.distanceKm,
            day.seaDistanceKm ?? 0,
            day.overnight,
            day.notes,
            ...variantCols,
          ]
            .map(escapeCsvCell)
            .join(';')
        );
      }

      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Droga365_Via_Trinitatis_365_wszystkie_3_opcje.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return;
    }

    const optMeta = PELIGRIM_OPTIONS.find((o) => o.id === activeOption) ?? PELIGRIM_OPTIONS[0];
    const header = [
      ...baseHeader,
      `Opcja Peligrim 365 (${optMeta.shortLabel}) — Data bloga`,
      'WnR365',
      'Nowy RHZ365',
      'Biblia365 Rok 1',
      'Biblia365 Rok 2',
      'Biblia365 Rok 3',
      'Biblia365 Rok 4',
      'Odnośnik wnr365.pages.dev',
    ];

    const lines = [header.map(escapeCsvCell).join(';')];
    for (const day of navigableDays) {
      const bd = getBlogDayNumber(day.order, activeOption);
      const cat = getCatalogEntry(day.order, activeOption);
      const ext = getWnrExternalLinks(bd);
      lines.push(
        [
          day.dayLabel,
          getDisplayDateForDay(day),
          day.route,
          day.distanceKm,
          day.seaDistanceKm ?? 0,
          day.overnight,
          day.notes,
          `${cat.dd} (Dzień ${bd}/365)`,
          cat.wt,
          `${cat.rhz.title}${cat.rhz.ref ? ` (${cat.rhz.ref})` : ''}`,
          cat.b[0],
          cat.b[1],
          cat.b[2],
          cat.b[3],
          ext.wnr365,
        ]
          .map(escapeCsvCell)
          .join(';')
      );
    }

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Droga365_Via_Trinitatis_365_${activeOption}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const currentReaderIdx = readerState
    ? navigableDays.findIndex(
        (d) => d.dayLabel === readerState.day.dayLabel && d.date === readerState.day.date
      )
    : -1;

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#DFD8CA]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#top"
            className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
          >
            Via Trinitatis 365
          </a>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav
            aria-label="Nawigacja główna"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
          >
            <a
              href="#teologia"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Teologia
            </a>
            <a
              href="#mapa"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Mapa Trasy
            </a>
            <a
              href="#bilans"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Bilans Etapów
            </a>
            <a
              href="#harmonogram"
              className="hover:text-[#1C1917] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Harmonogram 365
            </a>
          </nav>

          {/* Zone 3: Language selector (16 languages), Light/Dark toggle, and CSV CTA */}
          <div className="flex items-center gap-2 shrink-0">
            {/* 16-Language selector mirroring wnr365.pages.dev */}
            <label
              className="inline-flex items-center gap-1.5 h-8 px-2 text-xs font-medium border border-[#D5CCBC] bg-[#F2EDE4]/80 text-[#1C1917] rounded hover:bg-[#E7E1D6] transition-colors cursor-pointer shrink-0"
              title="Język aplikacji i tłumaczenia (16 języków — jak na wnr365.pages.dev)"
              data-no-translate="true"
            >
              <span className="sr-only">Wybierz język</span>
              {isTranslating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8C3B1A]" />
              ) : (
                <span aria-hidden="true" className="text-sm leading-none">
                  {activeLangMeta.flag}
                </span>
              )}
              <select
                id="select-app-language"
                value={currentLang}
                onChange={(e) => handleLanguageChange(e.target.value)}
                aria-label="Wybierz język tłumaczenia"
                className="bg-transparent text-xs font-medium text-[#1C1917] focus:outline-none cursor-pointer pr-0.5 max-w-[92px] sm:max-w-[125px]"
              >
                {APP_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.flag} {lang.nativeName} ({lang.code.toUpperCase()})
                  </option>
                ))}
              </select>
            </label>

            {/* Light / Dark Mode Toggle */}
            <button
              type="button"
              id="btn-theme-toggle"
              onClick={handleToggleTheme}
              title={effectiveTheme === 'dark' ? 'Przełącz na jasny motyw (Light Mode)' : 'Przełącz na ciemny motyw (Dark Mode)'}
              aria-label={effectiveTheme === 'dark' ? 'Przełącz na jasny motyw' : 'Przełącz na ciemny motyw'}
              className="inline-flex items-center justify-center w-8 h-8 border border-[#D5CCBC] bg-[#F2EDE4]/80 text-[#1C1917] rounded hover:bg-[#E7E1D6] transition-colors shrink-0"
            >
              {effectiveTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#E59260]" />
              ) : (
                <Moon className="w-4 h-4 text-[#8C3B1A]" />
              )}
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium bg-[#1C1917] text-[#FBF9F5] rounded hover:bg-[#8C3B1A] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Eksportuj CSV</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Marquee Split (Pattern A, items-stretch 2-column balance) */}
        <section className="border-b border-[#DFD8CA]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-14 md:pt-16 md:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left Editorial Composition */}
              <div className="lg:col-span-6 flex flex-col justify-between py-2">
                <div className="space-y-5">
                  <div className="text-xs tracking-widest text-[#57534E] font-medium">
                    Monografia pielgrzymkowa · 14 czerwca – 13 czerwca · 0% transportu kołowego
                  </div>

                  <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-serif font-semibold text-[#1C1917] leading-[1.06] tracking-tight">
                    Droga365 / Via Trinitatis 365
                  </h1>

                  <p className="text-base sm:text-[17px] text-[#44403C] leading-[1.7] max-w-xl">
                    Kompletny plan 365-dniowej (plus 29 lutego na Golgocie) pieszej pielgrzymki łączącej Mały i Duży
                    Trójkąt z punktem węzłowym w Kochłowicach — zintegrowany z codziennymi tekstami gotowymi do
                    odczytania i odsłuchania (lektor AI TTS online oraz lokalny) z{' '}
                    <strong className="font-semibold text-[#1C1917]">wnr365.pages.dev</strong> według czterech opcji
                    Peligrim 365.
                  </p>
                </div>

                <div className="pt-8 mt-6 border-t border-[#DFD8CA] flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleJumpToToday}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#8C3B1A] text-[#FBF9F5] rounded hover:bg-[#732F14] transition-colors whitespace-nowrap shrink-0"
                  >
                    <CalendarClock className="w-4 h-4" />
                    <span>Przejdź do dnia dzisiejszego</span>
                  </button>
                  <a
                    href="#harmonogram"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-[#D5CCBC] text-[#1C1917] rounded hover:bg-[#F2EDE4] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Harmonogram 365 dni</span>
                    <ArrowDown className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-[#D5CCBC] text-[#57534E] hover:text-[#1C1917] rounded hover:bg-[#F2EDE4] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Drukuj</span>
                  </button>
                </div>
              </div>

              {/* Right Hero Archival Photograph */}
              <div className="lg:col-span-6">
                <figure className="h-full flex flex-col">
                  <div className="relative flex-1 min-h-[280px] lg:min-h-[380px] overflow-hidden border border-[#D5CCBC] bg-[#EBE5DA]">
                    {!heroErr ? (
                      <img
                        src={HERO_IMG}
                        alt="Samotny pielgrzym kroczący kamiennym rzymskim traktem o wschodzie słońca"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroErr(true)}
                        className="w-full h-full lg:h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-8 text-center font-serif text-xl text-[#57534E]">
                        Via Trinitatis 365 · Kochłowice — Santiago — Rzym — Synaj — Jerozolima
                      </div>
                    )}
                  </div>
                  <figcaption className="mt-2.5 flex items-center justify-between gap-4 text-xs font-serif italic text-[#57534E]">
                    <span>Starożytny kamienny trakt pielgrzymkowy o brzasku (Via Francigena / Via Appia)</span>
                    <span className="font-mono not-italic text-[11px] whitespace-nowrap shrink-0">
                      14 VI – 13 VI
                    </span>
                  </figcaption>
                </figure>
              </div>
            </div>

            {/* Full-Width 4-Column Operational KPI Strip below Hero Split */}
            <div className="mt-12 pt-8 border-t border-[#DFD8CA] grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
              <div>
                <div className="text-xs text-[#57534E]">Czas trwania i rok przestępny</div>
                <div className="mt-1 font-mono text-2xl sm:text-3xl font-medium text-[#1C1917] tabular-nums">
                  365 <span className="text-base text-[#8C3B1A]">+ 29 II</span>
                </div>
                <div className="mt-1 text-xs text-[#57534E]">14 VI – 13 VI · 3× Kochłowice</div>
              </div>

              <div>
                <div className="text-xs text-[#57534E]">Dystans pieszy (354 dni marszu)</div>
                <div className="mt-1 font-mono text-2xl sm:text-3xl font-medium text-[#1C1917] tabular-nums">
                  {totals.walkingKm.toLocaleString('pl-PL')} km
                </div>
                <div className="mt-1 text-xs text-[#57534E]">
                  Średnio {totals.avgKmPerWalkingDay.toFixed(1)} km / dzień marszu
                </div>
              </div>

              <div>
                <div className="text-xs text-[#57534E]">Rygor logistyczny i przerwy</div>
                <div className="mt-1 font-mono text-2xl sm:text-3xl font-medium text-[#1C1917] tabular-nums">
                  0% kół
                </div>
                <div className="mt-1 text-xs text-[#57534E]">
                  7 dni ciszy (VI) · 8 dni Rzym (XII) · 3 dni morzem
                </div>
              </div>

              <div>
                <div className="text-xs text-[#57534E]">Teksty i podwójny lektor TTS</div>
                <div className="mt-1 font-mono text-2xl sm:text-3xl font-medium text-[#1C1917] tabular-nums">
                  4 opcje
                </div>
                <div className="mt-1 text-xs text-[#57534E]">
                  WnR365 · Nowy RHZ365 · Biblia (4 cykle) · AI + lokalny
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Część I: Architektura duchowa i symboliczna */}
        <TheologySection />

        {/* Interaktywna Mapa Kartograficzna */}
        <CartographicMap onSelectStage={handleSelectStageAndScroll} />

        {/* Część II: Podsumowanie etapów i bilans kilometrów */}
        <StageBalanceSection
          includeLeapDay={includeLeapDay}
          onSelectStage={handleSelectStageAndScroll}
        />

        {/* Część III: Pełny harmonogram 365 dni + 29 lutego z tekstami wnr365.pages.dev */}
        <ScheduleSection
          activeOption={activeOption}
          onChangeOption={setActiveOption}
          includeLeapDay={includeLeapDay}
          onToggleLeapDay={setIncludeLeapDay}
          focusedStageId={focusedStageId}
          onClearFocusedStage={() => setFocusedStageId(null)}
          calendarDateIso={calendarDateIso}
          calendarMode={calendarMode}
          onChangeCalendarDate={setCalendarDateIso}
          onChangeCalendarMode={setCalendarMode}
          onSetToday={handleSetToday}
          onResetCanonicalDate={handleResetCanonicalDate}
          jumpRequest={jumpRequest}
          onOpenReader={(day, variant, tab = 'wnr') => setReaderState({ day, variant, tab })}
        />
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-[#DFD8CA] bg-[#F2EDE4]/70 py-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#57534E]">
          <div>
            <span className="font-serif text-base font-semibold text-[#1C1917] mr-2">
              Droga365 / Via Trinitatis 365
            </span>
            <span>· Kompletny plan pieszej pielgrzymki (Kochłowice — Santiago — Rzym — Synaj — Jerozolima)</span>
          </div>
          <div className="flex items-center gap-4 whitespace-nowrap shrink-0">
            <a
              href="https://wnr365.pages.dev"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#1C1917] underline underline-offset-4"
            >
              Źródło tekstów: wnr365.pages.dev
            </a>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleExportCsv}
              className="hover:text-[#1C1917] underline underline-offset-4"
            >
              Pobierz CSV
            </button>
          </div>
        </div>
      </footer>

      {/* Full-Text Reader Drawer Modal with AI TTS Online + Local Browser TTS */}
      {readerState && (
        <DayReadingsModal
          day={readerState.day}
          displayDate={getDisplayDateForDay(readerState.day)}
          activeVariant={readerState.variant}
          initialTab={readerState.tab}
          onChangeVariant={(variant) => setReaderState((prev) => (prev ? { ...prev, variant } : null))}
          onNavigateDay={handleNavigateReader}
          canPrev={currentReaderIdx > 0}
          canNext={currentReaderIdx >= 0 && currentReaderIdx < navigableDays.length - 1}
          onClose={() => setReaderState(null)}
        />
      )}
    </div>
  );
}
