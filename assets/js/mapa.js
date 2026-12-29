// Mapa base, controles (zoom, escala, norte, leyenda) y límites DPA.
import { estado, on, cargar, esc } from './nucleo.js';

export let map;
const BASES = {
  osm: () => L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, crossOrigin: 'anonymous', attribution: '© colaboradores de <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }),
  oscuro: () => L.layerGroup(['Base', 'Reference'].map((c) =>
    L.tileLayer(`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_${c}/MapServer/tile/{z}/{y}/{x}`, {
      maxZoom: 19, maxNativeZoom: 16, crossOrigin: 'anonymous', attribution: 'Mapa base © Esri, HERE, Garmin, © colaboradores de OpenStreetMap' }))),
  sat: () => L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19, crossOrigin: 'anonymous', attribution: 'Imágenes © Esri, Maxar, Earthstar Geographics' }),
};
let base, baseK = 'osm';
export const baseActual = () => baseK;
const estiloDpa = {
  prov: { color: '#454193', weight: 1.6, opacity: 0.9, fill: false },
  can: { color: '#454193', weight: 0.9, opacity: 0.7, fill: false, dashArray: '4 3' },
  par: { color: '#6d68b8', weight: 0.6, opacity: 0.6, fill: false, dashArray: '2 3' },
};
const capaDpa = {};

// encuadra una extensión [oeste, sur, este, norte] en la parte del mapa que no tapan los paneles
export const PAIS = [-81.1, -5.03, -75.18, 1.46]; // Ecuador continental
export function encuadrar([o, s, e, n], animar = true) {
  const c = document.body.classList, angosta = window.innerWidth < 760;
  const ancho = (cl, id) => (!angosta && c.contains(cl) ? document.getElementById(id).offsetWidth : 0);
  const op = { paddingTopLeft: [ancho('panel-abierto', 'panelIzq') + 12, 46], paddingBottomRight: [ancho('info-abierta', 'panelDer') + 12, 12] };
  if (animar) map.flyToBounds([[s, o], [n, e]], { ...op, duration: 0.6 }); else map.fitBounds([[s, o], [n, e]], { ...op, animate: false });
}

// las fichas se abren dentro de la parte visible del mapa, sin quedar bajo los paneles
export function margenFichas() {
  const c = document.body.classList, angosta = window.innerWidth < 760, P = L.Popup.prototype.options;
  const lg = document.querySelector('.legend.centro'), ley = lg && window.innerWidth > 1200 && !lg.classList.contains('min') ? lg.offsetWidth + 10 : 0; // tampoco bajo la leyenda
  P.autoPanPaddingTopLeft = L.point(!angosta && c.contains('panel-abierto') ? document.getElementById('panelIzq').offsetWidth + 60 : 10, angosta ? 64 : 50);
  P.autoPanPaddingBottomRight = L.point(!angosta && c.contains('info-abierta') ? document.getElementById('panelDer').offsetWidth + 14 + ley : 10, 14);
}

export function iniciarMapa() {
  map = L.map('map', { zoomControl: false, preferCanvas: true, minZoom: 5, zoomSnap: 0.25, wheelPxPerZoomLevel: 90 }).setView([-1.6, -78.6], 7);
  map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  map.on('popupopen', (e) => e.popup._source?.closeTooltip?.()); // el nombre flotante no tapa la ficha
  L.control.zoom({ position: 'topleft', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(map);
  L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map);
  const norte = L.control({ position: 'topleft' });
  norte.onAdd = () => {
    const d = L.DomUtil.create('div', 'north');
    d.title = 'Norte';
    d.innerHTML = '<svg viewBox="0 0 22 34"><text x="11" y="10" text-anchor="middle" font-size="10" font-weight="800" fill="#454193" font-family="Montserrat">N</text><path d="M11 12 L17 32 L11 27 L5 32 Z" fill="#454193"/><path d="M11 12 L11 27 L5 32 Z" fill="#8A84D6"/></svg>';
    return d;
  };
  norte.addTo(map);
  // panes: orden de dibujo
  [['coropleta', 370], ['crecida', 600], ['amenaza', 380], ['respuesta', 390], ['advertencia', 395], ['dpa', 420], ['seleccion', 430], ['puntos', 610], ['ua', 612], ['activos', 615]]
    .forEach(([n, z]) => { map.createPane(n); map.getPane(n).style.zIndex = z; });
  map.getPane('dpa').style.pointerEvents = 'none';
  map.getPane('seleccion').style.pointerEvents = 'none';
  cambiarBase('osm');
  iniciarLeyenda();
  return map;
}

export function cambiarBase(k) {
  if (base) map.removeLayer(base);
  baseK = k;
  base = BASES[k]().addTo(map);
  // sobre el satélite y el mapa oscuro los límites van en morado claro
  const osc = k !== 'osm';
  map.getContainer().classList.toggle('base-oscura', k === 'oscuro');
  estiloDpa.prov.color = osc ? '#D9D3FF' : '#454193'; estiloDpa.can.color = osc ? '#D9D3FF' : '#454193'; estiloDpa.par.color = osc ? '#ECE9FF' : '#6d68b8';
  Object.entries(capaDpa).forEach(([n, l]) => l.setStyle(estiloDpa[n]));
}

// ---------------- límites DPA ----------------
let resaltado, turno = 0;

export async function iniciarDpa() {
  const [prov, can] = await Promise.all([cargar('provincias'), cargar('cantones')]);
  capaDpa.prov = L.geoJSON(prov, { pane: 'dpa', style: estiloDpa.prov, interactive: false }).addTo(map);
  capaDpa.can = L.geoJSON(can, { pane: 'dpa', style: estiloDpa.can, interactive: false });
  map.on('zoomend', visibilidadDpa);
  visibilidadDpa();
  on('territorio', resaltarTerritorio);
}

async function visibilidadDpa() {
  const z = map.getZoom();
  toggle(capaDpa.can, z >= 8 || !!estado.prov);
  if (z >= 10 || estado.can) {
    if (!capaDpa.par) capaDpa.par = L.geoJSON(await cargar('parroquias'), { pane: 'dpa', style: estiloDpa.par, interactive: false });
    toggle(capaDpa.par, true);
  } else if (capaDpa.par) toggle(capaDpa.par, false);
}
const toggle = (l, si) => (si ? !map.hasLayer(l) && l.addTo(map) : map.hasLayer(l) && map.removeLayer(l));

// resalta el territorio filtrado y acerca el mapa a su extensión
async function resaltarTerritorio(t) {
  const yo = ++turno;
  if (resaltado) { map.removeLayer(resaltado); resaltado = null; }
  visibilidadDpa();
  if (!estado.quieto) encuadrar(t ? t.bbox : PAIS); // al cambiar de módulo se conserva la vista que tenía

  if (!t) return;
  const fuente = { prov: 'provincias', can: 'cantones', par: 'parroquias' }[t.nivel];
  const campo = { prov: 'DPA_PROVIN', can: 'DPA_CANTON', par: 'DPA_PARROQ' }[t.nivel];
  const gj = await cargar(fuente);
  if (yo !== turno) return;
  const f = gj.features.find((x) => x.properties[campo] === t.codigo);
  if (f) resaltado = L.geoJSON(f, { pane: 'seleccion', interactive: false, style: { color: '#FFC60A', weight: 3.5, fill: false } }).addTo(map);
}

// ---------------- leyenda centrada y minimizable ----------------
// refleja lo que está seleccionado en el panel izquierdo; sin fuentes (van en «Fuentes y notas técnicas»)
const entradas = new Map(); // clave -> { html, orden }
let lgBody;
function iniciarLeyenda() {
  const d = document.createElement('div');
  d.className = 'legend centro';
  d.innerHTML = '<div class="lg-h"><span>Leyenda</span><button title="Minimizar o expandir la leyenda">–</button></div><div class="lg-b"></div>';
  lgBody = d.querySelector('.lg-b');
  d.querySelector('.lg-h').onclick = () => {
    d.classList.toggle('min');
    d.querySelector('button').textContent = d.classList.contains('min') ? '+' : '–'; margenFichas();
  };
  L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d);
  if (window.innerWidth < 760) d.querySelector('.lg-h').click(); // en el celular empieza minimizada
  document.querySelector('.escena').appendChild(d);
  pintarLeyenda();
}
// orden: 10 coropletas · 20 susceptibilidad · 30 otras capas · 40 puntos
export function leyenda(clave, html, orden = 30) {
  if (html) entradas.set(clave, { html, orden }); else entradas.delete(clave);
  pintarLeyenda();
}
function pintarLeyenda() {
  if (!lgBody) return;
  const lim = '<div class="lg-grupo"><h4>Límites</h4><div class="row"><span class="sw" style="border:2px solid #454193;background:#fff"></span>Provincia</div>' +
    '<div class="row"><span class="sw" style="border:1.5px dashed #454193;background:#fff"></span>Cantón</div>' +
    '<div class="row"><span class="sw" style="border:1px dotted #6d68b8;background:#fff"></span>Parroquia</div></div>';
  setTimeout(margenFichas);
  lgBody.innerHTML = [...entradas.values()].sort((a, b) => a.orden - b.orden).map((e) => `<div class="lg-grupo">${e.html}</div>`).join('') + lim;
}
export const filaLeyenda = (color, txt, extra = '') => `<div class="row"><span class="sw" style="background:${color};${extra}"></span>${esc(txt)}</div>`;
