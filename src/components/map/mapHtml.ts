import { leafletCss, leafletJs } from './leafletBundle';
import { palette } from '../../design/tokens';
export interface MapPoint { latitude: number; longitude: number }
export interface MapMarker extends MapPoint { id: string; name: string }
export const scriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');
export function validPoint(value: unknown): value is MapPoint {
  if (!value || typeof value !== 'object') return false;
  const p = value as MapPoint;
  return Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90 && Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180;
}
export function mapHtml(center: MapPoint, zoom: number) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src https://tile.openstreetmap.org data:; connect-src 'none'">
  <style>${leafletCss}
  html,body,#map{margin:0;height:100%;width:100%;background:${palette.foam}}
  .pin{width:24px;height:24px;background:${palette.tidal};border:3px solid white;border-radius:50%;box-shadow:0 1px 5px #0006}
  .leaflet-control-zoom a{width:44px;height:44px;line-height:44px}
  .leaflet-control-attribution{font-size:12px;background:white;color:${palette.ink}}
  #status{position:absolute;z-index:1000;top:8px;left:60px;right:8px;background:white;color:${palette.ink};padding:8px;border-radius:8px;font:14px sans-serif;pointer-events:none}
  </style></head><body><div id="map" aria-label="Mapa OpenStreetMap"></div><div id="status">Cargando cartografía…</div>
  <script>${leafletJs}</script><script>
  const post = data => window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify(data));
  const map = L.map('map',{worldCopyJump:true,tapHold:true}).setView([${center.latitude},${center.longitude}],${zoom});
  const status = document.getElementById('status');
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:19,keepBuffer:0,updateWhenIdle:true,
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);
  let failed=false;
  tiles.on('loading',()=>{failed=false;});
  tiles.on('tileerror',()=>{failed=true;status.hidden=false;status.textContent='No se puede cargar el fondo. Tus puntos siguen disponibles.';});
  tiles.on('load',()=>{if(!failed)status.hidden=true;});
  setTimeout(()=>{if(!status.hidden)status.textContent='Si el fondo no aparece, comprueba la conexión. Puedes escribir las coordenadas.';},15000);
  const group=L.layerGroup().addTo(map);
  const icon=L.divIcon({className:'',html:'<div class="pin"></div>',iconSize:[30,30],iconAnchor:[15,15]});
  const point = latlng => ({latitude:latlng.lat,longitude:((latlng.lng+180)%360+360)%360-180});
  map.on('click',e=>post({type:'tap',...point(e.latlng)}));
  map.on('contextmenu',e=>post({type:'longpress',...point(e.latlng)}));
  window.bajarioUpdate = data => {
    group.clearLayers();
    data.markers.forEach(p=>{
      const marker=L.marker([p.latitude,p.longitude],{icon,draggable:!!data.editable,title:p.name,alt:p.name,bubblingMouseEvents:false}).addTo(group);
      const label=document.createElement('span');label.textContent=p.name;marker.bindTooltip(label);
      marker.on('click',()=>post({type:'select',id:p.id}));
      marker.on('dragend',()=>post({type:'tap',...point(marker.getLatLng())}));
    });
  };
  window.bajarioCenter = p => map.setView([p.latitude,p.longitude],p.zoom || 14);
  new ResizeObserver(()=>map.invalidateSize()).observe(document.getElementById('map'));
  post({type:'ready'});
  </script></body></html>`;
}
