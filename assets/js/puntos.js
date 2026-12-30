// Unidades de Atención en el mapa, agrupadas: expuestas (encendidas al inicio en Prevención) y no expuestas.
// Al hacer clic se muestra el nombre y la ficha de la UA.
import { esc, fmt } from './nucleo.js';
import { map, leyenda } from './mapa.js';
import { UA_META, fechaGfm, gfm200, gfm400 } from './ua.js';

// un aro de colores muestra qué parte del grupo corresponde a cada tipo de UA
const TIPOS = { exp: ['#c026a3', 'expuestas'], noexp: ['#8A84D6', 'no expuestas'] };
function iconoGrupo(c) {
  const hijos = c.getAllChildMarkers(), n = hijos.length, t = n < 10 ? 30 : n < 100 ? 36 : n < 1000 ? 42 : 50, cu = {};
  hijos.forEach((m) => { cu[m.tipo] = (cu[m.tipo] || 0) + 1; });
  let x = 0;
  const pres = Object.keys(TIPOS).filter((k) => cu[k]), arcos = pres.map((k) => { const y = x; x += (100 * cu[k]) / n; return `${TIPOS[k][0]} ${y}% ${x}%`; });
  return L.divIcon({ className: '', iconSize: [t, t],
    html: `<span class="ua-gr" data-arcos="${pres.map((k) => `${TIPOS[k][0]}|${(100 * cu[k]) / n}`).join(';')}" style="background:conic-gradient(${arcos.join(',')})" title="${fmt(n)} UA: ${pres.map((k) => `${fmt(cu[k])} ${TIPOS[k][1]}`).join(', ')}"><b>${fmt(n)}</b></span>` });
}
const nuevoGrupo = (pane) => L.markerClusterGroup({ maxClusterRadius: (z) => (z < 8 ? 48 : z < 11 ? 46 : z < 14 ? 36 : 14), showCoverageOnHover: false, spiderfyOnMaxZoom: true, clusterPane: pane, iconCreateFunction: iconoGrupo });
// un marcador por UA, que se reutiliza al cambiar los filtros
function marcador(u, tipo, texto, pane = 'ua') {
  u._m ||= {};
  if (u._m[tipo]) return u._m[tipo];
  const m = L.marker([u.lat, u.lon], { pane, icon: L.divIcon({ className: '', html: `<span class="pt pt-${tipo.toLowerCase()}"></span>`, iconSize: [13, 13] }) });
  m.tipo = tipo;
  m.bindTooltip(texto, { className: 'tt', direction: 'top', offset: [0, -4] });
  m.bindPopup(() => ficha(u), { maxWidth: 300 });
  return (u._m[tipo] = m);
}
const leyGrupo = (aro = '', txt = 'Grupo de UA: el aro indica la proporción') => `<div class="row" style="color:#5a6072"><span class="ua-gr mini" data-col="${aro ? aro.split(':')[1] : ''}" style="${aro}"><b>n</b></span>${txt}</div>`;
function pintarGrupo(g, marcas) {
  g.clearLayers();
  if (marcas.length) { g.addLayers(marcas); if (!map.hasLayer(g)) g.addTo(map); } else if (map.hasLayer(g)) map.removeLayer(g);
}
export const verPuntos = { exp: true, noexp: false }; // Prevención: al inicio, solo las expuestas
let grupo = null;
// hay un grupo abierto en abanico (UA con la misma ubicación)
export const hayAbanico = () => !!grupo?._spiderfied;
export const renderer = L.canvas({ padding: 0.3 });

const fila = (k, v) => (v == null || v === '' ? '' : `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`);
const susc = (v) => (v && v !== '-' ? v : 'Sin información');

// ficha de la UA: lo esencial arriba y el detalle en tres bloques cortos
const satelite = (u, cerca) => (cerca(u) ? 'Detectada' : gfm400(u) ? 'A más de 200 m' : u.gfm_inund === 'No' ? 'No detectada' : 'Sin dato');
const nivelAlto = (v) => ['Media', 'Alta', 'Muy Alta'].includes(v);
function ficha(u) {
  const s = (t) => `<tr class="pop-t"><td colspan="2">${t}</td></tr>`;
  const riesgo = (k, v, f) => `<tr><td>${k}</td><td${nivelAlto(v) ? ' class="pop-a"' : ''}>${esc(susc(v))}${f && f !== '-' ? ` <small>(${esc(f.toLowerCase())})</small>` : ''}</td></tr>`;
  const anios = (n) => (n ? `${n} ${n === 1 ? 'año' : 'años'}` : 'Sin registro');
  const sat = (k, f) => `<tr><td>${k}</td><td${f(u) ? ' class="pop-a"' : ''}>${satelite(u, f)}</td></tr>`;
  const cab = u.cabe_canto && u.cabe_canto !== u.dpa_despar ? u.cabe_canto : '';
  const lluvia = (v) => (v == null ? 'Sin información' : `${fmt(Math.round(v))} mm`);
  return `<div class="pop pop-ua"><h3>${esc(u.nombre)}</h3>
    <p class="pop-s">Código ${esc(u.co_siimdh)} · ${fmt(u.total)} usuarios</p>
    <p class="pop-ch"><span class="${u.expuesta ? 'si' : ''}">${u.expuesta ? 'Expuesta' : 'No expuesta'}</span>${u.prior_ref && u.prior_ref !== '-' ? `<span>Prioridad: ${esc(u.prior_ref.toLowerCase())}</span>` : ''}</p>
    <table>
      ${s('Ubicación')}
      ${fila('Provincia', u.dpa_despro)}${fila('Cantón', u.dpa_descan)}${fila('Parroquia', u.dpa_despar)}${fila('Cabecera cantonal', cab)}${fila('Área', u.area)}
      ${s('Servicio')}
      ${fila('Servicio', u.servicio)}${fila('Modalidad', u.mod)}${fila('Tipo', u.tipo)}${fila('Administración', u.tipo_admin)}${fila('Cooperante', u.cooperante)}
      ${fila('Usuarios', `${fmt(u.hombre)} hombres, ${fmt(u.mujer)} mujeres`)}
      ${s('Riesgo')}
      ${riesgo('Amenaza inundaciones', u.ame_inu, u.fte_inu)}${fila('Años con inundaciones', anios(u.rec_inu))}
      ${riesgo('Amenaza mov. en masa', u.ame_mm, u.fte_mm)}${fila('Años con mov. en masa', anios(u.rec_mm))}
      ${fila('Damnificados o fallecidos en el entorno', u.antec === 'Sí' ? 'Sí, en al menos un año' : 'Sin registro')}
      ${fila('Lluvia ene. 2027', lluvia(u.ppt_ene))}${fila('Lluvia feb. 2027', lluvia(u.ppt_feb))}
      ${fila(`Alerta INAMHI n.º ${UA_META.adv}`, u.adv_nivel && u.adv_nivel !== '-' ? `Nivel ${u.adv_nivel.toLowerCase()}` : 'Fuera de la alerta')}
      ${fila('Zona de crecida', u.adv_crecida)}
      ${sat('Inundación por satélite (hasta 200 m)', gfm200)}${sat('Inundación por satélite, acceso a la UA (hasta 400 m)', gfm400)}
    </table>
    <p class="pop-n">UA: ${esc(u.corte || UA_META.corte)}. Eventos de la SNGR a 200 m o menos, de 2017 a 2026: describen el entorno; no significa que la UA o sus usuarios hayan sido los afectados. Satélite: imagen del ${esc(fechaGfm())}. Una inundación a 400 m o menos podría dificultar la llegada a la UA. «Sin dato» significa que el satélite no pudo observar ese punto; no descarta inundación.</p></div>`;
}

// estado de las casillas por módulo (cada módulo tiene las suyas)
export const nuevoVer = () => ({ exp: false, noexp: false });

// casillas de puntos para el panel izquierdo (sufijo: identificador del módulo)
export const casillasPuntos = (s, marcadas = false) => `
  <label class="chk" data-ayuda="exp"><input type="checkbox" id="ptExp${s}"${marcadas ? ' checked' : ''}><span class="pt pt-exp"></span>UA expuestas <b class="n" id="nExp${s}"></b></label>
  <label class="chk" data-ayuda="noexp"><input type="checkbox" id="ptNoExp${s}"${marcadas ? ' checked' : ''}><span class="pt pt-noexp"></span>UA no expuestas <b class="n" id="nNoExp${s}"></b></label>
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

