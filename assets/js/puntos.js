// Puntos de Unidades de Atención: expuestas y no expuestas (se activan desde el panel; apagados por defecto).
// Al hacer clic se muestra el nombre y la ficha de la UA.
import { esc, fmt } from './nucleo.js';
import { map, leyenda } from './mapa.js';
import { UA_META } from './ua.js';

const ESTILO = {
  exp: { radius: 5, color: '#c026a3', weight: 1.6, fillColor: '#f9a8d4', fillOpacity: 0.95 },
  noexp: { radius: 4.5, color: '#5d56b3', weight: 1.4, fillColor: '#cfccf1', fillOpacity: 0.95 },
};
// en Respuesta las UA se ven desde el inicio: a escala nacional van más pequeñas para no tapar la inundación
const radio = () => (map.getZoom() < 9 ? 0.4 : map.getZoom() < 11 ? 0.65 : 1);
let escucha = false;
function alZoom() {
  if (!grupo?.fino) return;
  const k0 = radio();
  if (k0 === grupo.k0) return;
  grupo.k0 = k0;
  grupo.eachLayer((m) => { const e = ESTILO[m.tipo]; m.setStyle({ radius: e.radius * k0, weight: e.weight * (k0 < 1 ? 0.6 : 1) }); });
}
export const verPuntos = { exp: false, noexp: false };
let grupo = null;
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
  if (grupo) { map.removeLayer(grupo); grupo = null; }
  if (!escucha) { map.on('zoomend', alZoom); escucha = true; }
  const capas = [], k0 = ver.fino ? radio() : 1;
  lista.forEach((u) => {
    const k = u.expuesta ? 'exp' : 'noexp';
    if (!ver[k] || u.lat == null) return;
    const m = L.circleMarker([u.lat, u.lon], { ...ESTILO[k], radius: ESTILO[k].radius * k0, weight: ESTILO[k].weight * (k0 < 1 ? 0.6 : 1), pane: 'puntos', renderer });
    m.tipo = k;
    m.bindTooltip(esc(u.nombre), { className: 'tt', direction: 'top', offset: [0, -4] });
    m.bindPopup(() => ficha(u), { maxWidth: 340 });
    capas.push(m);
  });
  if (capas.length) { grupo = L.layerGroup(capas).addTo(map); grupo.fino = ver.fino; grupo.k0 = k0; }
  const filas = [ver.exp && '<div class="row"><span class="pt pt-exp"></span>UA expuesta</div>',
    ver.noexp &&'<div class="row"><span class="pt pt-noexp"></span>UA no expuesta</div>'].filter(Boolean).join('');
  leyenda('puntos', filas ? `<h4>Unidades de Atención</h4>${filas}` : null, 40);
}
