import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { leafletCss, leafletJs } from './leafletBundle';
import { ErrorState } from '../ui';
import type { OsmMapHandle, OsmMapProps } from './types';

// Leaflet is injected into the page once, from the same local bundle used by
// the mobile WebView, so no CDN script, tracker or network script is involved.
let leafletPromise: Promise<unknown> | null = null;
function ensureLeaflet(): Promise<unknown> {
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((resolve, reject) => {
    const w = window as unknown as { L?: unknown };
    if (w.L) {
      resolve(w.L);
      return;
    }
    if (!document.getElementById('bajario-leaflet-css')) {
      const style = document.createElement('style');
      style.id = 'bajario-leaflet-css';
      style.textContent = `${leafletCss}\n${pinCss}`;
      document.head.appendChild(style);
    }
    if (document.getElementById('bajario-leaflet-js')) {
      reject(new Error('Leaflet ya se estaba cargando.'));
      return;
    }
    const script = document.createElement('script');
    script.id = 'bajario-leaflet-js';
    script.textContent = leafletJs;
    script.onload = () => resolve(w.L);
    script.onerror = () => {
      script.remove();
      leafletPromise = null;
      reject(new Error('No se pudo cargar el mapa local.'));
    };
    document.head.appendChild(script);
  });
  return leafletPromise;
}

interface LeafletLatlng { lat: number; lng: number }
interface LeafletMarker {
  setLatLng: (value: [number, number]) => void;
  on: (event: string, handler: (e: unknown) => void) => void;
  getLatLng: () => LeafletLatlng;
}
interface LeafletMap {
  setView: (center: [number, number], zoom?: number) => LeafletMap;
  on: (event: string, handler: (e: unknown) => void) => void;
  invalidateSize: () => void;
  remove: () => void;
}
interface LeafletGroup {
  addTo: (map: LeafletMap) => LeafletGroup;
  clearLayers: () => void;
  addLayer: (layer: unknown) => void;
}
interface LeafletInstance {
  map: (element: HTMLElement, options?: Record<string, unknown>) => LeafletMap;
  tileLayer: (url: string, options?: Record<string, unknown>) => {
    addTo: (map: LeafletMap) => { on: (event: string, handler: (e: unknown) => void) => void };
  };
  layerGroup: () => LeafletGroup;
  marker: (position: [number, number], options?: Record<string, unknown>) => LeafletMarker;
  divIcon: (options: Record<string, unknown>) => unknown;
}

const pinCss = '.bajario-pin{width:24px;height:24px;background:#086F78;border:3px solid #fff;border-radius:50%;box-shadow:0 1px 5px #0006}';
const pinHtml = '<div class="bajario-pin"></div>';

function toLatlng(value: LeafletLatlng) {
  return {
    latitude: value.lat,
    longitude: ((value.lng + 180) % 360 + 360) % 360 - 180,
  };
}

export const OsmMap = forwardRef<OsmMapHandle, OsmMapProps>(function OsmMap(
  {
    initialCenter = { latitude: 28.3, longitude: -16.4 },
    initialZoom = 7,
    markers = [],
    editable = false,
    style,
    onTap,
    onLongPress,
    onSelect,
  },
  ref,
) {
  const container = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const groupRef = useRef<LeafletGroup | null>(null);
  const [status, setStatus] = useState('Cargando cartografía…');
  const [failed, setFailed] = useState(false);

  useImperativeHandle(
    ref,
    () => ({
      center: (point, zoom = 14) => mapRef.current?.setView([point.latitude, point.longitude], zoom),
    }),
    [],
  );

  useEffect(() => {
    let disposed = false;
    const element = container.current;
    if (!element) return;

    ensureLeaflet()
      .then(() => {
        if (disposed || !container.current) return;
        const L = (window as unknown as { L: LeafletInstance }).L;
        const map = L.map(element, { worldCopyJump: true, tapHold: true }).setView(
          [initialCenter.latitude, initialCenter.longitude],
          initialZoom,
        );
        mapRef.current = map;

        const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          keepBuffer: 0,
          updateWhenIdle: true,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);

        let sawError = false;
        tiles.on('loading', () => {
          sawError = false;
          setFailed(false);
          setStatus('Cargando cartografía…');
        });
        tiles.on('tileerror', () => {
          sawError = true;
          setFailed(true);
          setStatus('No se puede cargar el fondo. Tus puntos siguen disponibles.');
        });
        tiles.on('load', () => {
          if (!sawError) setStatus('');
        });

        groupRef.current = L.layerGroup().addTo(map);

        const icon = L.divIcon({ className: '', html: pinHtml, iconSize: [30, 30], iconAnchor: [15, 15] });
        (map as unknown as { _bajarioIcon: unknown })._bajarioIcon = icon;

        map.on('click', (e: unknown) => onTap?.(toLatlng((e as { latlng: LeafletLatlng }).latlng)));
        map.on('contextmenu', (e: unknown) => onLongPress?.(toLatlng((e as { latlng: LeafletLatlng }).latlng)));

        if (typeof ResizeObserver !== 'undefined') {
          const observer = new ResizeObserver(() => map.invalidateSize());
          observer.observe(element);
        }

        setTimeout(() => {
          setStatus((current) =>
            current === 'Cargando cartografía…'
              ? 'Si el fondo no aparece, comprueba la conexión. Puedes escribir las coordenadas.'
              : current,
          );
        }, 15000);
      })
      .catch(() => {
        if (!disposed) {
          setFailed(true);
          setStatus('');
        }
      });

    return () => {
      disposed = true;
      mapRef.current?.remove();
      mapRef.current = null;
      groupRef.current = null;
    };
    // The map is created once for this element; marker updates run separately.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = groupRef.current;
    if (!map || !group) return;
    const L = (window as unknown as { L?: LeafletInstance }).L;
    const icon = (map as unknown as { _bajarioIcon?: unknown })._bajarioIcon;
    if (!L || !icon) return;

    group.clearLayers();
    markers.forEach((p) => {
      const marker = L.marker([p.latitude, p.longitude], {
        icon,
        draggable: Boolean(editable),
        title: p.name,
        alt: p.name,
        bubblingMouseEvents: false,
      });
      group.addLayer(marker);
      marker.on('click', () => onSelect?.(p.id));
      marker.on('dragend', () => onTap?.(toLatlng(marker.getLatLng())));
    });
  }, [markers, editable, onTap, onSelect]);

  return (
    <View style={[{ overflow: 'hidden', borderRadius: 16, position: 'relative' }, style]}>
      <div
        ref={container}
        aria-label="Mapa OpenStreetMap"
        style={{ flex: 1, minHeight: 240, width: '100%', height: '100%', background: '#D4EAE5' }}
      />
      {failed && (
        <View
          accessibilityRole="alert"
          style={{ position: 'absolute', top: 8, left: 8, right: 8, padding: 8, borderRadius: 8, backgroundColor: '#FFFFFF' }}
        >
          <ErrorState
            message={status || 'No se ha podido abrir el mapa.'}
            retry={() => {
              setFailed(false);
              setStatus('Cargando cartografía…');
              mapRef.current?.invalidateSize();
            }}
          />
        </View>
      )}
      {!failed && !!status && (
        <View
          style={{
            position: 'absolute',
            top: 8,
            left: 60,
            right: 8,
            padding: 8,
            borderRadius: 8,
            backgroundColor: '#FFFFFF',
            pointerEvents: 'none',
          }}
        >
          <Text style={{ fontSize: 14, color: '#0C1A22' }}>{status}</Text>
        </View>
      )}
    </View>
  );
});
