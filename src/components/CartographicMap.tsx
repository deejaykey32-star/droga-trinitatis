import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { MAP_WAYPOINTS, projectGeo, STAGES } from '../data/pilgrimageData';
import { StageId } from '../data/types';

interface CartographicMapProps {
  onSelectStage: (stageId: StageId) => void;
}

// Route polylines projected onto 1000x560 canvas
function buildPath(coords: [number, number][]): string {
  return coords
    .map(([lon, lat], i) => {
      const { x, y } = projectGeo(lon, lat);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');
}

// Simplified clean continental coast silhouettes for Europe, Anatolia/Levant, North Africa
const EUROPE_SILHOUETTE = buildPath([
  [-9.5, 43.0], [-9.0, 38.5], [-5.5, 36.0], [0.0, 38.5], [3.2, 42.5], [5.5, 43.2],
  [8.8, 44.4], [12.3, 41.8], [15.8, 38.2], [18.5, 40.3], [14.0, 44.5], [13.5, 45.6],
  [18.0, 42.5], [20.5, 39.0], [23.8, 38.0], [26.0, 40.5], [28.9, 41.2], [28.0, 43.2],
  [30.5, 46.5], [36.0, 47.0], [38.0, 54.0], [21.0, 54.5], [14.0, 54.0], [8.5, 54.0],
  [2.0, 51.0], [-4.5, 48.4], [-1.5, 43.4], [-9.5, 43.0],
]);

const ANATOLIA_LEVANT_SILHOUETTE = buildPath([
  [26.5, 40.0], [29.0, 41.2], [35.0, 42.0], [41.5, 41.5], [41.5, 32.0], [36.5, 29.0],
  [35.0, 29.5], [34.8, 31.5], [35.5, 33.8], [36.0, 36.6], [33.0, 36.2], [29.0, 36.6],
  [26.5, 38.5], [26.5, 40.0],
]);

const EGYPT_SINAI_SILHOUETTE = buildPath([
  [24.0, 31.8], [29.8, 31.2], [32.3, 31.3], [34.3, 31.2], [34.9, 29.5], [34.0, 27.8],
  [32.6, 29.9], [33.2, 27.0], [24.0, 27.0], [24.0, 31.8],
]);

// Stage paths
const PATH_CAMINO = buildPath([
  [18.88, 50.25], [17.03, 51.1], [15.0, 51.15], [11.03, 50.98], [8.27, 50.0],
  [6.17, 49.12], [3.75, 47.46], [1.26, 45.83], [-1.23, 43.16], [-3.7, 42.34],
  [-5.57, 42.6], [-8.54, 42.88],
]);

const PATH_SANTIAGO_RZYM = buildPath([
  [-8.54, 42.88], [-6.05, 42.45], [-3.5, 42.0], [-0.88, 41.65], [1.84, 41.59],
  [2.89, 42.7], [4.63, 43.68], [7.26, 43.7], [8.94, 44.41], [10.5, 43.84],
  [11.33, 43.32], [12.75, 42.45], [12.49, 41.9],
]);

const PATH_RZYM_BRINDISI = buildPath([
  [12.49, 41.9], [14.21, 41.1], [15.5, 41.3], [16.87, 41.12], [17.94, 40.63],
]);

const PATH_EGIPT_SYNAJ = buildPath([
  [32.3, 31.26], [31.23, 30.04], [32.55, 29.97], [33.15, 28.9], [33.97, 28.54], [34.9, 29.5],
]);

const PATH_ZIEMIA_SWIETA = buildPath([
  [34.9, 29.5], [34.8, 30.6], [34.79, 31.25], [35.2, 31.7], [35.46, 31.86],
  [35.3, 32.7], [35.57, 32.88], [35.23, 31.78],
]);

const PATH_POWROT = buildPath([
  [35.23, 31.78], [35.9, 32.28], [36.29, 33.51], [36.71, 34.73], [36.16, 36.2],
  [34.89, 36.92], [32.48, 37.87], [30.54, 38.75], [29.72, 40.43], [28.97, 41.01],
  [26.55, 41.67], [24.75, 42.14], [23.32, 42.7], [21.9, 43.32], [20.46, 44.81],
  [19.66, 46.1], [19.04, 47.5], [19.14, 48.73], [18.74, 49.22], [18.63, 49.75],
  [18.88, 50.25],
]);

// Curved maritime ferry arc Brindisi -> Port Said
const brindisiPt = projectGeo(17.94, 40.63);
const portSaidPt = projectGeo(32.3, 31.26);
const seaMidX = (brindisiPt.x + portSaidPt.x) / 2 - 20;
const seaMidY = (brindisiPt.y + portSaidPt.y) / 2 + 52;
const PATH_MORZE = `M ${brindisiPt.x} ${brindisiPt.y} Q ${seaMidX} ${seaMidY} ${portSaidPt.x} ${portSaidPt.y}`;

export function CartographicMap({ onSelectStage }: CartographicMapProps) {
  const [activeStage, setActiveStage] = useState<StageId | 'all'>('all');
  const [selectedWpId, setSelectedWpId] = useState<string>('kochlowice');

  const selectedWp = MAP_WAYPOINTS.find((w) => w.id === selectedWpId) ?? MAP_WAYPOINTS[0];

  const isHighlighted = (id: StageId) => activeStage === 'all' || activeStage === id;

  return (
    <section id="mapa" className="py-16 md:py-24 border-b border-[#DFD8CA] bg-[#F5F1E8]/60">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs tracking-widest text-[#57534E] font-medium mb-2">
              Kartografia szlaku · Europa · Morze Śródziemne · Bliski Wschód
            </p>
            <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-[#1C1917]">
              Mapa Dwóch Trójkątów — Via Trinitatis 365
            </h2>
          </div>

          {/* Interactive Stage Highlight Filter */}
          <div className="flex flex-wrap gap-1.5 p-1 bg-[#EBE5DA] border border-[#DFD8CA] rounded-md">
            <button
              type="button"
              onClick={() => setActiveStage('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                activeStage === 'all'
                  ? 'bg-[#1C1917] text-[#FBF9F5]'
                  : 'text-[#44403C] hover:text-[#1C1917]'
              }`}
            >
              Cała pętla
            </button>
            {(
              [
                ['maly-trojkat', 'I. Mały Trójkąt'],
                ['camino', 'II. Camino'],
                ['santiago-rzym', 'III–IV. Rzym'],
                ['morze', 'V–VI. Włochy i Morze'],
                ['ziemia-swieta', 'VII–VIII. Synaj i Golgota'],
                ['powrot', 'IX. Powrót'],
              ] as [StageId, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveStage(id)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  activeStage === id
                    ? 'bg-[#8C3B1A] text-[#FBF9F5]'
                    : 'text-[#44403C] hover:text-[#1C1917]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Map Viewport Frame */}
        <div className="border border-[#D5CCBC] bg-[#FBF9F5] overflow-hidden">
          <div className="relative w-full overflow-x-auto">
            <svg
              viewBox="0 0 1000 560"
              className="w-full min-w-[740px] h-auto block select-none"
              role="img"
              aria-label="Interaktywna mapa kartograficzna pielgrzymki Droga365 Via Trinitatis 365"
            >
              {/* Archival Sea Background */}
              <rect x="0" y="0" width="1000" height="560" fill="var(--map-sea)" />

              {/* Graticule grid */}
              <g stroke="var(--map-grid)" strokeWidth="0.75" strokeDasharray="3 4">
                {[30, 35, 40, 45, 50].map((lat) => {
                  const p = projectGeo(0, lat);
                  return (
                    <g key={lat}>
                      <line x1="25" y1={p.y} x2="975" y2={p.y} />
                      <text x="14" y={p.y + 3} fontSize="9" fill="var(--map-grid-text)" className="font-mono" data-no-translate="true">
                        {lat}°N
                      </text>
                    </g>
                  );
                })}
                {[-5, 5, 15, 25, 35].map((lon) => {
                  const p = projectGeo(lon, 40);
                  return (
                    <g key={lon}>
                      <line x1={p.x} y1="20" x2={p.x} y2="540" />
                      <text x={p.x - 10} y="551" fontSize="9" fill="var(--map-grid-text)" className="font-mono" data-no-translate="true">
                        {lon >= 0 ? `${lon}°E` : `${Math.abs(lon)}°W`}
                      </text>
                    </g>
                  );
                })}
              </g>

              {/* Landmasses */}
              <g fill="var(--map-land)" stroke="var(--map-land-stroke)" strokeWidth="1.2">
                <path d={EUROPE_SILHOUETTE} />
                <path d={ANATOLIA_LEVANT_SILHOUETTE} />
                <path d={EGYPT_SINAI_SILHOUETTE} />
              </g>

              {/* Sea label */}
              <text
                x="485"
                y="412"
                fontSize="11"
                letterSpacing="4"
                fill="var(--map-sea-label)"
                className="font-serif italic"
              >
                MORZE ŚRÓDZIEMNE
              </text>

              {/* Stage Route Paths */}
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path
                  d={PATH_CAMINO}
                  stroke="var(--map-lapis)"
                  strokeWidth={isHighlighted('camino') ? 2.6 : 1.2}
                  opacity={isHighlighted('camino') ? 0.95 : 0.25}
                />
                <path
                  d={PATH_SANTIAGO_RZYM}
                  stroke="var(--map-route-alt)"
                  strokeWidth={isHighlighted('santiago-rzym') || isHighlighted('przerwa-zimowa') ? 2.6 : 1.2}
                  opacity={isHighlighted('santiago-rzym') || isHighlighted('przerwa-zimowa') ? 0.95 : 0.25}
                />
                <path
                  d={PATH_RZYM_BRINDISI}
                  stroke="var(--map-lapis)"
                  strokeWidth={isHighlighted('rzym-brindisi') || isHighlighted('morze') ? 2.6 : 1.2}
                  opacity={isHighlighted('rzym-brindisi') || isHighlighted('morze') ? 0.95 : 0.25}
                />
                <path
                  d={PATH_MORZE}
                  stroke="var(--map-sea-route)"
                  strokeWidth={isHighlighted('morze') ? 2.5 : 1.2}
                  strokeDasharray="6 5"
                  opacity={isHighlighted('morze') ? 0.95 : 0.3}
                />
                <path
                  d={PATH_EGIPT_SYNAJ}
                  stroke="var(--map-sinai)"
                  strokeWidth={isHighlighted('egipt-synaj') || isHighlighted('ziemia-swieta') ? 2.6 : 1.2}
                  opacity={isHighlighted('egipt-synaj') || isHighlighted('ziemia-swieta') ? 0.95 : 0.25}
                />
                <path
                  d={PATH_ZIEMIA_SWIETA}
                  stroke="var(--map-accent)"
                  strokeWidth={isHighlighted('ziemia-swieta') ? 2.8 : 1.2}
                  opacity={isHighlighted('ziemia-swieta') ? 1 : 0.25}
                />
                <path
                  d={PATH_POWROT}
                  stroke="var(--map-forest)"
                  strokeWidth={isHighlighted('powrot') ? 2.6 : 1.2}
                  opacity={isHighlighted('powrot') ? 0.95 : 0.25}
                />
              </g>

              {/* Sea Crossing Annotation */}
              <text
                x={seaMidX - 30}
                y={seaMidY + 14}
                fontSize="9.5"
                fill="var(--map-sea-route)"
                className="font-mono"
              >
                Przeprawa morska 12–14 I (1 780 km)
              </text>

              {/* Mały Trójkąt Zoom Inset (top-right archival cartouche) */}
              <g transform="translate(748, 28)">
                <rect
                  x="0"
                  y="0"
                  width="224"
                  height="152"
                  fill="var(--map-card)"
                  stroke={isHighlighted('maly-trojkat') ? 'var(--map-accent)' : 'var(--map-land-stroke)'}
                  strokeWidth={isHighlighted('maly-trojkat') ? 1.5 : 1}
                />
                <text x="12" y="20" fontSize="9.5" fill="var(--map-accent)" className="font-mono">
                  POWIĘKSZENIE · MAŁY TRÓJKĄT
                </text>
                <text x="12" y="34" fontSize="9" fill="var(--map-muted)">
                  14 VI – 28 VI · 15 dni · 401 km
                </text>

                {/* Triangle geometry inside inset */}
                <path
                  d="M 54 110 L 98 58"
                  stroke="var(--map-accent)"
                  strokeWidth="2"
                  fill="none"
                />
                <path
                  d="M 98 58 L 176 116"
                  stroke="var(--map-accent)"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  fill="none"
                />
                <path
                  d="M 176 116 L 54 110"
                  stroke="var(--map-route-alt)"
                  strokeWidth="1.8"
                  fill="none"
                />

                <circle cx="54" cy="110" r="4.5" fill="var(--map-accent)" stroke="var(--map-card)" strokeWidth="1.5" />
                <circle cx="98" cy="58" r="3.8" fill="var(--map-ink)" stroke="var(--map-card)" strokeWidth="1.2" />
                <circle cx="176" cy="116" r="3.8" fill="var(--map-ink)" stroke="var(--map-card)" strokeWidth="1.2" />

                <text x="54" y="128" fontSize="9.5" fontWeight="600" textAnchor="middle" fill="var(--map-ink)">
                  Kochłowice
                </text>
                <text x="54" y="139" fontSize="8" textAnchor="middle" fill="var(--map-accent)" className="font-mono" data-no-translate="true">
                  14 VI / 28–29 VI
                </text>

                <text x="108" y="61" fontSize="9.5" fontWeight="600" fill="var(--map-ink)">
                  Jasna Góra (17 VI)
                </text>
                <text x="148" y="83" fontSize="8" fill="var(--map-accent)" className="font-mono">
                  7 dni ciszy (18–24 VI)
                </text>
                <text x="176" y="134" fontSize="9.5" fontWeight="600" textAnchor="end" fill="var(--map-ink)">
                  Łagiewniki (24 VI)
                </text>
              </g>

              {/* Clickable Waypoints */}
              {MAP_WAYPOINTS.filter((w) => w.id !== 'jasna-gora' && w.id !== 'lagiewniki').map((wp) => {
                const isSelected = wp.id === selectedWp.id;
                const r = wp.tier === 'hub' ? 6.5 : wp.tier === 'major' ? 5 : 3.5;
                const fill =
                  wp.tier === 'hub' ? 'var(--map-accent)' : wp.tier === 'major' ? 'var(--map-ink)' : 'var(--map-muted)';
                const off = wp.labelOffset ?? { dx: 8, dy: -8, anchor: 'start' as const };
                return (
                  <g
                    key={wp.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setSelectedWpId(wp.id);
                      setActiveStage(wp.stageId);
                    }}
                  >
                    {isSelected && (
                      <circle
                        cx={wp.x}
                        cy={wp.y}
                        r={r + 5}
                        fill="none"
                        stroke="var(--map-accent)"
                        strokeWidth="1.5"
                      />
                    )}
                    <circle cx={wp.x} cy={wp.y} r={r} fill={fill} stroke="var(--map-card)" strokeWidth="1.5" />
                    <text
                      x={wp.x + off.dx}
                      y={wp.y + off.dy}
                      textAnchor={off.anchor ?? 'start'}
                      fontSize={wp.tier === 'minor' ? '9.5' : '11'}
                      fontWeight={wp.tier === 'minor' ? '500' : '700'}
                      fill="var(--map-ink)"
                    >
                      {wp.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Selected Waypoint Inspection Bar */}
          <div className="border-t border-[#DFD8CA] px-5 py-4 bg-[#F2EDE4]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                <span className="font-mono text-[#8C3B1A]">{selectedWp.date}</span>
                <span aria-hidden="true">·</span>
                <span>{STAGES.find((s) => s.id === selectedWp.stageId)?.name}</span>
              </div>
              <div className="text-lg font-serif font-semibold text-[#1C1917]">
                {selectedWp.name} — <span className="font-normal text-[#44403C]">{selectedWp.subtitle}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectStage(selectedWp.stageId)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1C1917] text-[#FBF9F5] rounded hover:bg-[#8C3B1A] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              <span>Przejdź do etapu w harmonogramie</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
