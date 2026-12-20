import React, { useMemo, useRef, useState } from 'react';
import { useTrip } from '../../context/TripContext';
import {
  EL_SALVADOR_OUTLINE_PATH,
  HIGHLAND_CONTOUR_PATH,
  MAP_HEIGHT,
  MAP_LAKES,
  MAP_VOLCANOES,
  MAP_WATERMARKS,
  MAP_WIDTH,
  projectCoord,
} from '../../data/elSalvadorGeo';
import { PART_META } from '../../data/defaultTripData';
import type { ListCategory, TripPart } from '../../types/trip';
import { gmapsSearch, pluralize, wazeSearch } from '../../utils/helpers';
import {
  IconCheck,
  IconClose,
  IconCompass,
  IconNavArrow,
  IconPin,
  IconPlus,
} from '../icons/CustomIcons';

type MapLayer = 'route' | 'places' | 'eat';

interface MapPin {
  id: string;
  layer: MapLayer;
  part: TripPart;
  title: string;
  subtitle: string;
  note: string;
  query: string;
  x: number;
  y: number;
  order?: number;
  day?: number;
  listCat?: ListCategory;
  listItemId?: string;
  done?: boolean;
}

interface ElSalvadorMapProps {
  onJumpToDay?: (day: number) => void;
}

const TRIP_FOCUS_VIEW = { x: 42, y: 76, w: 295, h: 226 };
const FULL_COUNTRY_VIEW = { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT };

export const ElSalvadorMap: React.FC<ElSalvadorMapProps> = ({ onJumpToDay }) => {
  const { state, toggleListItem } = useTrip();

  const [activeLayers, setActiveLayers] = useState<Record<MapLayer, boolean>>({
    route: true,
    places: true,
    eat: false,
  });
  const [partFilter, setPartFilter] = useState<'all' | TripPart>('all');
  const [selectedPinId, setSelectedPinId] = useState<string | null>('r2');
  const [viewMode, setViewMode] = useState<'trip' | 'country'>('trip');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [expanded, setExpanded] = useState(false);

  const dragRef = useRef<{ active: boolean; sx: number; sy: number; px: number; py: number }>({
    active: false,
    sx: 0,
    sy: 0,
    px: 0,
    py: 0,
  });

  const baseView = viewMode === 'trip' ? TRIP_FOCUS_VIEW : FULL_COUNTRY_VIEW;
  const vbW = baseView.w / zoom;
  const vbH = baseView.h / zoom;
  const vbX = baseView.x + (baseView.w - vbW) / 2 - pan.x;
  const vbY = baseView.y + (baseView.h - vbH) / 2 - pan.y;

  const pins = useMemo<MapPin[]>(() => {
    const out: MapPin[] = [];

    state.route.forEach((leg, idx) => {
      if (leg.lat == null || leg.lng == null) return;
      const jitterX = leg.id === 'r9' ? 6 : 0;
      const jitterY = leg.id === 'r9' ? 5 : 0;
      const pt = projectCoord(leg.lat, leg.lng);
      out.push({
        id: leg.id,
        layer: 'route',
        part: leg.part,
        title: leg.name,
        subtitle: leg.stage,
        note: leg.note,
        query: leg.query || leg.name,
        x: pt.x + jitterX,
        y: pt.y + jitterY,
        order: idx + 1,
        day: leg.day,
      });
    });

    state.lists.places.forEach((item) => {
      if (item.lat == null || item.lng == null) return;
      const pt = projectCoord(item.lat, item.lng);
      out.push({
        id: item.id,
        layer: 'places',
        part: item.part || 'p1',
        title: item.text,
        subtitle: item.group,
        note: item.note,
        query: item.q || `${item.text}, El Salvador`,
        x: pt.x,
        y: pt.y,
        listCat: 'places',
        listItemId: item.id,
        done: item.done,
      });
    });

    state.lists.eat.forEach((item) => {
      if (item.lat == null || item.lng == null) return;
      const pt = projectCoord(item.lat, item.lng);
      out.push({
        id: item.id,
        layer: 'eat',
        part: item.part || 'p1',
        title: item.text,
        subtitle: item.group,
        note: item.note,
        query: item.q || `${item.text}, El Salvador`,
        x: pt.x,
        y: pt.y,
        listCat: 'eat',
        listItemId: item.id,
        done: item.done,
      });
    });

    return out;
  }, [state.route, state.lists.places, state.lists.eat]);

  const visiblePins = useMemo(
    () =>
      pins.filter(
        (p) => activeLayers[p.layer] && (partFilter === 'all' || p.part === partFilter)
      ),
    [pins, activeLayers, partFilter]
  );

  const routeSegments = useMemo(() => {
    const legs = state.route.filter((r) => r.lat != null && r.lng != null);
    const segs: { id: string; part: TripPart; x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let i = 0; i < legs.length - 1; i++) {
      const a = projectCoord(legs[i].lat!, legs[i].lng!);
      const b = projectCoord(legs[i + 1].lat!, legs[i + 1].lng!);
      if (partFilter !== 'all' && legs[i].part !== partFilter && legs[i + 1].part !== partFilter) {
        continue;
      }
      segs.push({
        id: `${legs[i].id}-${legs[i + 1].id}`,
        part: legs[i + 1].part,
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
      });
    }
    return segs;
  }, [state.route, partFilter]);

  const selectedPin = pins.find((p) => p.id === selectedPinId) || null;

  const toggleLayer = (layer: MapLayer) => {
    setActiveLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };

  const resetCamera = (mode: 'trip' | 'country') => {
    setViewMode(mode);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest('[data-pin]')) return;
    dragRef.current = {
      active: true,
      sx: e.clientX,
      sy: e.clientY,
      px: pan.x,
      py: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = vbW / rect.width;
    const scaleY = vbH / rect.height;
    const dx = (e.clientX - dragRef.current.sx) * scaleX;
    const dy = (e.clientY - dragRef.current.sy) * scaleY;
    setPan({ x: dragRef.current.px + dx, y: dragRef.current.py + dy });
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  const partColorHex = (part: TripPart) =>
    part === 'p1' ? '#818CF8' : part === 'p2' ? '#34D399' : '#38BDF8';

  const pinScale = 1 / Math.sqrt(zoom);

  return (
    <div className={`map-shell glass-card ${expanded ? 'expanded' : ''}`}>
      <div className="map-top-bar">
        <div className="map-title-group">
          <span className="map-badge-icon">
            <IconCompass size={15} />
          </span>
          <div className="min-w-0">
            <div className="map-card-title">Interactive offline map</div>
            <div className="map-card-sub tabular">
              {pluralize(visiblePins.length, 'pin')} · Drag to pan, tap any pin
            </div>
          </div>
        </div>
        <button type="button" className="btn-glass xs" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Compact' : 'Expand'}
        </button>
      </div>

      <div className="map-controls-strip">
        <div className="map-pill-group">
          <button
            type="button"
            className={`map-filter-pill ${activeLayers.route ? 'on' : ''}`}
            onClick={() => toggleLayer('route')}
          >
            <span className="mf-dot route" /> Route
          </button>
          <button
            type="button"
            className={`map-filter-pill ${activeLayers.places ? 'on' : ''}`}
            onClick={() => toggleLayer('places')}
          >
            <span className="mf-dot places" /> Places
          </button>
          <button
            type="button"
            className={`map-filter-pill ${activeLayers.eat ? 'on' : ''}`}
            onClick={() => toggleLayer('eat')}
          >
            <span className="mf-dot eat" /> Eat
          </button>
        </div>

        <div className="map-pill-group">
          {(['all', 'p1', 'p2', 'p3'] as const).map((k) => (
            <button
              key={k}
              type="button"
              className={`map-part-pill ${partFilter === k ? 'active' : ''} ${k !== 'all' ? k : ''}`}
              onClick={() => setPartFilter(k)}
            >
              {k === 'all' ? 'All' : k.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="map-canvas-wrap">
        <svg
          viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
          className="map-svg"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          role="img"
          aria-label="Interactive offline topographic map of El Salvador road trip"
        >
          <defs>
            <radialGradient id="mapOceanGlow" cx="35%" cy="72%" r="65%">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect x="-120" y="-120" width="900" height="640" fill="var(--map-water)" />
          <rect x="0" y="0" width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#mapOceanGlow)" />

          {[80, 160, 240, 320, 400, 480].map((gx) => (
            <line key={`gx-${gx}`} x1={gx} y1="0" x2={gx} y2={MAP_HEIGHT} stroke="var(--map-contour)" strokeWidth="0.6" />
          ))}
          {[60, 120, 180, 240, 300].map((gy) => (
            <line key={`gy-${gy}`} x1="0" y1={gy} x2={MAP_WIDTH} y2={gy} stroke="var(--map-contour)" strokeWidth="0.6" />
          ))}

          <path
            d={EL_SALVADOR_OUTLINE_PATH}
            fill="var(--map-land)"
            stroke="var(--map-land-stroke)"
            strokeWidth={1.3 * pinScale}
            strokeLinejoin="round"
          />

          <path
            d={HIGHLAND_CONTOUR_PATH}
            fill="rgba(52, 211, 153, 0.04)"
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth={0.8 * pinScale}
            strokeDasharray="3 3"
          />

          {MAP_LAKES.map((lake) => (
            <path
              key={lake.id}
              d={lake.path}
              fill="rgba(45, 212, 191, 0.34)"
              stroke="rgba(94, 234, 212, 0.65)"
              strokeWidth={0.7 * pinScale}
            />
          ))}

          {MAP_VOLCANOES.map((v) => (
            <polygon
              key={v.id}
              points={`${v.x},${v.y - 3.6 * pinScale} ${v.x - 3.2 * pinScale},${v.y + 2.2 * pinScale} ${v.x + 3.2 * pinScale},${v.y + 2.2 * pinScale}`}
              fill="#F59E0B"
              fillOpacity="0.45"
              stroke="#FDE68A"
              strokeWidth={0.5 * pinScale}
              opacity="0.55"
            />
          ))}

          {MAP_WATERMARKS.map((w) => (
            <text
              key={w.label}
              x={w.x}
              y={w.y}
              textAnchor="middle"
              fill="var(--text-muted)"
              fillOpacity="0.55"
              fontSize={w.size * pinScale}
              fontWeight="700"
              letterSpacing="0.8"
              style={{ pointerEvents: 'none', userSelect: 'none' }}
            >
              {w.label}
            </text>
          ))}

          {activeLayers.route &&
            routeSegments.map((seg) => (
              <line
                key={seg.id}
                x1={seg.x1}
                y1={seg.y1}
                x2={seg.x2}
                y2={seg.y2}
                stroke={partColorHex(seg.part)}
                strokeWidth={2 * pinScale}
                strokeLinecap="round"
                strokeDasharray={`${4 * pinScale} ${3 * pinScale}`}
                strokeOpacity="0.82"
              />
            ))}

          {visiblePins
            .filter((p) => p.layer !== 'route')
            .map((pin) => {
              const isSelected = pin.id === selectedPinId;
              const color = pin.layer === 'eat' ? '#F59E0B' : partColorHex(pin.part);
              const r = (isSelected ? 5.6 : 3.6) * pinScale;
              return (
                <g
                  key={pin.id}
                  data-pin={pin.id}
                  className="map-pin-group"
                  onClick={() => setSelectedPinId(pin.id)}
                >
                  {isSelected && (
                    <circle cx={pin.x} cy={pin.y} r={10 * pinScale} fill={color} fillOpacity="0.24" />
                  )}
                  <circle
                    cx={pin.x}
                    cy={pin.y}
                    r={r}
                    fill={pin.done ? '#10B981' : color}
                    stroke="#06080E"
                    strokeWidth={1.1 * pinScale}
                    opacity={pin.done ? 0.65 : 0.95}
                  />
                </g>
              );
            })}

          {visiblePins
            .filter((p) => p.layer === 'route')
            .map((pin) => {
              const isSelected = pin.id === selectedPinId;
              const color = partColorHex(pin.part);
              const r = (isSelected ? 8.2 : 6.4) * pinScale;
              return (
                <g
                  key={pin.id}
                  data-pin={pin.id}
                  className="map-pin-group"
                  onClick={() => setSelectedPinId(pin.id)}
                >
                  {isSelected && (
                    <circle cx={pin.x} cy={pin.y} r={13.5 * pinScale} fill={color} fillOpacity="0.26" />
                  )}
                  <circle
                    cx={pin.x}
                    cy={pin.y}
                    r={r}
                    fill={color}
                    stroke="#FFFFFF"
                    strokeWidth={(isSelected ? 1.8 : 1.2) * pinScale}
                  />
                  <text
                    x={pin.x}
                    y={pin.y + 2.5 * pinScale}
                    textAnchor="middle"
                    fill="#06080E"
                    fontSize={6.8 * pinScale}
                    fontWeight="800"
                    style={{ pointerEvents: 'none', userSelect: 'none' }}
                  >
                    {pin.order}
                  </text>
                </g>
              );
            })}
        </svg>

        <div className="map-camera-controls">
          <button
            type="button"
            className={`map-cam-btn ${viewMode === 'trip' ? 'active' : ''}`}
            onClick={() => resetCamera('trip')}
          >
            Trip area
          </button>
          <button
            type="button"
            className={`map-cam-btn ${viewMode === 'country' ? 'active' : ''}`}
            onClick={() => resetCamera('country')}
          >
            Full map
          </button>
          <button
            type="button"
            className="map-cam-btn icon"
            onClick={() => setZoom((z) => Math.min(2.8, +(z + 0.35).toFixed(2)))}
            aria-label="Zoom in"
          >
            <IconPlus size={12} />
          </button>
          <button
            type="button"
            className="map-cam-btn icon"
            onClick={() => setZoom((z) => Math.max(0.85, +(z - 0.35).toFixed(2)))}
            aria-label="Zoom out"
          >
            −
          </button>
        </div>
      </div>

      {selectedPin && (
        <div className="map-inspect-card">
          <div className="map-inspect-head">
            <div className="min-w-0">
              <div className="map-inspect-k" style={{ color: PART_META[selectedPin.part].color }}>
                {selectedPin.layer === 'route'
                  ? `Leg ${selectedPin.order} · ${selectedPin.subtitle}`
                  : `${selectedPin.layer === 'eat' ? 'Eat & Drink' : 'Place'} · ${selectedPin.subtitle}`}
              </div>
              <div className="map-inspect-title">{selectedPin.title}</div>
            </div>
            <button
              type="button"
              className="ctrl-btn"
              onClick={() => setSelectedPinId(null)}
              aria-label="Dismiss pin card"
            >
              <IconClose size={12} />
            </button>
          </div>
          {selectedPin.note && <div className="map-inspect-note">{selectedPin.note}</div>}

          <div className="map-inspect-actions">
            <a
              className="map-btn map-btn-g"
              href={gmapsSearch(selectedPin.query)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <IconPin size={12} /> Google Maps
            </a>
            <a
              className="map-btn map-btn-w"
              href={wazeSearch(selectedPin.query)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <IconNavArrow size={12} /> Waze
            </a>
            {selectedPin.day && onJumpToDay && (
              <button
                type="button"
                className="map-btn map-btn-accent"
                onClick={() => onJumpToDay(selectedPin.day!)}
              >
                View Day {selectedPin.day} ›
              </button>
            )}
            {selectedPin.listCat && selectedPin.listItemId && (
              <button
                type="button"
                className={`map-btn ${selectedPin.done ? 'map-btn-g' : 'map-btn-accent'}`}
                onClick={() => toggleListItem(selectedPin.listCat!, selectedPin.listItemId!)}
              >
                <IconCheck size={12} /> {selectedPin.done ? 'Visited' : 'Mark visited'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
