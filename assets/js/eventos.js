// Eventos peligrosos SNGR desde el 29/08/2026 (inundaciones y movimientos en masa), depurados en
// 08_eventos_sngr.py. Se dibujan como punto solo los que tienen la coordenada dentro de la parroquia declarada;
// todos se cuentan en los indicadores por su parroquia declarada.
import { cargar, esc, fmt, estado } from './nucleo.js';
import { map, leyenda } from './mapa.js';
import { enSeleccion, haySeleccion } from './seleccion.js';

export const COL_EV = { I: '#1565C0', M: '#8D5524' };
export const NOM_EV = { I: 'Inundaciones', M: 'Movimientos en masa' };
export const verEv = { activo: true, I: true, M: true, periodo: 'todo' };
export let EV = null;
let grupo = null;
const rend = L.canvas({ padding: 0.3 });

export async function cargarEventos() {
  if (!EV) EV = await cargar('eventos');
  return EV;
}
const fFecha = (s) => s.split('-').reverse().join('/');

// eventos que cumplen tipo, período y territorio (la selección por polígono solo puede aplicarse a los que tienen punto)
export function eventosFiltrados() {
  if (!EV) return [];
  return EV.eventos.filter((e) => verEv[e.am] && (verEv.periodo === 'todo' || e.ult)
    && (!estado.prov || (e.cod_cc || '').startsWith(estado.prov)) && (!estado.can || (e.cod_cc || '').startsWith(estado.can))
    && (!estado.par || e.cod_cc === estado.par) && (!haySeleccion() || (e.lat != null && enSeleccion(e.lat, e.lon))));
}

const fila = (k, v) => (v == null || v === '' ? '' : `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`);
const ficha = (e) => `<div class="pop"><h3>${esc(e.tipo)} · ${esc(fFecha(e.f))}</h3>
  <div style="font-size:11px;color:#5a6072;margin-bottom:6px">${esc(NOM_EV[e.am])} · Evento SNGR n.º ${esc(e.id)}</div>
  <table>${fila('Provincia', e.prov)}${fila('Cantón', e.can)}${fila('Parroquia', e.par)}${fila('Sector', e.sector)}
  ${fila('Personas afectadas', fmt(e.af))}${fila('Personas damnificadas', fmt(e.dm))}${e.fa ? fila('Personas fallecidas', fmt(e.fa)) : ''}
  ${fila('Personas evacuadas', fmt(e.ev))}${fila('Personas albergadas', fmt(e.al))}
  ${fila('Viviendas afectadas', fmt(e.va))}${fila('Viviendas destruidas', fmt(e.vd))}</table></div>`;

export function pintarEventos(lista, mostrar = true) {
  if (grupo) { map.removeLayer(grupo); grupo = null; }
  if (!mostrar || !verEv.activo) { leyenda('eventos', null); return; }
  const capas = lista.filter((e) => e.lat != null).map((e) => {
    const m = L.circleMarker([e.lat, e.lon], { pane: 'puntos', renderer: rend, radius: e.ult ? 6 : 4.5,
      color: e.ult ? '#FFC60A' : '#fff', weight: e.ult ? 2.2 : 1, fillColor: COL_EV[e.am], fillOpacity: 0.9 });
    m.bindTooltip(`${esc(e.tipo)} · ${esc(fFecha(e.f))}`, { className: 'tt', direction: 'top' });
    m.bindPopup(() => ficha(e), { maxWidth: 340 });
    return m;
  });
  grupo = L.layerGroup(capas).addTo(map);
  const filas = ['I', 'M'].filter((k) => verEv[k]).map((k) => `<div class="row"><span class="pt" style="background:${COL_EV[k]};border:1.5px solid #fff;box-shadow:0 0 0 1px ${COL_EV[k]}"></span>${NOM_EV[k]}</div>`).join('');
  leyenda('eventos', filas ? `<h4>Eventos SNGR ${verEv.periodo === 'todo' ? 'desde el 29/08/2026' : '(última semana)'}</h4>${filas}
    ${verEv.periodo === 'todo' ? '<div class="row"><span class="pt" style="background:#fff;border:2px solid #FFC60A"></span>Última semana</div>' : ''}` : null, 35);
}
export { fFecha };
