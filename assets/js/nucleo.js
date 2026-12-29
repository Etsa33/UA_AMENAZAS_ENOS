// Núcleo: estado compartido, eventos, carga de datos y utilidades de formato.
export const estado = {
  modulo: 'resp',          // resp | prep | prev
  prov: '', can: '', par: '', // códigos DPA (MDG); par = cod_cc de las UA
  serv: '', mod: '',         // servicio y modalidad de las UA
  // son los filtros del módulo a la vista: cada módulo conserva los suyos (interfaz.js)
};

const oyentes = {};
export const on = (ev, fn) => (oyentes[ev] = oyentes[ev] || []).push(fn);
export const emitir = (ev, d) => (oyentes[ev] || []).forEach((fn) => fn(d));

// configuración de capas (config/capas.json): rutas, fuentes y colores
export let CONFIG = null;
export async function cargarConfig() {
  CONFIG = await (await fetch('config/capas.json')).json();
  return CONFIG;
}

// carga con caché: cada archivo se descarga una sola vez
const cache = {};
export function cargar(clave) {
  const c = CONFIG.capas[clave];
  const url = c ? c.url : clave;
  if (!cache[url]) {
    cache[url] = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`No se pudo cargar ${url} (${r.status})`);
      return r.json();
    });
  }
  return cache[url];
}

const nf = new Intl.NumberFormat('es-EC');
export const fmt = (n) => (n == null || Number.isNaN(n) ? '–' : nf.format(n));
export const pct = (a, b) => (b ? `${(100 * a / b).toFixed(1).replace('.', ',')} %` : '–');
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (id) => document.getElementById(id);

export function cargando(si, txt = 'Cargando datos…') {
  $('loadingTxt').textContent = txt;
  $('loading').classList.toggle('hide', !si);
}
