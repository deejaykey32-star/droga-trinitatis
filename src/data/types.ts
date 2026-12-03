export type StageId =
  | 'maly-trojkat'
  | 'camino'
  | 'santiago-rzym'
  | 'przerwa-zimowa'
  | 'rzym-brindisi'
  | 'morze'
  | 'egipt-synaj'
  | 'ziemia-swieta'
  | 'powrot';

export type DayFlag =
  | 'node'           // Kochłowice (punkt węzłowy)
  | 'summer-silence' // Przerwa letnia 18–24 VI (7 dni ciszy w marszu)
  | 'winter-pause'   // Przerwa zimowa 17–24 XII (8 dni w Rzymie, 0 km)
  | 'solstice'       // 21 VI lub 21 XII
  | 'sea'            // Przeprawa morska (0% transportu kołowego)
  | 'sanctuary'      // Kluczowe sanktuarium (Jasna Góra, Łagiewniki, Santiago, Rzym, Synaj, Betlejem, Nazaret, Kafarnaum, Golgota)
  | 'holy-land'      // Ziemia Święta
  | 'leap-day';      // 29 lutego – Golgota

export interface PilgrimageDay {
  /** 1..365 or '29 II' for leap day */
  dayLabel: string;
  /** Numeric sort order (260.5 for 29 II) */
  order: number;
  /** Polish formatted date e.g. '14 VI' */
  date: string;
  /** Month key for grouping e.g. 'Czerwiec (I)' */
  monthGroup: string;
  /** Stage identifier */
  stageId: StageId;
  /** Route segment 'Start → End' */
  route: string;
  /** Walking distance in km (0 for winter pause, sea crossing, leap day) */
  distanceKm: number;
  /** Sea crossing distance in km if applicable */
  seaDistanceKm?: number;
  /** Overnight stop name + country */
  overnight: string;
  /** Country name in Polish */
  country: string;
  /** Spiritual / logistical notes */
  notes: string;
  /** Optional milestone flags */
  flags?: DayFlag[];
  /** True only for 29 lutego */
  isLeapDay?: boolean;
}

export interface StageDefinition {
  id: StageId;
  roman: string;
  triangle: 'Mały Trójkąt' | 'Duży Trójkąt';
  name: string;
  subtitle: string;
  dateRange: string;
  keyPoints: string;
  theologicalNote: string;
  accentColor: string;
}

export interface MapWaypoint {
  id: string;
  name: string;
  subtitle: string;
  date: string;
  stageId: StageId;
  /** Projected SVG coordinates on 1000x580 canvas */
  x: number;
  y: number;
  tier: 'hub' | 'major' | 'minor';
  labelOffset?: { dx: number; dy: number; anchor?: 'start' | 'middle' | 'end' };
}
