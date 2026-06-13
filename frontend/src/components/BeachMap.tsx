import { useEffect, useRef } from 'react';
import * as L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { REGION_COLORS, type MapPin, type Region } from '../types';
import { useLanguage } from '../hooks/useLanguage';

interface BeachMapProps {
  center: [number, number];
  zoom?: number;
  pins?: MapPin[];
  height?: string;
  cluster?: boolean;
  onPinClick?: (pin: MapPin) => void;
}

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const STYLES_ID = 'shate2na-beach-map-styles';

/** Inject the pin/cluster CSS once per document. */
function ensureMapStyles(): void {
  if (document.getElementById(STYLES_ID)) return;
  const style = document.createElement('style');
  style.id = STYLES_ID;
  style.textContent = `
.shate2na-pin-wrap {
  background: transparent;
  border: none;
}
.shate2na-pin {
  display: block;
  width: 24px;
  height: 24px;
  border-radius: 9999px;
  border: 3px solid #ffffff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
  box-sizing: border-box;
}
.shate2na-cluster {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 9999px;
  background: #0077B6;
  color: #ffffff;
  font-weight: 700;
  font-size: 13px;
  font-family: 'Inter', 'Noto Sans Arabic', system-ui, sans-serif;
  border: 3px solid #ffffff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
  box-sizing: border-box;
}

/* ---- Dark mode ---- */
/* The basemap tiles are dimmed by the global html.dark .leaflet-tile rule in
   index.css. Pins/clusters keep their brand fills + white rings (readable on
   dark). Below we make Leaflet's own white chrome — popups and the attribution
   control — dark-aware so they don't flash bright on the dimmed map. */
html.dark .leaflet-popup-content-wrapper,
html.dark .leaflet-popup-tip {
  background: #0f172a; /* slate-900 */
  color: #e2e8f0; /* slate-200 */
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.6);
}
html.dark .leaflet-popup-content {
  color: #e2e8f0;
}
html.dark .leaflet-popup-content a {
  color: #38bdf8; /* readable link blue on dark */
}
html.dark .leaflet-container a.leaflet-popup-close-button {
  color: #94a3b8; /* slate-400 */
}
html.dark .leaflet-container a.leaflet-popup-close-button:hover {
  color: #e2e8f0;
}
html.dark .leaflet-control-attribution {
  background: rgba(15, 23, 42, 0.8); /* slate-900 / 80% */
  color: #94a3b8; /* slate-400 */
}
html.dark .leaflet-control-attribution a {
  color: #38bdf8;
}
`;
  document.head.appendChild(style);
}

function pinIcon(region: Region): L.DivIcon {
  return L.divIcon({
    className: 'shate2na-pin-wrap',
    html: `<span class="shate2na-pin" style="background:${REGION_COLORS[region]}"></span>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function clusterIcon(clusterMarker: L.MarkerCluster): L.DivIcon {
  return L.divIcon({
    className: 'shate2na-pin-wrap',
    html: `<span class="shate2na-cluster">${clusterMarker.getChildCount()}</span>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
}

export function BeachMap({
  center,
  zoom = 13,
  pins = [],
  height = '100%',
  cluster = false,
  onPinClick,
}: BeachMapProps) {
  const { pick } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);

  // Keep the latest callback without retriggering the marker effect —
  // callers typically pass inline closures whose identity changes every render.
  const onPinClickRef = useRef(onPinClick);
  onPinClickRef.current = onPinClick;

  const [centerLat, centerLng] = center;

  // Create the map exactly once; tear it down on unmount.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    ensureMapStyles();

    const map = L.map(container, {
      center: [centerLat, centerLng],
      zoom,
      zoomControl: false, // mobile-first: pinch / double-tap zoom, no clutter
      attributionControl: true,
    });

    L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(map);
    mapRef.current = map;

    // Leaflet measures the container at construction time; if the layout is
    // still settling (fixed/flex parents, fonts), the first paint can be
    // wrong — invalidate right after mount and on any container resize.
    const settle = window.setTimeout(() => map.invalidateSize(), 0);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => map.invalidateSize());
      observer.observe(container);
    }

    return () => {
      window.clearTimeout(settle);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      markerLayerRef.current = null;
    };
    // The map is intentionally created once; view changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Follow center/zoom prop changes without recreating the map.
  useEffect(() => {
    mapRef.current?.setView([centerLat, centerLng], zoom);
  }, [centerLat, centerLng, zoom]);

  // (Re)build the marker layer whenever pins, clustering or language change —
  // the map instance itself is never recreated.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (markerLayerRef.current) {
      map.removeLayer(markerLayerRef.current);
      markerLayerRef.current = null;
    }

    const layer: L.LayerGroup = cluster
      ? L.markerClusterGroup({
          showCoverageOnHover: false,
          maxClusterRadius: 48,
          spiderfyOnMaxZoom: true,
          iconCreateFunction: clusterIcon,
        })
      : L.layerGroup();

    for (const pin of pins) {
      const marker = L.marker([pin.latitude, pin.longitude], {
        icon: pinIcon(pin.region),
        title: pick(pin.name_en, pin.name_ar),
        keyboard: true,
      });
      marker.on('click', () => onPinClickRef.current?.(pin));
      layer.addLayer(marker);
    }

    map.addLayer(layer);
    markerLayerRef.current = layer;
  }, [pins, cluster, pick]);

  return (
    <div
      ref={containerRef}
      // relative + z-0 makes this div a stacking context so Leaflet's
      // internal z-indexes (panes 400, controls 1000) never bleed over
      // the navbar, bottom sheets or floating buttons outside the map.
      className="relative z-0 w-full"
      style={{ height }}
    />
  );
}

export default BeachMap;
