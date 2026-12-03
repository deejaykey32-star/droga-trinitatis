import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  ExternalLink,
  RotateCcw,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import {
  findCanonicalDayForDate,
  formatLongPolishDate,
  getShiftedDateForDay,
  parseIsoDateInput,
  toIsoDateInput,
} from '../data/calendarUtils';
import { ALL_DAYS, MONTH_ORDER, STAGES } from '../data/pilgrimageData';
import {
  getBlogDayNumber,
  getCalendarPilgrimageOrderForBlogDay,
  getCatalogEntry,
  getWnrExternalLinks,
  PELIGRIM_OPTIONS,
  PeligrimOptionId,
  SINGLE_PELIGRIM_OPTIONS,
  SinglePeligrimOptionId,
} from '../data/readingsLoader';
import { DayFlag, PilgrimageDay, StageId } from '../data/types';
import { ReaderTabId } from './DayReadingsModal';

export type CalendarModifierMode = 'lookup' | 'shift';

type GroupingMode = 'stage' | 'month' | 'flat';
type MilestoneFilter =
  | 'all'
  | 'node'
  | 'summer-silence'
  | 'winter-pause'
  | 'sea'
  | 'holy-land'
  | 'sanctuary';

interface ScheduleSectionProps {
  activeOption: PeligrimOptionId;
  onChangeOption: (opt: PeligrimOptionId) => void;
  includeLeapDay: boolean;
  onToggleLeapDay: (val: boolean) => void;
  focusedStageId: StageId | null;
  onClearFocusedStage: () => void;
  calendarDateIso: string;
  calendarMode: CalendarModifierMode;
  onChangeCalendarDate: (iso: string) => void;
  onChangeCalendarMode: (mode: CalendarModifierMode) => void;
  onSetToday: () => void;
  onResetCanonicalDate: () => void;
  jumpRequest: { order: number; nonce: number } | null;
  onOpenReader: (day: PilgrimageDay, variant: SinglePeligrimOptionId, tab?: ReaderTabId) => void;
}

export function ScheduleSection({
  activeOption,
  onChangeOption,
  includeLeapDay,
  onToggleLeapDay,
  focusedStageId,
  onClearFocusedStage,
  calendarDateIso,
  calendarMode,
  onChangeCalendarDate,
  onChangeCalendarMode,
  onSetToday,
  onResetCanonicalDate,
  jumpRequest,
  onOpenReader,
}: ScheduleSectionProps) {
  const [grouping, setGrouping] = useState<GroupingMode>('stage');
  const [milestone, setMilestone] = useState<MilestoneFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [highlightedOrder, setHighlightedOrder] = useState<number | null>(null);

  const selectedDateObj = useMemo(() => parseIsoDateInput(calendarDateIso), [calendarDateIso]);
  const todayIso = useMemo(() => toIsoDateInput(new Date()), []);
  const canonicalMatchedDay = useMemo(
    () => findCanonicalDayForDate(selectedDateObj),
    [selectedDateObj]
  );
  const shiftedEndInfo = useMemo(
    () => getShiftedDateForDay(selectedDateObj, ALL_DAYS[ALL_DAYS.length - 1]),
    [selectedDateObj]
  );
  const defaultVariantForOpen: SinglePeligrimOptionId =
    activeOption === 'all_three' ? 'calendar_sync' : activeOption;

  const activeOptionMeta = PELIGRIM_OPTIONS.find((o) => o.id === activeOption) ?? PELIGRIM_OPTIONS[0];
  const isAllThreeMode = activeOption === 'all_three';

  const dayByOrderMap = useMemo(() => {
    const map = new Map<number, PilgrimageDay>();
    ALL_DAYS.forEach((d) => map.set(d.order, d));
    return map;
  }, []);

  const filteredDays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_DAYS.filter((day) => {
      if (!includeLeapDay && day.isLeapDay) return false;
      if (focusedStageId && day.stageId !== focusedStageId) return false;
      if (milestone !== 'all') {
        const flags: DayFlag[] = day.flags ?? [];
        if (!flags.includes(milestone)) return false;
      }
      if (q) {
        const variantsToSearch: SinglePeligrimOptionId[] = isAllThreeMode
          ? ['calendar_sync', 'day1_dec25', 'jun25_dec25']
          : [activeOption];
        const variantTexts = variantsToSearch.flatMap((v) => {
          const cat = getCatalogEntry(day.order, v);
          return [cat.dd, cat.wt, cat.rhz.title, cat.rhz.ref, ...cat.b];
        });
        const haystack = [
          day.dayLabel,
          day.date,
          day.route,
          day.overnight,
          day.country,
          day.notes,
          ...variantTexts,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [includeLeapDay, focusedStageId, milestone, searchQuery, activeOption, isAllThreeMode]);

  const groupedSections = useMemo(() => {
    if (grouping === 'flat') {
      return [
        {
          key: 'all',
          title: `Pełny harmonogram (${filteredDays.length} dni)`,
          subtitle: 'Wszystkie dni w jednej ciągłej tabeli od 14 czerwca do 13 czerwca',
          days: filteredDays,
        },
      ];
    }

    if (grouping === 'stage') {
      return STAGES.map((stage) => ({
        key: stage.id,
        title: `Etap ${stage.roman}. ${stage.name}`,
        subtitle: `${stage.dateRange} · ${stage.subtitle}`,
        days: filteredDays.filter((d) => d.stageId === stage.id),
      })).filter((g) => g.days.length > 0);
    }

    return MONTH_ORDER.map((m) => ({
      key: m,
      title: m,
      subtitle: 'Podział kalendarzowy według miesięcy pielgrzymki',
      days: filteredDays.filter((d) => d.monthGroup === m),
    })).filter((g) => g.days.length > 0);
  }, [grouping, filteredDays]);

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const setAllGroupsCollapsed = (collapsed: boolean) => {
    const next: Record<string, boolean> = {};
    groupedSections.forEach((g) => {
      next[g.key] = collapsed;
    });
    setCollapsedGroups(next);
  };

  const jumpToDayInTable = (targetOrder: number) => {
    const targetDay = dayByOrderMap.get(targetOrder);
    if (!targetDay) return;

    // Clear restricting filters so target row is guaranteed visible
    if (focusedStageId && focusedStageId !== targetDay.stageId) onClearFocusedStage();
    if (milestone !== 'all') setMilestone('all');
    if (searchQuery) setSearchQuery('');

    // Ensure group containing target row is expanded
    setCollapsedGroups((prev) => ({
      ...prev,
      [targetDay.stageId]: false,
      [targetDay.monthGroup]: false,
      all: false,
    }));

    setHighlightedOrder(targetOrder);
    setTimeout(() => {
      const el = document.getElementById(`day-row-${targetOrder}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);
    setTimeout(() => {
      setHighlightedOrder((curr) => (curr === targetOrder ? null : curr));
    }, 3500);
  };

  useEffect(() => {
    if (jumpRequest) {
      jumpToDayInTable(jumpRequest.order);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jumpRequest]);

  return (
    <section id="harmonogram" className="py-16 md:py-24">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mb-8 border-b border-[#DFD8CA] pb-6">
          <p className="text-xs tracking-widest text-[#57534E] font-medium mb-2">
            Część III · Pełny harmonogram dzień po dniu (365 dni + 29 lutego) · Integracja wnr365.pages.dev
          </p>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-[#1C1917]">
                Harmonogram Postojów i Codziennych Tekstów Pielgrzymki
              </h2>
              <p className="mt-2 text-sm text-[#57534E] max-w-3xl leading-relaxed">
                Każdy dzień roku łączy realistyczny etap pieszy z pełnym zestawem tekstów gotowych do odczytania i
                odsłuchania (AI TTS online oraz lektor lokalny) z{' '}
                <strong className="text-[#1C1917] font-medium">wnr365.pages.dev</strong>: rozważania{' '}
                <strong className="text-[#1C1917] font-medium">WnR365</strong>, tajemnice{' '}
                <strong className="text-[#1C1917] font-medium">Nowy RHZ365</strong> (2 cykle po 175 tajemnic + przerwy)
                oraz cztery cykle <strong className="text-[#1C1917] font-medium">Biblia365 (Rok 1–4)</strong>.
              </p>
            </div>
            <div className="text-xs font-mono text-[#57534E] tabular-nums whitespace-nowrap shrink-0">
              Wyświetlane dni: <strong className="text-[#1C1917]">{filteredDays.length}</strong> /{' '}
              {includeLeapDay ? 366 : 365}
            </div>
          </div>
        </div>

        {/* Modyfikator Kalendarza — Ustaw na dziś lub wybierz dowolną datę */}
        <div className="mb-6 border border-[#D5CCBC] bg-[#FBF9F5] p-5 space-y-4 no-print">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs tracking-wide font-medium text-[#8C3B1A]">
                <Calendar className="w-3.5 h-3.5" />
                <span>Modyfikator kalendarza · Dzień dzisiejszy i wybór dowolnej daty</span>
              </div>
              <div className="text-base font-serif font-semibold text-[#1C1917]">
                Wybrana data: {formatLongPolishDate(selectedDateObj)}
                {calendarDateIso === todayIso && (
                  <span className="ml-2 font-sans text-xs font-medium text-[#8C3B1A]">(Dzień dzisiejszy)</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#F2EDE4] border border-[#D5CCBC] rounded text-xs text-[#44403C]">
                <span className="whitespace-nowrap">Wybierz w kalendarzu:</span>
                <input
                  type="date"
                  value={calendarDateIso}
                  onChange={(e) => {
                    if (e.target.value) onChangeCalendarDate(e.target.value);
                  }}
                  aria-label="Wybierz datę w kalendarzu"
                  className="bg-transparent font-mono text-xs text-[#1C1917] focus:outline-none cursor-pointer"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  onSetToday();
                  if (calendarMode === 'lookup') {
                    const todayDay = findCanonicalDayForDate(new Date());
                    jumpToDayInTable(todayDay.order);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1C1917] text-[#FBF9F5] rounded hover:bg-[#8C3B1A] transition-colors whitespace-nowrap shrink-0"
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Ustaw na dziś</span>
              </button>

              <button
                type="button"
                onClick={onResetCanonicalDate}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#D5CCBC] text-[#44403C] rounded hover:bg-[#F2EDE4] hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset (14 VI)</span>
              </button>
            </div>
          </div>

          {/* Mode Toggle + Active Day Spotlight */}
          <div className="border-t border-[#DFD8CA] pt-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="inline-flex items-center p-0.5 bg-[#EBE5DA] border border-[#DFD8CA] rounded self-start">
              <button
                type="button"
                onClick={() => onChangeCalendarMode('lookup')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  calendarMode === 'lookup'
                    ? 'bg-[#1C1917] text-[#FBF9F5]'
                    : 'text-[#44403C] hover:text-[#1C1917]'
                }`}
              >
                Wskaż dzień w kalendarzu (14 VI – 13 VI)
              </button>
              <button
                type="button"
                onClick={() => onChangeCalendarMode('shift')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  calendarMode === 'shift'
                    ? 'bg-[#8C3B1A] text-[#FBF9F5]'
                    : 'text-[#44403C] hover:text-[#1C1917]'
                }`}
              >
                Przesuń start (Dzień 1 = wybrana data)
              </button>
            </div>

            {calendarMode === 'lookup' ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-1 lg:justify-end">
                <div className="text-xs text-[#292524] leading-relaxed">
                  <span className="font-mono font-semibold text-[#8C3B1A]">
                    Dzień {canonicalMatchedDay.dayLabel} ({canonicalMatchedDay.date}):
                  </span>{' '}
                  <strong className="font-semibold text-[#1C1917]">{canonicalMatchedDay.route}</strong>{' '}
                  <span className="font-mono text-[#57534E] tabular-nums">
                    ·{' '}
                    {canonicalMatchedDay.distanceKm > 0
                      ? `${canonicalMatchedDay.distanceKm} km`
                      : canonicalMatchedDay.seaDistanceKm
                        ? `${canonicalMatchedDay.seaDistanceKm} km morzem`
                        : '0 km (postój)'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => jumpToDayInTable(canonicalMatchedDay.order)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#D5CCBC] rounded text-[#1C1917] hover:bg-[#F2EDE4] transition-colors whitespace-nowrap shrink-0"
                  >
                    <CornerDownRight className="w-3 h-3 text-[#8C3B1A]" />
                    <span>Skocz w tabeli</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenReader(canonicalMatchedDay, defaultVariantForOpen, 'summary')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#8C3B1A] text-[#FBF9F5] rounded hover:bg-[#732F14] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>Odsłuchaj opis dnia</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenReader(canonicalMatchedDay, defaultVariantForOpen, 'wnr')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#D5CCBC] rounded text-[#1E3A8A] hover:bg-[#F2EDE4] transition-colors whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Teksty dnia</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-1 lg:justify-end">
                <div className="text-xs text-[#292524] leading-relaxed">
                  <span className="font-semibold text-[#8C3B1A]">Harmonogram przesunięty:</span>{' '}
                  Dzień 1 (Kochłowice) ={' '}
                  <strong className="font-mono text-[#1C1917]">{formatLongPolishDate(selectedDateObj)}</strong> · Meta
                  (Dzień 365) = <strong className="font-mono text-[#1C1917]">{shiftedEndInfo.full}</strong>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => jumpToDayInTable(1)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#D5CCBC] rounded text-[#1C1917] hover:bg-[#F2EDE4] transition-colors whitespace-nowrap shrink-0"
                  >
                    <CornerDownRight className="w-3 h-3 text-[#8C3B1A]" />
                    <span>Skocz do Dnia 1</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenReader(ALL_DAYS[0], defaultVariantForOpen, 'summary')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#8C3B1A] text-[#FBF9F5] rounded hover:bg-[#732F14] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>Odsłuchaj Dzień 1</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Peligrim 365 — 4 Options Selector Panel */}
        <div className="mb-6 border border-[#D5CCBC] bg-[#F2EDE4]/80 p-5 space-y-4 no-print">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div>
              <div className="text-xs tracking-wide font-medium text-[#8C3B1A]">
                Peligrim 365 · Cztery opcje ułożenia tekstów (wnr365.pages.dev)
              </div>
              <div className="text-base font-serif font-semibold text-[#1C1917] mt-0.5">
                {activeOptionMeta.title}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {PELIGRIM_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeOption(opt.id)}
                  className={`px-3 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    activeOption === opt.id
                      ? opt.id === 'all_three'
                        ? 'bg-[#1C1917] text-[#FBF9F5]'
                        : 'bg-[#8C3B1A] text-[#FBF9F5]'
                      : 'bg-[#FBF9F5] border border-[#D5CCBC] text-[#44403C] hover:text-[#1C1917]'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-[#44403C] leading-relaxed border-t border-[#DFD8CA] pt-3">
            {isAllThreeMode ? (
              <div className="space-y-3">
                <p>{activeOptionMeta.description}</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                  {SINGLE_PELIGRIM_OPTIONS.map((opt) => (
                    <div key={opt.id} className="border-t border-[#DFD8CA] pt-2">
                      <div className="font-semibold text-[#1C1917]">{opt.variantLabel}</div>
                      <div className="text-[#57534E] mt-0.5">{opt.anchorFormula}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>{activeOptionMeta.description}</span>
                <span className="font-mono text-[11px] text-[#8C3B1A] whitespace-nowrap shrink-0">
                  {activeOptionMeta.anchorFormula.split('·')[0]}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Filter & Controls Toolbar */}
        <div className="mb-6 flex flex-col gap-3 no-print">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Search input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Szukaj miasta, daty, księgi biblijnej, tajemnicy lub tytułu WnR365..."
                className="w-full pl-9 pr-8 py-2 text-sm bg-[#FBF9F5] border border-[#D5CCBC] rounded text-[#1C1917] placeholder:text-[#8A8277] focus:outline-none focus:border-[#8C3B1A]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Wyczyść wyszukiwanie"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#1C1917]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Grouping + Leap Year + Collapse controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-0.5 bg-[#EBE5DA] border border-[#DFD8CA] rounded">
                {(
                  [
                    ['stage', 'Etapy (9)'],
                    ['month', 'Miesiące (13)'],
                    ['flat', 'Pełna lista'],
                  ] as [GroupingMode, string][]
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setGrouping(mode)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                      grouping === mode
                        ? 'bg-[#1C1917] text-[#FBF9F5]'
                        : 'text-[#44403C] hover:text-[#1C1917]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onToggleLeapDay(!includeLeapDay)}
                className={`px-3 py-1.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 transition-colors ${
                  includeLeapDay
                    ? 'bg-[#8C3B1A] text-[#FBF9F5] border-[#8C3B1A]'
                    : 'bg-[#FBF9F5] text-[#44403C] border-[#D5CCBC] hover:text-[#1C1917]'
                }`}
              >
                {includeLeapDay ? 'Rok przestępny (+29 II Golgota)' : 'Rok zwykły (365 dni)'}
              </button>

              {grouping !== 'flat' && (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAllGroupsCollapsed(false)}
                    className="px-2.5 py-1.5 text-xs text-[#44403C] hover:text-[#1C1917] underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Rozwiń wszystkie
                  </button>
                  <span className="text-[#CFC5B4]">·</span>
                  <button
                    type="button"
                    onClick={() => setAllGroupsCollapsed(true)}
                    className="px-2.5 py-1.5 text-xs text-[#44403C] hover:text-[#1C1917] underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Zwiń wszystkie
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Milestone Quick Filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', 'Wszystkie dni'],
                ['node', 'Kochłowice (3×)'],
                ['summer-silence', 'Przerwa letnia (7 dni ciszy)'],
                ['winter-pause', 'Przerwa zimowa (8 dni Rzym)'],
                ['sea', 'Przeprawa morska'],
                ['holy-land', 'Ziemia Święta i Golgota'],
                ['sanctuary', 'Kluczowe sanktuaria'],
              ] as [MilestoneFilter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMilestone(id)}
                className={`px-3 py-1.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 transition-colors ${
                  milestone === id
                    ? 'bg-[#1C1917] text-[#FBF9F5] border-[#1C1917]'
                    : 'bg-[#FBF9F5] text-[#57534E] border-[#DFD8CA] hover:text-[#1C1917]'
                }`}
              >
                {label}
              </button>
            ))}

            {focusedStageId && (
              <button
                type="button"
                onClick={onClearFocusedStage}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded bg-[#8C3B1A] text-[#FBF9F5] whitespace-nowrap shrink-0"
              >
                <span>Filtr etapu: {STAGES.find((s) => s.id === focusedStageId)?.roman}</span>
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Grouped Tables */}
        {groupedSections.length === 0 ? (
          <div className="py-16 text-center border border-[#DFD8CA] bg-[#FBF9F5] text-sm text-[#57534E]">
            Brak dni spełniających wybrane kryteria wyszukiwania.
          </div>
        ) : (
          <div className="space-y-8">
            {groupedSections.map((group) => {
              const isCollapsed = !!collapsedGroups[group.key];
              const groupKm = group.days.reduce((a, d) => a + d.distanceKm, 0);
              const groupSeaKm = group.days.reduce((a, d) => a + (d.seaDistanceKm ?? 0), 0);

              return (
                <div key={group.key} className="border border-[#DFD8CA] bg-[#FBF9F5]">
                  {/* Group Accordion Header */}
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.key)}
                    className="w-full px-5 py-4 bg-[#F2EDE4] hover:bg-[#EAE3D5] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left border-b border-[#DFD8CA]"
                  >
                    <div className="flex items-start gap-2.5">
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4 text-[#8C3B1A] mt-1 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#8C3B1A] mt-1 shrink-0" />
                      )}
                      <div>
                        <h3 className="text-lg sm:text-xl font-serif font-semibold text-[#1C1917] leading-snug">
                          {group.title}
                        </h3>
                        <p className="text-xs text-[#57534E] mt-0.5">{group.subtitle}</p>
                      </div>
                    </div>

                    <div className="font-mono text-xs text-[#44403C] tabular-nums whitespace-nowrap shrink-0 pl-6 sm:pl-0">
                      {group.days.length} dni ·{' '}
                      {groupKm > 0
                        ? `${groupKm.toLocaleString('pl-PL')} km`
                        : groupSeaKm > 0
                          ? `${groupSeaKm.toLocaleString('pl-PL')} km morzem`
                          : '0 km (postój)'}
                    </div>
                  </button>

                  {!isCollapsed && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#DFD8CA] bg-[#F8F5EE] text-[11px] font-medium text-[#57534E]">
                            <th className="py-3 px-3 whitespace-nowrap w-[64px]">Dzień</th>
                            <th className="py-3 px-3 whitespace-nowrap w-[68px]">Data</th>
                            <th className="py-3 px-3 min-w-[190px]">Odcinek / Trasa</th>
                            <th className="py-3 px-3 text-right whitespace-nowrap w-[84px]">Dystans</th>
                            <th className="py-3 px-3 min-w-[135px]">Miejsce postoju</th>
                            <th className="py-3 px-3 min-w-[190px]">Uwagi / Symbolika dnia</th>
                            <th className="py-3 px-3 min-w-[380px]">
                              {isAllThreeMode
                                ? 'Wszystkie 3 warianty Peligrim 365 z odnośnikami do treści (wnr365.pages.dev)'
                                : 'Teksty z wnr365.pages.dev (WnR365 · Nowy RHZ365 · Biblia365 4 cykle)'}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECE6DB] text-xs">
                          {group.days.map((day) => {
                            const flags = day.flags ?? [];
                            const isHighlightRow =
                              flags.includes('node') ||
                              flags.includes('solstice') ||
                              flags.includes('leap-day');
                            const isPauseRow = flags.includes('winter-pause') || flags.includes('sea');
                            const isJumped = highlightedOrder === day.order;

                            const isSelectedLookupDay =
                              calendarMode === 'lookup' && canonicalMatchedDay.order === day.order;
                            const shiftedInfo =
                              calendarMode === 'shift' ? getShiftedDateForDay(selectedDateObj, day) : null;

                            const rowBg = isJumped
                              ? 'bg-[#8C3B1A]/[0.16]'
                              : isSelectedLookupDay
                                ? 'bg-[#8C3B1A]/[0.10]'
                                : isHighlightRow
                                  ? 'bg-[#8C3B1A]/[0.055]'
                                  : isPauseRow
                                    ? 'bg-[#1E3A8A]/[0.035]'
                                    : 'hover:bg-[#F5F1E8]/80';

                            return (
                              <tr
                                key={`${day.dayLabel}-${day.date}`}
                                id={`day-row-${day.order}`}
                                className={`${rowBg} transition-colors`}
                              >
                                {/* 1. Dzień */}
                                <td className="py-3.5 px-3 align-top font-mono font-medium text-[#1C1917] tabular-nums whitespace-nowrap">
                                  <span className={day.isLeapDay ? 'text-[#8C3B1A] font-semibold' : ''}>
                                    {day.dayLabel}
                                  </span>
                                  {isSelectedLookupDay && (
                                    <span className="block text-[10px] font-sans font-semibold text-[#8C3B1A]">
                                      {calendarDateIso === todayIso ? 'Dziś' : 'Wybrany'}
                                    </span>
                                  )}
                                </td>

                                {/* 2. Data */}
                                <td className="py-3.5 px-3 align-top font-mono text-[#44403C] tabular-nums whitespace-nowrap">
                                  {shiftedInfo ? (
                                    <>
                                      <span className="text-[#8C3B1A] font-medium" title={shiftedInfo.full}>
                                        {shiftedInfo.short}
                                      </span>
                                      <span className="block text-[10px] text-[#78716C]">baz. {day.date}</span>
                                    </>
                                  ) : (
                                    day.date
                                  )}
                                </td>

                                {/* 3. Odcinek / Trasa */}
                                <td className="py-3.5 px-3 align-top text-[#1C1917] font-medium leading-relaxed">
                                  {day.route}
                                </td>

                                {/* 4. Dystans */}
                                <td className="py-3.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                                  {day.distanceKm > 0 ? (
                                    <span className="text-[#1C1917]">{day.distanceKm} km</span>
                                  ) : day.seaDistanceKm ? (
                                    <span className="text-[#1E3A8A]">
                                      0 km
                                      <span className="block text-[10px] text-[#1E3A8A]/80">
                                        {day.seaDistanceKm} km morz.
                                      </span>
                                    </span>
                                  ) : (
                                    <span className="text-[#8C3B1A]">0 km</span>
                                  )}
                                </td>

                                {/* 5. Miejsce postoju */}
                                <td className="py-3.5 px-3 align-top text-[#292524] leading-relaxed">
                                  {day.overnight}
                                </td>

                                {/* 6. Uwagi / Symbolika */}
                                <td className="py-3.5 px-3 align-top text-[#44403C] leading-relaxed">
                                  {day.notes}
                                </td>

                                {/* 7. Teksty WnR365, Nowy RHZ365, Biblia365 (4 cykle) */}
                                <td className="py-3.5 px-3 align-top leading-relaxed">
                                  {!isAllThreeMode ? (
                                    (() => {
                                      const activeCat = getCatalogEntry(day.order, activeOption);
                                      const activeBlogDay = getBlogDayNumber(day.order, activeOption);
                                      const ext = getWnrExternalLinks(activeBlogDay);
                                      return (
                                        <div className="space-y-1.5">
                                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#57534E]">
                                            <span>
                                              Blog: Dzień {activeBlogDay}/365 – {activeCat.dd}
                                            </span>
                                            <div className="flex items-center gap-2.5 font-sans">
                                              <button
                                                type="button"
                                                onClick={() => onOpenReader(day, activeOption, 'summary')}
                                                className="inline-flex items-center gap-1 text-[#44403C] hover:text-[#1C1917] font-medium underline underline-offset-2 whitespace-nowrap shrink-0"
                                              >
                                                <span>Opis</span>
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => onOpenReader(day, activeOption, 'wnr')}
                                                className="inline-flex items-center gap-1 text-[#8C3B1A] hover:text-[#1C1917] font-semibold underline underline-offset-2 whitespace-nowrap shrink-0"
                                              >
                                                <Volume2 className="w-3 h-3" />
                                                <span>Czytaj / Lektor AI</span>
                                              </button>
                                              <a
                                                href={ext.wnr365}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-0.5 text-[#1E3A8A] hover:underline underline-offset-2 whitespace-nowrap shrink-0"
                                              >
                                                <span>wnr365</span>
                                                <ExternalLink className="w-2.5 h-2.5" />
                                              </a>
                                            </div>
                                          </div>

                                          {/* WnR365 */}
                                          <div>
                                            <button
                                              type="button"
                                              onClick={() => onOpenReader(day, activeOption, 'wnr')}
                                              className="text-left hover:text-[#8C3B1A] transition-colors"
                                            >
                                              <span className="font-semibold text-[#1C1917]">WnR365: </span>
                                              <span className="text-[#292524]">{activeCat.wt}</span>
                                            </button>
                                          </div>

                                          {/* Nowy RHZ365 */}
                                          <div>
                                            <button
                                              type="button"
                                              onClick={() => onOpenReader(day, activeOption, 'nowyrhz')}
                                              className="text-left hover:text-[#8C3B1A] transition-colors"
                                            >
                                              <span className="font-semibold text-[#8C3B1A]">Nowy RHZ365: </span>
                                              <span className="text-[#292524]">
                                                {activeCat.rhz.mode === 'c1'
                                                  ? `C1/${activeCat.rhz.dayInCycle} · `
                                                  : activeCat.rhz.mode === 'c2'
                                                    ? `C2/${activeCat.rhz.dayInCycle} · `
                                                    : ''}
                                                {activeCat.rhz.title}
                                              </span>
                                              {activeCat.rhz.ref && (
                                                <span className="text-[#57534E]"> ({activeCat.rhz.ref})</span>
                                              )}
                                            </button>
                                          </div>

                                          {/* Biblia365 — 4 cykle */}
                                          <div className="text-[11px] text-[#44403C] pt-0.5 border-t border-[#ECE6DB]">
                                            <span className="font-semibold text-[#1E3A8A]">Biblia365: </span>
                                            {activeCat.b.map((ref, idx) => (
                                              <span key={idx}>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    onOpenReader(day, activeOption, `b${idx + 1}` as ReaderTabId)
                                                  }
                                                  className="hover:text-[#1E3A8A] hover:underline underline-offset-2 text-left"
                                                >
                                                  <span className="font-mono text-[10px] text-[#57534E]">
                                                    R{idx + 1}:
                                                  </span>{' '}
                                                  {ref}
                                                </button>
                                                {idx < 3 && <span className="mx-1.5 text-[#C6BDAD]">·</span>}
                                              </span>
                                            ))}
                                          </div>
                                        </div>
                                      );
                                    })()
                                  ) : (
                                    /* OPCJA 4: Wszystkie 3 opcje z pełnymi tekstami kalendarzowymi i odnośnikami do treści */
                                    <div className="space-y-2.5 divide-y divide-[#E4DDD0]">
                                      {SINGLE_PELIGRIM_OPTIONS.map((opt, oIdx) => {
                                        const c = getCatalogEntry(day.order, opt.id);
                                        const bd = getBlogDayNumber(day.order, opt.id);
                                        const ext = getWnrExternalLinks(bd);
                                        const calendarOrder = getCalendarPilgrimageOrderForBlogDay(bd);
                                        const calendarTargetDay = dayByOrderMap.get(calendarOrder);
                                        const isCalendarSelf = opt.id === 'calendar_sync';

                                        return (
                                          <div key={opt.id} className={oIdx > 0 ? 'pt-2.5' : ''}>
                                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                              <div className="font-mono">
                                                <span
                                                  className={`font-semibold ${
                                                    isCalendarSelf ? 'text-[#1C1917]' : 'text-[#8C3B1A]'
                                                  }`}
                                                >
                                                  {opt.variantLabel}
                                                </span>
                                                <span className="text-[#57534E] ml-1.5">
                                                  →{' '}
                                                  {isCalendarSelf
                                                    ? `Teksty z ${c.dd} (Dzień ${bd}/365)`
                                                    : `Odnośnik do Dnia ${bd} – ${c.dd}`}
                                                </span>
                                              </div>

                                              <div className="flex flex-wrap items-center gap-2 font-sans">
                                                {isCalendarSelf && (
                                                  <button
                                                    type="button"
                                                    onClick={() => onOpenReader(day, opt.id, 'summary')}
                                                    className="inline-flex items-center gap-1 text-[#44403C] hover:text-[#1C1917] font-medium underline underline-offset-2 whitespace-nowrap shrink-0"
                                                  >
                                                    <span>Opis</span>
                                                  </button>
                                                )}
                                                <button
                                                  type="button"
                                                  onClick={() => onOpenReader(day, opt.id, 'wnr')}
                                                  className="inline-flex items-center gap-1 text-[#8C3B1A] hover:text-[#1C1917] font-semibold underline underline-offset-2 whitespace-nowrap shrink-0"
                                                >
                                                  <BookOpen className="w-3 h-3" />
                                                  <span>Czytaj / Lektor</span>
                                                </button>

                                                {!isCalendarSelf && calendarTargetDay && (
                                                  <button
                                                    type="button"
                                                    onClick={() => jumpToDayInTable(calendarOrder)}
                                                    className="inline-flex items-center gap-0.5 text-[#44403C] hover:text-[#1C1917] underline underline-offset-2 whitespace-nowrap shrink-0"
                                                    title={`Przejdź w tabeli do daty ${calendarTargetDay.date} (Dzień ${calendarTargetDay.dayLabel})`}
                                                  >
                                                    <CornerDownRight className="w-3 h-3" />
                                                    <span>Skocz do {calendarTargetDay.date}</span>
                                                  </button>
                                                )}
                                              </div>
                                            </div>

                                            {/* Text summary + clickable section links */}
                                            <div className="mt-1 space-y-0.5 text-[11px]">
                                              <div>
                                                <button
                                                  type="button"
                                                  onClick={() => onOpenReader(day, opt.id, 'wnr')}
                                                  className="text-left hover:text-[#8C3B1A]"
                                                >
                                                  <strong className="text-[#1C1917]">WnR365:</strong>{' '}
                                                  <span className="text-[#292524]">{c.wt}</span>
                                                </button>
                                              </div>
                                              <div>
                                                <button
                                                  type="button"
                                                  onClick={() => onOpenReader(day, opt.id, 'nowyrhz')}
                                                  className="text-left hover:text-[#8C3B1A]"
                                                >
                                                  <strong className="text-[#8C3B1A]">Nowy RHZ365:</strong>{' '}
                                                  <span className="text-[#292524]">{c.rhz.title}</span>
                                                  {c.rhz.ref && (
                                                    <span className="text-[#57534E]"> ({c.rhz.ref})</span>
                                                  )}
                                                </button>
                                              </div>
                                              <div className="text-[#44403C]">
                                                <strong className="text-[#1E3A8A]">Biblia365 (4 cykle):</strong>{' '}
                                                {c.b.map((ref, idx) => (
                                                  <span key={idx}>
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        onOpenReader(day, opt.id, `b${idx + 1}` as ReaderTabId)
                                                      }
                                                      className="hover:text-[#1E3A8A] hover:underline underline-offset-2"
                                                    >
                                                      <span className="font-mono text-[10px] text-[#57534E]">
                                                        R{idx + 1}:
                                                      </span>{' '}
                                                      {ref}
                                                    </button>
                                                    {idx < 3 && <span className="mx-1 text-[#C6BDAD]">·</span>}
                                                  </span>
                                                ))}
                                              </div>

                                              {/* Direct external deep links to wnr365.pages.dev & Peligrim 365 */}
                                              <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-[#1E3A8A]">
                                                <a
                                                  href={ext.wnr365}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="inline-flex items-center gap-0.5 hover:underline underline-offset-2"
                                                >
                                                  <span>wnr365.pages.dev · WnR (Dz. {bd})</span>
                                                  <ArrowUpRight className="w-2.5 h-2.5" />
                                                </a>
                                                <a
                                                  href={ext.nowyRhz365}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="inline-flex items-center gap-0.5 hover:underline underline-offset-2"
                                                >
                                                  <span>Nowy RHZ (Dz. {bd})</span>
                                                  <ArrowUpRight className="w-2.5 h-2.5" />
                                                </a>
                                                <a
                                                  href={ext.biblia365}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="inline-flex items-center gap-0.5 hover:underline underline-offset-2"
                                                >
                                                  <span>Biblia365 (Dz. {bd})</span>
                                                  <ArrowUpRight className="w-2.5 h-2.5" />
                                                </a>
                                                <a
                                                  href={ext.peligrim365}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="inline-flex items-center gap-0.5 text-[#57534E] hover:text-[#1C1917] hover:underline underline-offset-2"
                                                >
                                                  <span>Sekcja Peligrim 365</span>
                                                  <ArrowUpRight className="w-2.5 h-2.5" />
                                                </a>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
