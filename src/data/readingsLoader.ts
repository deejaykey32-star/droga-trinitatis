import { BLOG_CATALOG, BlogDayCatalogEntry } from './readingsCatalog';

export type SinglePeligrimOptionId = 'calendar_sync' | 'day1_dec25' | 'jun25_dec25';
export type PeligrimOptionId = SinglePeligrimOptionId | 'all_three';

export interface PeligrimOptionMeta {
  id: PeligrimOptionId;
  shortLabel: string;
  variantLabel: string;
  title: string;
  anchorFormula: string;
  description: string;
}

export const SINGLE_PELIGRIM_OPTIONS: (PeligrimOptionMeta & { id: SinglePeligrimOptionId })[] = [
  {
    id: 'calendar_sync',
    shortLabel: 'Opcja 1: 14.06 = 14.06',
    variantLabel: 'Wariant 1 (14.06 = 14.06)',
    title: 'Opcja 1 — Synchronizacja kalendarzowa (14 czerwca = 14 czerwca w blogu)',
    anchorFormula: 'Dzień 1 (14 VI) → 14 czerwca (Dzień 172/365) · 25 XII → Dzień 1 bloga',
    description:
      'Pierwszego dnia pielgrzymki (14 VI) przypadają teksty na 14 czerwca z wnr365.pages.dev. Przerwa letnia (18–24 VI) pokrywa się 1:1 z 7-dniową przerwą w Nowym RHZ365, a przerwa zimowa w Rzymie (17–24 XII) z 8-dniową przerwą adwentową. Wznowienie drogi 25 XII rozpoczyna 1. dzień bloga.',
  },
  {
    id: 'day1_dec25',
    shortLabel: 'Opcja 2: 14.06 = 25.12',
    variantLabel: 'Wariant 2 (14.06 = 25.12)',
    title: 'Opcja 2 — Start od 1. dnia bloga (14 czerwca = 25 grudnia / Dzień 1 bloga)',
    anchorFormula: 'Dzień 1 (14 VI, Kochłowice) → Dzień 1 – 25 grudnia (Mt 1, 1 P 2, Ap 14, Pasterz Hermasa 8)',
    description:
      'Pierwszy dzień marszu z Kochłowic (14 VI) otwiera 1. dzień rocznego cyklu bloga (25 grudnia: stworzenie świata w Nowym RHZ365, Mt 1, 1 P 2, Ap 14, Pasterz Hermasa 8), prowadząc rotacyjnie wszystkie 365 dni w ciągłej pętli rocznej.',
  },
  {
    id: 'jun25_dec25',
    shortLabel: 'Opcja 3: 25.06 = 25.12',
    variantLabel: 'Wariant 3 (25.06 = 25.12)',
    title: 'Opcja 3 — Po Łagiewnikach od 1. dnia bloga (25 czerwca = 25 grudnia / Dzień 1 bloga)',
    anchorFormula: 'Dzień 12 (25 VI, Łagiewniki) → Dzień 1 – 25 grudnia (Mt 1, 1 P 2, Ap 14, Pasterz Hermasa 8)',
    description:
      'Dzień pobytu i wyjścia z Sanktuarium Bożego Miłosierdzia w Łagiewnikach (25 VI, 12. dzień pielgrzymki, tuż po 7 dniach letniej ciszy) odpowiada 25 grudnia (1. dzień bloga), otwierając nowy cykl czytań na drogę powrotną i Duży Trójkąt.',
  },
];

export const PELIGRIM_OPTIONS: PeligrimOptionMeta[] = [
  ...SINGLE_PELIGRIM_OPTIONS,
  {
    id: 'all_three',
    shortLabel: 'Opcja 4: Wszystkie 3 z odnośnikami',
    variantLabel: 'Wszystkie 3 warianty z odnośnikami',
    title: 'Opcja 4 — Pełny widok wszystkich 3 wariantów Peligrim 365 z odnośnikami do treści',
    anchorFormula:
      'Każdy dzień zawiera wszystkie 3 warianty (np. 14 VI → odnośnik do Dnia 1 – 25 XII w Wariancie 2; 25 VI → teksty z 25 VI + odnośnik do Dnia 1 – 25 XII w Wariancie 3)',
    description:
      'Łączy wszystkie trzy warianty z sekcji Peligrim 365 w jednej tabeli. Dla każdej daty pokazuje pełny tekst bieżący (Wariant 1) oraz bezpośrednie odnośniki wewnętrzne (do czytnika z lektorem i właściwego dnia w tabeli) oraz zewnętrzne do treści na wnr365.pages.dev i sekcji Peligrim 365 dla Wariantu 2 i Wariantu 3.',
  },
];

/**
 * Exact Peligrim 365 mapping formula from peligrim365.pages.dev:
 * Maps pilgrimage day 1..365 (for 29 II leap day, uses day 260 i.e. 28 II as in wnr365.pages.dev w1())
 * to Blog Day 1..365 (where 1 = 25 grudnia ... 365 = 24 grudnia).
 */
export function getBlogDayNumber(pilgrimageOrder: number, option: SinglePeligrimOptionId): number {
  const effectiveDay = pilgrimageOrder === 260.5 ? 260 : Math.round(pilgrimageOrder);
  const anchor = option === 'day1_dec25' ? 1 : option === 'jun25_dec25' ? 12 : 195;
  return ((effectiveDay - anchor + 365) % 365) + 1;
}

/**
 * Inverse calendar mapping: given a blogDay (1 = 25 XII .. 365 = 24 XII),
 * returns the pilgrimage day order (1..365) whose calendar date equals that blogDay (Option 1 anchor).
 * E.g. blogDay 1 (25 grudnia) -> pilgrimage day 195 (25 XII); blogDay 183 (25 czerwca) -> pilgrimage day 12 (25 VI).
 */
export function getCalendarPilgrimageOrderForBlogDay(blogDay: number): number {
  return ((blogDay - 1 + 194) % 365) + 1;
}

export function getWnrExternalLinks(blogDay: number) {
  const d = Math.max(1, Math.min(365, blogDay));
  return {
    wnr365: `https://wnr365.pages.dev/?section=wnr365&day=${d}`,
    nowyRhz365: `https://wnr365.pages.dev/?section=nowyrhz365&day=${d}`,
    biblia365: `https://wnr365.pages.dev/?section=biblia365&day=${d}`,
    peligrim365: `https://wnr365.pages.dev/peligrim365`,
  };
}

export function getCatalogEntry(
  pilgrimageOrder: number,
  option: SinglePeligrimOptionId
): BlogDayCatalogEntry {
  const blogDay = getBlogDayNumber(pilgrimageOrder, option);
  return BLOG_CATALOG[blogDay] ?? BLOG_CATALOG[1];
}

// =========================================================================
// On-demand full-text loaders (from /readings/*.json extracted from wnr365.pages.dev)
// =========================================================================

export interface FullWnrEntry {
  title: string;
  subTitle: string;
  displayDate: string;
  content: string;
}

export interface NowyRhzMystery {
  day: number;
  cycle?: number;
  stage?: number;
  stageTitle?: string;
  part?: number;
  partTitle?: string;
  t: string;
  sub: string;
  ref: string;
  passage: string;
  med: string;
  cl?: string[];
  prayer?: string;
}

export interface FullNowyRhzEntry {
  isBreak: boolean;
  cycleLabel: string;
  title: string;
  subtitle: string;
  ref: string;
  passage: string;
  meditation: string;
  hailMaryClauses: string[];
  prayer: string;
  breakDescription?: string;
  nextCycleDate?: string;
}

export interface FullBibliaEntry {
  year: number;
  title: string;
  passage: string;
  category: string;
  content: string;
}

export interface LoadedDayReadings {
  blogDay: number;
  blogDate: string;
  wnr: FullWnrEntry;
  nowyRhz: FullNowyRhzEntry;
  biblia: [FullBibliaEntry, FullBibliaEntry, FullBibliaEntry, FullBibliaEntry];
}

const CHUNK_SIZE = 31;
const jsonCache = new Map<string, Promise<unknown>>();

function fetchCachedJson<T>(url: string): Promise<T> {
  const existing = jsonCache.get(url);
  if (existing) return existing as Promise<T>;
  const promise = fetch(url).then((res) => {
    if (!res.ok) throw new Error(`Nie udało się wczytać zasobu ${url} (${res.status})`);
    return res.json();
  });
  jsonCache.set(url, promise);
  return promise as Promise<T>;
}

export async function loadFullReadingsForBlogDay(blogDay: number): Promise<LoadedDayReadings> {
  const d = Math.max(1, Math.min(365, blogDay));
  const chunkIdx = Math.floor((d - 1) / CHUNK_SIZE);

  const [wnrChunk, b1Chunk, b2Chunk, b3Chunk, b4Chunk, rhzC1, rhzC2] = await Promise.all([
    fetchCachedJson<Record<string, FullWnrEntry>>(`/readings/wnr_${chunkIdx}.json`),
    fetchCachedJson<Record<string, FullBibliaEntry>>(`/readings/biblia_y1_${chunkIdx}.json`),
    fetchCachedJson<Record<string, FullBibliaEntry>>(`/readings/biblia_y2_${chunkIdx}.json`),
    fetchCachedJson<Record<string, FullBibliaEntry>>(`/readings/biblia_y3_${chunkIdx}.json`),
    fetchCachedJson<Record<string, FullBibliaEntry>>(`/readings/biblia_y4_${chunkIdx}.json`),
    d <= 182 || d >= 358
      ? fetchCachedJson<{ intro: NowyRhzMystery; mysteries: NowyRhzMystery[] }>('/readings/nowyrhz_cycle1.json')
      : Promise.resolve(null),
    d >= 183 && d <= 357
      ? fetchCachedJson<{ mysteries: NowyRhzMystery[] }>('/readings/nowyrhz_cycle2.json')
      : Promise.resolve(null),
  ]);

  const wnr = wnrChunk[String(d)] || {
    title: `WnR365 — Dzień ${d}`,
    subTitle: '',
    displayDate: BLOG_CATALOG[d]?.dd || '',
    content: 'Brak treści dla tego dnia.',
  };

  let nowyRhz: FullNowyRhzEntry;
  if (d >= 1 && d <= 175 && rhzC1) {
    const m = rhzC1.mysteries.find((x) => x.day === d) || rhzC1.mysteries[d - 1] || rhzC1.intro;
    nowyRhz = {
      isBreak: false,
      cycleLabel: `Cykl 1 · Dzień ${d} ze 175 (Etap ${m.stage ?? ''}: ${m.stageTitle ?? ''} · Część ${m.part ?? ''}: ${m.partTitle ?? ''})`,
      title: `${m.t} — ${m.sub}`,
      subtitle: 'Cykl 1: Od Stworzenia do Paruzji (25 XII – 17 VI)',
      ref: m.ref,
      passage: m.passage || '',
      meditation: m.med || '',
      hailMaryClauses: m.cl || [],
      prayer: m.prayer || '',
    };
  } else if (d >= 176 && d <= 182 && rhzC1) {
    const dayInBreak = d - 175;
    const intro = rhzC1.intro;
    nowyRhz = {
      isBreak: true,
      cycleLabel: `Letnia Przerwa Modlitewna · Dzień ${dayInBreak} z 7 (18 – 24 czerwca)`,
      title: `Letnia Przerwa Modlitewna (${dayInBreak}/7) — ${intro.sub}`,
      subtitle: '7-dniowe zanurzenie w ciszy (Kontemplacja Ciszy: 30 minut dziennie) przed rozpoczęciem Cyklu 2',
      ref: intro.ref,
      passage: intro.passage,
      meditation: intro.med,
      hailMaryClauses: intro.cl || [],
      prayer: intro.prayer || '',
      breakDescription:
        'Czas dziękczynienia za owoce Cyklu 1 oraz codziennej kontemplacji ciszy — jeden stały zakres 30 minut (wspólny dla przerwy letniej, przerwy zimowej oraz 2. części Etapu 4). Cykl 2 rozpocznie się 25 czerwca (kolejnych 7 ksiąg historycznych, tematy mądrościowe i prorockie, nowe rozważania życia Jezusa i Maryi oraz dzieje Kościoła).',
      nextCycleDate: '25 czerwca (Cykl 2)',
    };
  } else if (d >= 183 && d <= 357 && rhzC2) {
    const dayC2 = d - 182;
    const m = rhzC2.mysteries.find((x) => x.day === dayC2) || rhzC2.mysteries[dayC2 - 1];
    nowyRhz = {
      isBreak: false,
      cycleLabel: `Cykl 2 · Dzień ${dayC2} ze 175 (Etap ${m.stage ?? ''}: ${m.stageTitle ?? ''} · Część ${m.part ?? ''}: ${m.partTitle ?? ''})`,
      title: `${m.t} — ${m.sub}`,
      subtitle: 'Cykl 2: Księgi Uzupełniające i Świadkowie Wieków (25 VI – 16 XII)',
      ref: m.ref,
      passage: m.passage || '',
      meditation: m.med || '',
      hailMaryClauses: m.cl || [],
      prayer: m.prayer || '',
    };
  } else {
    const dayInBreak = d - 357;
    const intro = rhzC1!.intro;
    nowyRhz = {
      isBreak: true,
      cycleLabel: `Adwentowa Przerwa Przedświąteczna · Dzień ${dayInBreak} z 8 (17 – 24 grudnia)`,
      title: `Adwentowa Przerwa Przedświąteczna (${dayInBreak}/8) — ${intro.sub}`,
      subtitle: 'Wielkie Antyfony „O” · Kontemplacja Ciszy: 30 minut dziennie przy Świętym Żłóbku',
      ref: intro.ref,
      passage: intro.passage,
      meditation: intro.med,
      hailMaryClauses: intro.cl || [],
      prayer: intro.prayer || '',
      breakDescription:
        'Czas bezpośredniego przygotowania serc na Uroczystość Narodzenia Pańskiego: codzienna kontemplacja ciszy — jeden stały zakres 30 minut (wspólny dla przerwy zimowej, przerwy letniej oraz 2. części Etapu 4) wraz z Wielkimi Antyfonami Adwentowymi. Od 25 grudnia rozpocznie się powtórzenie Cyklu 1 (od Stworzenia Świata do Paruzji).',
      nextCycleDate: '25 grudnia (Cykl 1)',
    };
  }

  const fallbackBiblia = (yr: number): FullBibliaEntry => ({
    year: yr,
    title: `Biblia365 · Rok ${yr}`,
    passage: BLOG_CATALOG[d]?.b[yr - 1] || '',
    category: 'Pismo Święte',
    content: 'Brak tekstu.',
  });

  return {
    blogDay: d,
    blogDate: wnr.displayDate || BLOG_CATALOG[d]?.dd || '',
    wnr,
    nowyRhz,
    biblia: [
      b1Chunk[String(d)] || fallbackBiblia(1),
      b2Chunk[String(d)] || fallbackBiblia(2),
      b3Chunk[String(d)] || fallbackBiblia(3),
      b4Chunk[String(d)] || fallbackBiblia(4),
    ],
  };
}
