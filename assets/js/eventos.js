// Eventos peligrosos SNGR desde el 29/08/2026 (inundaciones y movimientos en masa), depurados en
// 08_eventos_sngr.py. Se dibujan como punto solo los que tienen la coordenada dentro de la parroquia declarada;
// todos se cuentan en los indicadores por su parroquia declarada.
import { cargar, esc, fmt, estado } from './nucleo.js';
import { map, leyenda } from './mapa.js';
import { enSeleccion, haySeleccion } from './seleccion.js';

export const COL_EV = { I: '#1565C0', M: '#8D5524' };
export const NOM_EV = { I: 'Inundaciones', M: 'Movimientos en masa' };
export const verEv = { activo: false, I: true, M: true, periodo: 'todo' };
export let EV = null;
export const MIN_FAM = 10; // en el mapa, la lista y el Excel: solo eventos con 10 o más familias damnificadas
let grupos = [];
const CLASE = { I: 'ev-i', M: 'ev-m' };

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

// eventos de mayor impacto: 10 o más familias damnificadas
export const eventosGraves = (l) => l.filter((e) => e.fd >= MIN_FAM);

const fila = (k, v) => (v == null || v === '' ? '' : `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`);
const ficha = (e) => `<div class="pop"><h3>${esc(e.tipo)} · ${esc(fFecha(e.f))}</h3>
  <div style="font-size:11px;color:#5a6072;margin-bottom:6px">${esc(NOM_EV[e.am])} · Evento SNGR n.º ${esc(e.id)}</div>
  <table>${fila('Provincia', e.prov)}${fila('Cantón', e.can)}${fila('Parroquia', e.par)}${fila('Sector', e.sector)}
  ${fila('Personas afectadas', fmt(e.af))}${fila('Familias damnificadas', fmt(e.fd))}${fila('Personas damnificadas', fmt(e.dm))}${e.fa ? fila('Personas fallecidas', fmt(e.fa)) : ''}
  ${fila('Personas evacuadas', fmt(e.ev))}${fila('Personas albergadas', fmt(e.al))}
  ${fila('Viviendas afectadas', fmt(e.va))}${fila('Viviendas destruidas', fmt(e.vd))}</table></div>`;

// un grupo por amenaza: inundaciones y movimientos en masa nunca se mezclan en el mismo círculo
export function pintarEventos(lista, mostrar = true) {
  grupos.forEach((g) => map.removeLayer(g)); grupos = [];
  if (!mostrar || !verEv.activo) { leyenda('eventos', null); return; }
  const late = verEv.periodo === 'ult' ? ' late' : ''; // al elegir «Última semana» los eventos palpitan
  ['I', 'M'].filter((k) => verEv[k]).forEach((k) => {
    const g = L.markerClusterGroup({ maxClusterRadius: 46, showCoverageOnHover: false, spiderfyOnMaxZoom: true, clusterPane: 'puntos',
      iconCreateFunction: (c) => { const n = c.getChildCount(), t = n < 10 ? 28 : n < 50 ? 34 : 40;
        return L.divIcon({ className: '', html: `<span class="gr ${CLASE[k]}${late}" title="${n} eventos: ${NOM_EV[k].toLowerCase()}">${n}</span>`, iconSize: [t, t] }); } });
    g.addLayers(eventosGraves(lista).filter((e) => e.am === k && e.lat != null).map((e) => L.marker([e.lat, e.lon], { pane: 'puntos',
      icon: L.divIcon({ className: '', html: `<span class="ev-p ${CLASE[k]}${late}"></span>`, iconSize: [14, 14] }) })
      .bindTooltip(`${esc(e.tipo)} · ${esc(fFecha(e.f))} · ${fmt(e.fd)} familias damnificadas`, { className: 'tt', direction: 'top' })
      .bindPopup(() => ficha(e), { maxWidth: 340 })));
    grupos.push(g.addTo(map));
  });
  const filas = ['I', 'M'].filter((k) => verEv[k]).map((k) => `<div class="row"><span class="ev-p ${CLASE[k]}"></span>${NOM_EV[k]}</div>`).join('');
  leyenda('eventos', filas ? `<h4>Eventos con ${MIN_FAM} o más familias damnificadas${verEv.periodo === 'ult' ? ' · última semana' : ''}</h4>${filas}
    <div class="row" style="font-size:10.5px;color:#5a6072">El número indica cuántos eventos agrupa cada círculo.</div>` : null, 35);
}
export { fFecha };
