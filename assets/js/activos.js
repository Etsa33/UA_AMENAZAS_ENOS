// Alojamientos temporales ACTIVOS (abiertos) según el SITREP más reciente de la SNGR: 04_alojamientos_activos.py
import { cargar, esc, fmt, estado } from './nucleo.js';
import { map, leyenda } from './mapa.js';
import { institucion } from './alojamientos.js';
import { enSeleccion } from './seleccion.js';

export const verAct = { activo: false };
export let ACT = null;
let grupo = null;
const fFecha = (s) => s.split('-').reverse().join('/');
const refer = (a) => !a.ubic.startsWith('Confirmada');

export async function cargarActivos() { if (!ACT) ACT = await cargar('alojamientos_activos'); return ACT; }

export const activosFiltrados = () => (ACT ? ACT.alojamientos.filter((a) => (!estado.prov || a.dpa_prov === estado.prov) && (!estado.can || a.dpa_can === estado.can)
  && (!estado.par || a.cod_cc === estado.par) && enSeleccion(a.lat, a.lon)) : []);

const fila = (k, v) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`;
const ficha = (a) => `<div class="pop"><h3>${esc(a.nom)}</h3>
  <div style="font-size:11px;color:#5a6072;margin-bottom:6px"><b style="color:#00796B">Alojamiento activo</b> · ${esc(a.tipo)}</div>
  <table>${fila('Provincia', a.prov)}${fila('Cantón', a.canton)}${fila('Parroquia', a.parroq)}${fila('Institución (según el nombre)', institucion(a))}${fila('Apertura', fFecha(a.apertura))}
  ${fila('Familias alojadas', fmt(a.fam))}${fila('Personas alojadas', fmt(a.per))}${fila('Ubicación en el mapa', a.ubic)}
  ${fila('Fuente', `SNGR, SITREP ${ACT.sitrep} (${fFecha(ACT.fecha)}, ${ACT.hora})`)}</table></div>`;

export function pintarActivos(mostrar = true) {
  if (grupo) { map.removeLayer(grupo); grupo = null; }
  if (!mostrar || !verAct.activo || !ACT) { leyenda('activos', null); return; }
  const l = activosFiltrados();
  // solo se agrupan los que quedarían encimados (varios comparten la ubicación referencial de su parroquia)
  grupo = L.markerClusterGroup({ maxClusterRadius: 16, showCoverageOnHover: false, spiderfyOnMaxZoom: true, clusterPane: 'activos',
    iconCreateFunction: (c) => L.divIcon({ className: '', html: `<span class="act act-n">${c.getChildCount()}</span>`, iconSize: [24, 24] }) });
  grupo.addLayers(l.map((a) => L.marker([a.lat, a.lon], { pane: 'activos',
    icon: L.divIcon({ className: '', html: `<span class="act${refer(a) ? ' act-ref' : ''}"><svg viewBox="0 0 24 24"><path d="M12 4 3 12h3v8h5v-5h2v5h5v-8h3z"/></svg></span>`, iconSize: [20, 20] }) })
    .bindTooltip(`${esc(a.nom)} · ${fmt(a.fam)} familias`, { className: 'tt', direction: 'top' }).bindPopup(() => ficha(a), { maxWidth: 340 })));
  grupo.addTo(map);
  leyenda('activos', `<h4>Alojamientos activos (SITREP ${esc(ACT.sitrep)})</h4><div class="row"><span class="act mini"></span>Ubicación confirmada</div>
    <div class="row"><span class="act act-ref mini"></span>Ubicación referencial</div>`, 44);
}
