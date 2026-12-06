import { PART1_DAYS } from './part1_maly_i_camino';
import { PART2_DAYS } from './part2_rzym_i_przerwa';
import { PART3_DAYS } from './part3_ital_egipt_ziemia';
import { PART4_DAYS } from './part4_powrot_kochlowice';
import { MapWaypoint, PilgrimageDay, StageDefinition, StageId } from './types';

export const ALL_DAYS: PilgrimageDay[] = [
  ...PART1_DAYS,
  ...PART2_DAYS,
  ...PART3_DAYS,
  ...PART4_DAYS,
];

export const STAGES: StageDefinition[] = [
  {
    id: 'maly-trojkat',
    roman: 'I',
    triangle: 'Mały Trójkąt',
    name: 'Mały Trójkąt (w tym Przerwa Letnia w ciszy)',
    subtitle: 'Kochłowice — Jasna Góra — Łagiewniki — Kochłowice',
    dateRange: '14 VI – 28 VI',
    keyPoints: 'Kochłowice (start), Jasna Góra, 7 dni ciszy (18–24 VI): kulminacja 21 VI na Pustyni Błędowskiej, pobyt w Ojcowie w Dzień Ojca (23 VI), Łagiewniki, Kalwaria, Kochłowice (meta)',
    theologicalNote: 'Pętla otwierająca z Kochłowic; obejmuje 7-dniową Przerwę Letnią w ciszy (18–24 VI, jeden stały zakres 30 minut kontemplacji ciszy dziennie — jak w przerwie zimowej i 2. części Etapu 4) — znak Pierwszego Rozmnożenia Chleba (Mt 14,13–21: zbawienie Izraela) z kulminacją 21 VI (w urodziny autora) na Pustyni Błędowskiej i pobytem w Ojcowie w Dzień Ojca (23 VI).',
    accentColor: '#8C3B1A',
  },
  {
    id: 'camino',
    roman: 'II',
    triangle: 'Duży Trójkąt',
    name: 'Droga na Zachód — Via Regia i Camino de Santiago',
    subtitle: 'Kochłowice — Görlitz — Erfurt — Vézelay — Santiago de Compostela',
    dateRange: '29 VI – 30 IX',
    keyPoints: 'Kochłowice (start Dużego Trójkąta), Wrocław, Görlitz, Erfurt, Moguncja, Vézelay, Pireneje, Burgos, León, Santiago de Compostela',
    theologicalNote: 'Wyjście w uroczystość św. Piotra i Pawła ku zachodnim krańcom Europy; oczyszczenie na hiszpańskiej Mesecie.',
    accentColor: '#1E3A8A',
  },
  {
    id: 'santiago-rzym',
    roman: 'III',
    triangle: 'Duży Trójkąt',
    name: 'Od św. Jakuba do św. Piotra — Przez Prowansję i Via Francigena',
    subtitle: 'Santiago — Saragossa — Montserrat — Arles — Siena — Greccio — Rzym',
    dateRange: '1 X – 16 XII',
    keyPoints: 'Saragossa (El Pilar), Montserrat, Arles, Nicea, Genua, Lukka, Siena, Greccio (8 XII), Subiaco, Watykan / Rzym',
    theologicalNote: 'Zwrot na wschód — od grobu św. Jakuba przez sanktuaria Maryjne i franciszkańskie Greccio ku progom Apostolskim.',
    accentColor: '#5B4B3A',
  },
  {
    id: 'przerwa-zimowa',
    roman: 'IV',
    triangle: 'Duży Trójkąt',
    name: 'Przerwa Zimowa w Watykanie i Rzymie (0 km/dzień)',
    subtitle: 'Bazylika Matki Bożej Większej (Santa Maria Maggiore · Sacra Culla)',
    dateRange: '17 XII – 24 XII',
    keyPoints: 'Santa Maria Maggiore („Betlejem Zachodu”), Relikwie Świętego Żłóbka, Antyfony „O”, Przesilenie zimowe 21 XII (O Oriens), Pasterka',
    theologicalNote: 'Drugie rozmnożenie chleba (Mt 15,29–39: 7 chlebów, 7 koszów) — zbawienie pogan całego świata oraz osiem dni zatrzymania (symbol Ósmego Dnia i Zmartwychwstania) z jednym stałym zakresem 30 minut kontemplacji ciszy dziennie (jak w przerwie letniej i 2. części Etapu 4).',
    accentColor: '#8C3B1A',
  },
  {
    id: 'rzym-brindisi',
    roman: 'V',
    triangle: 'Duży Trójkąt',
    name: 'Wyruszenie w Boże Narodzenie — Via Appia na Południe Włoch',
    subtitle: 'Rzym (Santa Maria Maggiore) — Capua — Bari — Brindisi',
    dateRange: '25 XII – 11 I',
    keyPoints: 'Wyjście 25 XII po Mszy św., Via Appia Antica, Benevento, Trzech Króli (6 I), Bari (św. Mikołaj), Port Brindisi',
    theologicalNote: 'Wyruszenie w Boże Narodzenie po Mszy św. za światłem jak pasterze i Trzej Królowie ku Egiptowi i Ziemi Świętej.',
    accentColor: '#1E3A8A',
  },
  {
    id: 'morze',
    roman: 'VI',
    triangle: 'Duży Trójkąt',
    name: 'Przeprawa Morska przez Morze Śródziemne',
    subtitle: 'Brindisi (Włochy) — Morze Jońskie i Lewantyńskie — Port Said (Egipt)',
    dateRange: '12 I – 14 I',
    keyPoints: 'Port Brindisi, Morze Śródziemne na południe od Krety, Port Said (0% transportu kołowego — 1 780 km morzem)',
    theologicalNote: 'Jedyny dopuszczalny odcinek niepieszy (morski); przejście szlakiem morskim św. Pawła z Europy do Afryki.',
    accentColor: '#1D4ED8',
  },
  {
    id: 'egipt-synaj',
    roman: 'VII',
    triangle: 'Duży Trójkąt',
    name: 'Egipt (Szlak Świętej Rodziny) i Półwysep Synaj',
    subtitle: 'Port Said — Stary Kair — Suez — Góra Synaj — Taba / Ejlat',
    dateRange: '15 I – 7 II',
    keyPoints: 'Matarija, Stary Kair (Święta Rodzina), Suez, Źródła Mojżesza, Oaza Feiran, Góra Synaj / św. Katarzyna (1 II), Taba',
    theologicalNote: 'Powtórzenie biblijnego Exodusu i ucieczki Świętej Rodziny — pustynna szkoła Przymierza przed wejściem do Ziemi Obiecanej.',
    accentColor: '#9A3412',
  },
  {
    id: 'ziemia-swieta',
    roman: 'VIII',
    triangle: 'Duży Trójkąt',
    name: 'Ziemia Święta — Szlak Wędrówki Jezusa na Golgotę',
    subtitle: 'Ejlat — Negew — Betlejem — Nazaret — Kafarnaum — Jerozolima / Golgota',
    dateRange: '8 II – 28 II (+ 29 II)',
    keyPoints: 'Negew, Beer Szewa, Hebron, Betlejem (16 II), Jordan/Jerycho, Nazaret (21 II), Kafarnaum/Tabgha (23 II), Golgota (28 II + 29 II)',
    theologicalNote: 'Pełny łuk Ewangelii: od Groty Narodzenia przez oba miejsca rozmnożenia chleba w Galilei po Golgotę — punkt zwrotny (29 II w roku przestępnym).',
    accentColor: '#8C3B1A',
  },
  {
    id: 'powrot',
    roman: 'IX',
    triangle: 'Duży Trójkąt',
    name: 'Powrót Lądowy — Bliski Wschód, Turcja i Bałkany',
    subtitle: 'Jerozolima — Damaszek — Antiochia — Tars — Nicea — Stambuł — Sofia — Belgrad — Budapeszt — Kochłowice',
    dateRange: '1 III – 13 VI',
    keyPoints: 'Damaszek, Antiochia (17 III), Tars (22 III), Ikonium, Nicea (11 IV), Stambuł (17 IV), Sofia, Belgrad, Budapeszt, Kochłowice (13 VI)',
    theologicalNote: 'Droga z posłaniem paschalnym przez pierwsze wspólnoty chrześcijańskie św. Pawła i Sobór Nicejski aż do zamknięcia 365. dnia w Kochłowicach.',
    accentColor: '#1C4532',
  },
];

export interface StageBalanceRow {
  stage: StageDefinition;
  daysRegular: number;
  daysLeap: number;
  walkingDays: number;
  walkingKm: number;
  seaKm: number;
  avgKmPerWalkingDay: number;
}

export function computeStageBalances(): {
  rows: StageBalanceRow[];
  totals: {
    daysRegular: number;
    daysLeap: number;
    walkingDays: number;
    pauseDaysRegular: number;
    seaDays: number;
    walkingKm: number;
    seaKm: number;
    avgKmPerWalkingDay: number;
  };
} {
  const rows: StageBalanceRow[] = STAGES.map((stage) => {
    const stageDays = ALL_DAYS.filter((d) => d.stageId === stage.id);
    const regularDays = stageDays.filter((d) => !d.isLeapDay);
    const walkingDays = regularDays.filter((d) => d.distanceKm > 0).length;
    const walkingKm = regularDays.reduce((acc, d) => acc + d.distanceKm, 0);
    const seaKm = regularDays.reduce((acc, d) => acc + (d.seaDistanceKm ?? 0), 0);

    return {
      stage,
      daysRegular: regularDays.length,
      daysLeap: stageDays.length,
      walkingDays,
      walkingKm,
      seaKm,
      avgKmPerWalkingDay: walkingDays > 0 ? Math.round((walkingKm / walkingDays) * 10) / 10 : 0,
    };
  });

  const daysRegular = rows.reduce((a, r) => a + r.daysRegular, 0);
  const daysLeap = rows.reduce((a, r) => a + r.daysLeap, 0);
  const walkingDays = rows.reduce((a, r) => a + r.walkingDays, 0);
  const walkingKm = rows.reduce((a, r) => a + r.walkingKm, 0);
  const seaKm = rows.reduce((a, r) => a + r.seaKm, 0);
  const seaDays = ALL_DAYS.filter((d) => !d.isLeapDay && d.stageId === 'morze').length;
  const pauseDaysRegular = daysRegular - walkingDays - seaDays;

  return {
    rows,
    totals: {
      daysRegular,
      daysLeap,
      walkingDays,
      pauseDaysRegular,
      seaDays,
      walkingKm,
      seaKm,
      avgKmPerWalkingDay: walkingDays > 0 ? Math.round((walkingKm / walkingDays) * 10) / 10 : 0,
    },
  };
}

export const MONTH_ORDER = [
  'Czerwiec (start)',
  'Lipiec',
  'Sierpień',
  'Wrzesień',
  'Październik',
  'Listopad',
  'Grudzień',
  'Styczeń',
  'Luty',
  'Marzec',
  'Kwiecień',
  'Maj',
  'Czerwiec (finał)',
];

/**
 * Geographic SVG projection for the interactive Europe–Mediterranean–Holy Land map
 * Bounds: lon [-11 .. 41], lat [26 .. 55] projected onto 1000 x 560 canvas
 */
export function projectGeo(lon: number, lat: number): { x: number; y: number } {
  const minLon = -11;
  const maxLon = 42;
  const minLat = 26.5;
  const maxLat = 55;
  const x = ((lon - minLon) / (maxLon - minLon)) * 920 + 40;
  const y = ((maxLat - lat) / (maxLat - minLat)) * 490 + 35;
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

export const MAP_WAYPOINTS: MapWaypoint[] = [
  {
    id: 'kochlowice',
    name: 'Kochłowice',
    subtitle: 'Punkt węzłowy (3×): 14 VI · 28–29 VI · 13 VI',
    date: '14 VI / 28–29 VI / 13 VI',
    stageId: 'maly-trojkat',
    ...projectGeo(18.88, 50.25),
    tier: 'hub',
    labelOffset: { dx: 12, dy: -12, anchor: 'start' },
  },
  {
    id: 'jasna-gora',
    name: 'Jasna Góra',
    subtitle: 'Mały Trójkąt · Start 7 dni ciszy (18 VI)',
    date: '17 VI',
    stageId: 'maly-trojkat',
    ...projectGeo(19.1, 50.81),
    tier: 'minor',
    labelOffset: { dx: 10, dy: -10, anchor: 'start' },
  },
  {
    id: 'lagiewniki',
    name: 'Łagiewniki',
    subtitle: 'Koniec ciszy letniej (24 VI)',
    date: '24 VI',
    stageId: 'maly-trojkat',
    ...projectGeo(19.93, 50.02),
    tier: 'minor',
    labelOffset: { dx: 12, dy: 8, anchor: 'start' },
  },
  {
    id: 'erfurt',
    name: 'Erfurt / Via Regia',
    subtitle: 'Ekumeniczny Szlak Pielgrzymkowy',
    date: '18 VII',
    stageId: 'camino',
    ...projectGeo(11.03, 50.98),
    tier: 'minor',
    labelOffset: { dx: 0, dy: -12, anchor: 'middle' },
  },
  {
    id: 'vezelay',
    name: 'Vézelay',
    subtitle: 'Voie de Vézelay · Wniebowzięcie',
    date: '14 VIII',
    stageId: 'camino',
    ...projectGeo(3.75, 47.46),
    tier: 'minor',
    labelOffset: { dx: -8, dy: -10, anchor: 'end' },
  },
  {
    id: 'santiago',
    name: 'Santiago de Compostela',
    subtitle: 'Zachodni wierzchołek Dużego Trójkąta',
    date: '30 IX',
    stageId: 'camino',
    ...projectGeo(-8.54, 42.88),
    tier: 'major',
    labelOffset: { dx: 12, dy: -12, anchor: 'start' },
  },
  {
    id: 'montserrat',
    name: 'Montserrat',
    subtitle: 'Sanktuarium Czarnej Madonny',
    date: '25 X',
    stageId: 'santiago-rzym',
    ...projectGeo(1.84, 41.59),
    tier: 'minor',
    labelOffset: { dx: 0, dy: 16, anchor: 'middle' },
  },
  {
    id: 'rzym',
    name: 'Watykan / Rzym',
    subtitle: 'Przerwa zimowa (17–24 XII · Santa Maria Maggiore)',
    date: '16–25 XII',
    stageId: 'przerwa-zimowa',
    ...projectGeo(12.49, 41.9),
    tier: 'major',
    labelOffset: { dx: -12, dy: 14, anchor: 'end' },
  },
  {
    id: 'brindisi',
    name: 'Brindisi',
    subtitle: 'Koniec Via Appia · Start przeprawy morskiej',
    date: '11–12 I',
    stageId: 'rzym-brindisi',
    ...projectGeo(17.94, 40.63),
    tier: 'minor',
    labelOffset: { dx: 10, dy: -6, anchor: 'start' },
  },
  {
    id: 'portsaid',
    name: 'Port Said',
    subtitle: 'Zejście na ląd afrykański po przeprawie',
    date: '14 I',
    stageId: 'morze',
    ...projectGeo(32.3, 31.26),
    tier: 'minor',
    labelOffset: { dx: -10, dy: -10, anchor: 'end' },
  },
  {
    id: 'kair',
    name: 'Kair (Stary Kair)',
    subtitle: 'Szlak Świętej Rodziny',
    date: '20 I',
    stageId: 'egipt-synaj',
    ...projectGeo(31.23, 30.04),
    tier: 'minor',
    labelOffset: { dx: -10, dy: 12, anchor: 'end' },
  },
  {
    id: 'synaj',
    name: 'Góra Synaj',
    subtitle: 'Klasztor św. Katarzyny · Dekalog',
    date: '1 II',
    stageId: 'egipt-synaj',
    ...projectGeo(33.97, 28.54),
    tier: 'major',
    labelOffset: { dx: -10, dy: 16, anchor: 'end' },
  },
  {
    id: 'jerozolima',
    name: 'Jerozolima / Golgota',
    subtitle: 'Betlejem · Nazaret · Kafarnaum · 28 II (+29 II)',
    date: '28 II (+29 II)',
    stageId: 'ziemia-swieta',
    ...projectGeo(35.23, 31.78),
    tier: 'major',
    labelOffset: { dx: 12, dy: 4, anchor: 'start' },
  },
  {
    id: 'antiochia',
    name: 'Antiochia / Tars',
    subtitle: 'Śladami św. Pawła Apostoła',
    date: '17–22 III',
    stageId: 'powrot',
    ...projectGeo(36.16, 36.2),
    tier: 'minor',
    labelOffset: { dx: 10, dy: 4, anchor: 'start' },
  },
  {
    id: 'stambul',
    name: 'Stambuł / Nicea',
    subtitle: 'Powrót do Europy · Credo Nicejskie',
    date: '11–17 IV',
    stageId: 'powrot',
    ...projectGeo(28.97, 41.01),
    tier: 'major',
    labelOffset: { dx: 12, dy: -6, anchor: 'start' },
  },
  {
    id: 'belgrad',
    name: 'Sofia / Belgrad',
    subtitle: 'Korytarz bałkański Via Diagonalis',
    date: '3–14 V',
    stageId: 'powrot',
    ...projectGeo(20.46, 44.81),
    tier: 'minor',
    labelOffset: { dx: 10, dy: 4, anchor: 'start' },
  },
  {
    id: 'budapeszt',
    name: 'Budapeszt',
    subtitle: 'Bazylika św. Stefana · 20 dni do mety',
    date: '24 V',
    stageId: 'powrot',
    ...projectGeo(19.04, 47.5),
    tier: 'minor',
    labelOffset: { dx: -10, dy: 4, anchor: 'end' },
  },
];
