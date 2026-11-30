import { MEETING_POINTS } from '@/src/data/seed';
import { MeetingPoint } from '@/src/types';

interface AxisMapProps {
  fromPointId?: string;
  toPointId?: string;
  onSelectPoint?: (pointId: string) => void;
  compact?: boolean;
}

/**
 * Calcule le tracé SVG sur le corridor routier entre deux points de rencontre
 */
function buildRoutePolyline(from?: MeetingPoint, to?: MeetingPoint): string {
  if (!from || !to) return '';

  const points: Array<[number, number]> = [[from.x, from.y]];

  // Points intermédiaires de la dorsale autoroutière
  const patte: [number, number] = [188, 80];
  const rufisque: [number, number] = [298, 96];
  const diamniadio: [number, number] = [404, 96];
  const toglou: [number, number] = [506, 96];
  const aibd: [number, number] = [568, 170];
  const thiesEntry: [number, number] = [656, 74];

  const goingEast = from.orderIndex <= to.orderIndex;

  if (goingEast) {
    if (from.orderIndex < 4 && to.orderIndex > 4) points.push(patte);
    if (from.orderIndex < 5 && to.orderIndex > 5) points.push(rufisque);
    if (from.orderIndex < 6 && to.orderIndex > 6) points.push(diamniadio);
    if (from.orderIndex < 7 && to.orderIndex >= 7) points.push(toglou);
    if (from.id === 'mp-aibd' && to.orderIndex >= 9) {
      points.push(toglou);
    }
    if (to.id === 'mp-aibd' && from.orderIndex < 7) {
      // déjà passé par Toglou
    } else if (to.orderIndex > 9 && from.orderIndex < 9) {
      points.push(thiesEntry);
    }
    if (from.id !== 'mp-aibd' && to.id === 'mp-aibd') {
      points.push(aibd);
    }
  } else {
    if (from.orderIndex > 9 && to.orderIndex < 9) points.push(thiesEntry);
    if (from.id === 'mp-aibd' || (from.orderIndex >= 9 && to.orderIndex <= 8)) {
      points.push(toglou);
    } else if (from.orderIndex > 7 && to.orderIndex <= 7) {
      points.push(toglou);
    }
    if (from.orderIndex > 6 && to.orderIndex < 6) points.push(diamniadio);
    if (from.orderIndex > 5 && to.orderIndex < 5) points.push(rufisque);
    if (from.orderIndex > 4 && to.orderIndex < 4) points.push(patte);
  }

  points.push([to.x, to.y]);

  // Déduplication simple des points consécutifs identiques
  const deduped = points.filter(
    (p, idx) => idx === 0 || p[0] !== points[idx - 1][0] || p[1] !== points[idx - 1][1]
  );

  return deduped.map(([x, y]) => `${x},${y}`).join(' ');
}

export function AxisMap({
  fromPointId,
  toPointId,
  onSelectPoint,
  compact = false,
}: AxisMapProps) {
  const fromPoint = MEETING_POINTS.find((p) => p.id === fromPointId);
  const toPoint = MEETING_POINTS.find((p) => p.id === toPointId);
  const activeRoute = buildRoutePolyline(fromPoint, toPoint);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Schéma de l’axe Dakar – Thiès – AIBD
          </p>
          <p className="text-xs text-slate-500">
            {fromPoint && toPoint
              ? `${fromPoint.shortName} → ${toPoint.shortName}`
              : 'Points de rencontre vérifiés le long de l’autoroute à péage'}
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" />
            Départ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-accent inline-block" />
            Arrivée
          </span>
        </div>
      </div>

      <div className={`w-full bg-[#F8FAFC] ${compact ? 'p-2' : 'p-3 sm:p-4'}`}>
        <svg
          viewBox="0 0 800 220"
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Carte schématique de l'axe Dakar, Rufisque, Diamniadio, Péage de Toglou, AIBD et Thiès"
        >
          {/* Trait subtil de côte Atlantique / presqu'île du Cap-Vert */}
          <path
            d="M 10 30 Q 85 18 145 48 Q 210 78 275 112 Q 360 140 455 185 L 455 220 L 0 220 L 0 40 Z"
            fill="#EEF2F6"
          />
          <text
            x="24"
            y="204"
            fontSize="10"
            fill="#64748B"
            fontFamily="Inter, sans-serif"
            fontWeight="500"
          >
            Océan Atlantique
          </text>

          {/* Réseau routier de base */}
          <polyline
            points="68,146 118,94 188,80 298,96 404,96 506,96 656,74 706,104"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line
            x1="108"
            y1="52"
            x2="188"
            y2="80"
            stroke="#CBD5E1"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <line
            x1="108"
            y1="52"
            x2="118"
            y2="94"
            stroke="#CBD5E1"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="506"
            y1="96"
            x2="568"
            y2="170"
            stroke="#CBD5E1"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <line
            x1="656"
            y1="74"
            x2="742"
            y2="52"
            stroke="#CBD5E1"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* Trajet sélectionné mis en évidence */}
          {activeRoute && (
            <polyline
              points={activeRoute}
              fill="none"
              stroke="#0C6D50"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Étiquettes de zones */}
          <text x="64" y="24" fontSize="11" fontWeight="700" fill="#0F172A">
            DAKAR
          </text>
          <text x="272" y="130" fontSize="10" fontWeight="600" fill="#475569">
            Rufisque
          </text>
          <text x="376" y="130" fontSize="10" fontWeight="600" fill="#475569">
            Diamniadio
          </text>
          <text x="480" y="76" fontSize="10" fontWeight="600" fill="#475569">
            Péage Toglou
          </text>
          <text x="582" y="174" fontSize="11" fontWeight="700" fill="#0F172A">
            AIBD
          </text>
          <text x="688" y="24" fontSize="11" fontWeight="700" fill="#0F172A">
            THIÈS
          </text>

          {/* Points de rencontre */}
          {MEETING_POINTS.map((pt) => {
            const isFrom = pt.id === fromPointId;
            const isTo = pt.id === toPointId;
            const isActive = isFrom || isTo;

            // Placement intelligent du libellé pour éviter les chevauchements
            let labelX = pt.x;
            let labelY = pt.y - 12;
            let anchor: 'start' | 'middle' | 'end' = 'middle';

            if (pt.id === 'mp-dk-plateau') {
              labelX = pt.x + 10;
              labelY = pt.y + 18;
              anchor = 'start';
            } else if (pt.id === 'mp-dk-liberte6') {
              labelX = pt.x - 10;
              labelY = pt.y - 10;
              anchor = 'end';
            } else if (pt.id === 'mp-dk-vdn') {
              labelX = pt.x + 12;
              labelY = pt.y - 4;
              anchor = 'start';
            } else if (pt.id === 'mp-dk-patte') {
              labelX = pt.x;
              labelY = pt.y - 13;
              anchor = 'middle';
            } else if (pt.id === 'mp-rufisque' || pt.id === 'mp-diamniadio') {
              labelY = pt.y - 14;
            } else if (pt.id === 'mp-toglou') {
              labelY = pt.y + 20;
            } else if (pt.id === 'mp-aibd') {
              labelX = pt.x - 10;
              labelY = pt.y + 20;
              anchor = 'end';
            } else if (pt.id === 'mp-th-promenade') {
              labelX = pt.x - 8;
              labelY = pt.y - 12;
              anchor = 'end';
            } else if (pt.id === 'mp-th-gare') {
              labelX = pt.x;
              labelY = pt.y + 20;
              anchor = 'middle';
            } else if (pt.id === 'mp-th-uidt') {
              labelX = pt.x - 8;
              labelY = pt.y - 10;
              anchor = 'end';
            }

            return (
              <g
                key={pt.id}
                onClick={onSelectPoint ? () => onSelectPoint(pt.id) : undefined}
                className={onSelectPoint ? 'cursor-pointer' : undefined}
              >
                {isActive && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={11}
                    fill={isFrom ? '#0C6D50' : '#F7B802'}
                    opacity={0.22}
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 6.5 : 4.5}
                  fill={isFrom ? '#0C6D50' : isTo ? '#F7B802' : '#FFFFFF'}
                  stroke={isFrom ? '#08533D' : isTo ? '#594100' : '#64748B'}
                  strokeWidth={isActive ? 2.5 : 1.75}
                />
                {(isActive || !compact) && (
                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor={anchor}
                    fontSize={isActive ? '10.5' : '9'}
                    fontWeight={isActive ? '700' : '500'}
                    fill={isActive ? '#0F172A' : '#64748B'}
                  >
                    {pt.shortName}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
