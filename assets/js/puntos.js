// Unidades de Atención en el mapa, agrupadas: expuestas (encendidas al inicio en Prevención) y no expuestas y, en Respuesta, cerradas y suspendidas.
// Al hacer clic se muestra el nombre y la ficha de la UA.
import { esc, fmt } from './nucleo.js';
import { map, leyenda } from './mapa.js';
import { UA_META } from './ua.js';

// un aro de colores muestra qué parte del grupo corresponde a cada tipo de UA
const TIPOS = { exp: ['#c026a3', 'expuestas'], noexp: ['#8A84D6', 'no expuestas'], Cerrada: ['#1F2937', 'cerradas'], Suspendida: ['#FFC60A', 'suspendidas'] };
function iconoGrupo(c) {
  const hijos = c.getAllChildMarkers(), n = hijos.length, t = n < 10 ? 30 : n < 100 ? 36 : n < 1000 ? 42 : 50, cu = {};
  hijos.forEach((m) => { cu[m.tipo] = (cu[m.tipo] || 0) + 1; });
  let x = 0;
  const pres = Object.keys(TIPOS).filter((k) => cu[k]), arcos = pres.map((k) => { const y = x; x += (100 * cu[k]) / n; return `${TIPOS[k][0]} ${y}% ${x}%`; });
  return L.divIcon({ className: '', iconSize: [t, t],
    html: `<span class="ua-gr" style="background:conic-gradient(${arcos.join(',')})" title="${fmt(n)} UA: ${pres.map((k) => `${fmt(cu[k])} ${TIPOS[k][1]}`).join(', ')}"><b>${fmt(n)}</b></span>` });
}
const nuevoGrupo = (pane) => L.markerClusterGroup({ maxClusterRadius: (z) => (z < 8 ? 48 : z < 11 ? 46 : z < 14 ? 36 : 14), showCoverageOnHover: false, spiderfyOnMaxZoom: true, clusterPane: pane, iconCreateFunction: iconoGrupo });
// un marcador por UA, que se reutiliza al cambiar los filtros
function marcador(u, tipo, texto, pane = 'ua') {
  u._m ||= {};
  if (u._m[tipo]) return u._m[tipo];
  const m = L.marker([u.lat, u.lon], { pane, icon: L.divIcon({ className: '', html: `<span class="pt pt-${tipo.toLowerCase()}"></span>`, iconSize: [13, 13] }) });
  m.tipo = tipo;
  m.bindTooltip(texto, { className: 'tt', direction: 'top', offset: [0, -4] });
  m.bindPopup(() => ficha(u), { maxWidth: 340 });
  return (u._m[tipo] = m);
}
const leyGrupo = (aro = '', txt = 'Grupo de UA: el aro indica la proporción') => `<div class="row" style="color:#5a6072"><span class="ua-gr mini" style="${aro}"><b>n</b></span>${txt}</div>`;
function pintarGrupo(g, marcas) {
  g.clearLayers();
  if (marcas.length) { g.addLayers(marcas); if (!map.hasLayer(g)) g.addTo(map); } else if (map.hasLayer(g)) map.removeLayer(g);
}
export const verPuntos = { exp: true, noexp: false }; // Prevención: al inicio, solo las expuestas
let grupo = null, grupoEst = null;
// hay un grupo abierto en abanico (UA con la misma ubicación)
export const hayAbanico = () => !!(grupo?._spiderfied || grupoEst?._spiderfied);
export const renderer = L.canvas({ padding: 0.3 });

const fila = (k, v) => (v == null || v === '' ? '' : `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`);
const susc = (v) => (v && v !== '-' ? v : 'Sin información');
const mm = (v, n) => (v == null ? 'Sin información' : `${fmt(Math.round(v))} mm (${n})`);

function ficha(u) {
  return `<div class="pop"><h3>${esc(u.nombre)}</h3>
    <div style="font-size:11px;color:#5a6072;margin-bottom:6px">Código UA: <b>${esc(u.co_siimdh)}</b></div>
    <table>
      ${fila('Provincia', u.dpa_despro)}${fila('Cantón', u.dpa_descan)}${fila('Parroquia', u.dpa_despar)}
      ${fila('Cabecera cantonal / parroquia rural', u.cabe_canto)}
      ${fila('Servicio', u.servicio)}${fila('Modalidad', u.mod)}${fila('Tipo', u.tipo)}
      ${fila('Tipo de administración', u.tipo_admin)}${fila('Cooperante', u.cooperante)}${fila('Área', u.area)}
      ${fila('Usuarios (total)', fmt(u.total))}${fila('Hombres', fmt(u.hombre))}${fila('Mujeres', fmt(u.mujer))}
      ${fila('Susceptibilidad a inundaciones', susc(u.susc_inund))}
      ${fila('Susceptibilidad a movimientos en masa', susc(u.susc_movma))}
      ${fila('Expuesta (categoría media o superior)', u.multiamena)}
      ${fila('Lluvia pronosticada, enero 2027', mm(u.ppt_ene, u.niv_ene))}${fila('Lluvia pronosticada, febrero 2027', mm(u.ppt_feb, u.niv_feb))}
      ${fila('Prioridad de alerta', u.prioridad === '-' ? 'Sin prioridad asignada' : u.prioridad)}
      ${fila(`Advertencia INAMHI n.º ${UA_META.adv}`, u.adv_nivel && u.adv_nivel !== '-' ? `Nivel ${u.adv_nivel.toLowerCase()}` : 'Fuera de la advertencia')}
      ${fila('Zona de crecida (INAMHI)', u.adv_crecida)}
      ${fila('Inundación a menos de 100 m, GFM (27/12/2026; Santa Elena, 23/12)', u.gfm_inund)}
      ${u.estado_ua ? fila('Estado de atención (08/12/2026)', u.atencion_ua ? `${u.estado_ua} · ${u.atencion_ua}` : u.estado_ua) : ''}
      ${fila('Corte del reporte', u.corte || UA_META.corte)}
    </table></div>`;
}

// estado de las casillas por módulo (cada módulo tiene las suyas)
export const nuevoVer = () => ({ exp: false, noexp: false });

// casillas de puntos para el panel izquierdo (sufijo: identificador del módulo)
export const casillasPuntos = (s, marcadas = false) => `
  <label class="chk"><input type="checkbox" id="ptExp${s}"${marcadas ? ' checked' : ''}><span class="pt pt-exp"></span>UA expuestas <b class="n" id="nExp${s}"></b></label>
  <label class="chk"><input type="checkbox" id="ptNoExp${s}"${marcadas ? ' checked' : ''}><span class="pt pt-noexp"></span>UA no expuestas <b class="n" id="nNoExp${s}"></b></label>
  <p class="note">Haga clic en un punto para ver la ficha de la UA.</p>`;
export function conectarPuntos(s, ver, alCambiar) {
  document.getElementById(`ptExp${s}`).onchange = (e) => { ver.exp = e.target.checked; alCambiar(); };
  document.getElementById(`ptNoExp${s}`).onchange = (e) => { ver.noexp = e.target.checked; alCambiar(); };
}
export function contarPuntos(s, lista) {
  const ex = lista.filter((u) => u.expuesta).length;
  document.getElementById(`nExp${s}`).textContent = fmt(ex);
  document.getElementById(`nNoExp${s}`).textContent = fmt(lista.length - ex);
}

// lista: UA filtradas (territorio, servicio, modalidad)
export function pintarPuntos(lista, ver = verPuntos) {
  grupo ||= nuevoGrupo('ua');
  const tipo = (u) => (u.expuesta ? 'exp' : 'noexp');
  pintarGrupo(grupo, lista.filter((u) => ver[tipo(u)] && u.lat != null).map((u) => marcador(u, tipo(u), esc(u.nombre))));
  const filas = [ver.exp && '<div class="row"><span class="pt pt-exp"></span>UA expuesta</div>',
    ver.noexp && '<div class="row"><span class="pt pt-noexp"></span>UA no expuesta</div>'].filter(Boolean).join('');
  leyenda('puntos', filas ? `<h4>Unidades de Atención</h4>${filas}${ver.exp && ver.noexp ? leyGrupo() : leyGrupo(`background:${TIPOS[ver.exp ? 'exp' : 'noexp'][0]}`, 'Grupo de UA')}` : null, 40);
}

// UA cerradas y suspendidas (Respuesta)
export function pintarEstado(lista, mostrar) {
  grupoEst ||= nuevoGrupo('activos');
  pintarGrupo(grupoEst, mostrar ? lista.map((u) => marcador(u, u.estado_ua, `${esc(u.nombre)} · ${esc(u.estado_ua)}${u.atencion_ua ? ` (${esc(u.atencion_ua)})` : ''}`, 'activos')) : []);
  leyenda('estado_ua', mostrar ? `<h4>Estado de atención (08/12/2026)</h4>${['Cerrada', 'Suspendida'].map((k) => `<div class="row"><span class="pt pt-${k.toLowerCase()}"></span>UA ${k.toLowerCase()}</div>`).join('')}${leyGrupo('background:conic-gradient(#1F2937 0 40%,#FFC60A 40% 100%)')}` : null, 42);
}
