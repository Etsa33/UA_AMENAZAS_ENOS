// Textos y bloques compartidos por los módulos.
import { esc } from '../nucleo.js';

// datos generales sobre el mapa: [[valor, texto, ícono], ...]
const ICO = {
  casa: '<path d="M4 20V9l8-5 8 5v11M4 20h16M9 20v-6h6v6"/>', alerta: '<path d="M12 4l9 16H3zM12 10v4.5M12 17.2v.1"/>',
  gente: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-4 2.5-6.5 6-6.500s6 2.500 6 6.500M16 5.300a3 3 0 0 1 0 5.600M18 14.200c2 .9 3 2.900 3 5.800"/>',
  agua: '<path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>', monte: '<path d="M3 19l6-11 4 6 2-3 6 8z"/>',
  lluvia: '<path d="M7 14a4 4 0 1 1 1-7.900A5 5 0 0 1 17.500 8 3.200 3.200 0 0 1 17 14zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3"/>', carpa: '<path d="M12 5L3 19h18zM12 5v14M12 12l-3 7M12 12l3 7"/>',
};
export const franja = (L) => {
  document.getElementById('franja').innerHTML = L.map(([v, t, ic]) =>
    `<div class="fr"><span class="fr-ic" aria-hidden="true"><svg viewBox="0 0 24 24">${ICO[ic]}</svg></span><span><b>${v}</b><small>${esc(t)}</small></span></div>`).join('');
};

export const FUENTE_DPA = ['Límites territoriales', 'Ministerio de Desarrollo y Gobernanza (MDG), Organización Territorial del Estado, 17.07.2026; geometrías simplificadas para visualización web.'];
export const FUENTE_BASE = ['Mapa base', '© colaboradores de OpenStreetMap; Esri (oscuro e imágenes satelitales).'];
export const NOTA_SRC = 'Sistema de referencia de visualización: WGS 84 (EPSG:4326). Los análisis espaciales se realizaron en WGS 84 / UTM zona 17 S (EPSG:32717) con las geometrías originales.';
export const NOTA_ALERTA = 'Estado de alerta SNGR: alerta roja a nivel nacional; no existe una resolución territorial diferenciada.';

export const kpi = (v, l, cls = '') => `<div class="kpi ${cls}"><span class="kpi-v">${v}</span><span class="kpi-l">${esc(l)}</span></div>`;

export const barra = (lb, v, total, color) =>
  `<div class="bar"><span class="lb" title="${esc(lb)}">${esc(lb)}</span><span class="tr"><span class="fl" style="width:${total ? (100 * v) / total : 0}%;background:${color}"></span></span><span class="vl">${v.toLocaleString('es-EC')}</span></div>`;

export const alertaNacional = () =>
  '<div class="alerta-nac"><span>Estado de alerta SNGR:</span><b>ALERTA ROJA</b><span>a nivel nacional</span></div>';

export const pendiente = (txt) => `<p class="pendiente">${esc(txt)}</p>`;
