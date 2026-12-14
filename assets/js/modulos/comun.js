// Textos y bloques compartidos por los módulos.
import { esc } from '../nucleo.js';

export const FUENTE_DPA = ['Límites territoriales', 'Ministerio de Desarrollo y Gobernanza (MDG), Organización Territorial del Estado, 17.07.2026; geometrías simplificadas para visualización web.'];
export const FUENTE_BASE = ['Mapa base', '© colaboradores de OpenStreetMap; CARTO; Esri (imágenes satelitales).'];
export const NOTA_SRC = 'Sistema de referencia de visualización: WGS 84 (EPSG:4326). Los análisis espaciales se realizaron en WGS 84 / UTM zona 17 S (EPSG:32717) con las geometrías originales.';
export const NOTA_ALERTA = 'Estado de alerta SNGR: alerta roja a nivel nacional; no existe una resolución territorial diferenciada.';

export const kpi = (v, l, cls = '') => `<div class="kpi ${cls}"><span class="kpi-v">${v}</span><span class="kpi-l">${esc(l)}</span></div>`;

export const barra = (lb, v, total, color) =>
  `<div class="bar"><span class="lb" title="${esc(lb)}">${esc(lb)}</span><span class="tr"><span class="fl" style="width:${total ? (100 * v) / total : 0}%;background:${color}"></span></span><span class="vl">${v.toLocaleString('es-EC')}</span></div>`;

export const alertaNacional = () =>
  '<div class="alerta-nac"><span>Estado de alerta SNGR:</span><b>ALERTA ROJA</b><span>a nivel nacional</span></div>';

export const pendiente = (txt) => `<p class="pendiente">${esc(txt)}</p>`;
