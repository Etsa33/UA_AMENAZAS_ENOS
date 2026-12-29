// Alojamientos temporales (SNGR): vinculados al MTDH (rombo morado) y demás (círculo gris).
// Opción «Solo MTDH» / «Todos». Siguen los filtros territoriales y la selección por polígono.
// No se publican nombre ni teléfono del responsable; no se muestran estados operativos.
import { cargar, cargando, esc, fmt, estado } from './nucleo.js';
import { map, leyenda } from './mapa.js';
import { renderer as rend } from './puntos.js';
import { enSeleccion } from './seleccion.js';

// la base de la SNGR no trae la institución: se identifica por el nombre del alojamiento
export const NOTA_INST = 'Identificada por el nombre del alojamiento; la base de la SNGR no trae este dato. Verificar antes de usarla en un trámite.';
const REGLAS = [['MTDH (desarrollo infantil, por confirmar)', /DESARROLLO INFANTIL|\bCDI\b|\bCIBV\b|\bCNH\b/],
  ['Universidad o instituto superior', /UNIVERSI|POLITECNICA|\bUTMACH\b|\bPUCE\b|INSTITUTO (SUPERIOR|TECNOLOGICO)/],
  ['Institución educativa', /EDUCATIV|\bEDUC\b|ESCUEL|COLEGIO|\bU\.? ?E\b|\bE\.? ?E\.? ?B\b|\bE\.? ?G\.? ?B\b|ACADEMI|JARDIN|INSTITUTO|\bCECIB|BACHILLER|MILENIO|PEDAGOGICO/],
  ['Salud o seguridad social', /HOSPITAL|SUBCENTRO|CENTRO DE SALUD|DISPENSARIO|SEGURO (SOCIAL )?CAMPESINO|\bIESS\b/],
  ['Policía, Fuerzas Armadas o Bomberos', /BOMBER|POLICIA|\bUPC\b|MILITAR|BATALLON|EJERCITO|NAVAL|ARMADA/],
  ['GAD (municipal, parroquial o provincial)', /MUNICIP|\bGAD|JUNTA PARROQUIAL|PREFECTURA|GOBIERNO|PATRONATO|TERMINAL|MERCADO|RECINTO FERIAL|PLAN HABITACIONAL/],
  ['Iglesia o entidad religiosa', /IGLESIA|(CASA|SALON|CENTRO) PARROQUIAL|CATEQU|CONVENTO|CAPILLA|TEMPLO|PASTORAL|DIOCESIS|RETIRO|RELIGIO|SEMINARIO|VICARIATO|EVANGEL|CATOLIC/],
  ['Espacio deportivo (institución por confirmar)', /COLISEO|ESTADIO|CANCHA|LIGA|POLIDEPORT|COMPLEJO|DEPORTIV|FEDESE/],
  ['Comunidad o barrio', /COMUN|BARRI|\bSEDE\b|SALON|COOPERATIVA|ASOCIACI|COMITE|\bCASA\b|CENTRO SOCIAL/]];
export function institucion(p) {
  const n = String(p.nom || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  if (p.mtdh === 1) return 'MTDH';
  return (REGLAS.find(([, r]) => r.test(n)) || ['Por confirmar'])[0];
}

const VER = {}; // estado por módulo (sufijo)
const verDe = (s) => (VER[s] ||= { activo: false, modo: 'mtdh' });
let DATOS = null, grupo = null;
const iconoMtdh = L.divIcon({ className: '', html: '<span class="aloj-ic aloj-mtdh"></span>', iconSize: [14, 14], iconAnchor: [7, 7] });

const fila = (k, v) => (v == null || v === '' ? '' : `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`);
const ficha = (p) => `<div class="pop"><h3>${esc(p.nom)}</h3>
  <div style="font-size:11px;color:#5a6072;margin-bottom:6px">${p.mtdh ? '<b style="color:#454193">Vinculado al MTDH</b>' : 'Alojamiento temporal'} · Código: <b>${esc(p.cod)}</b></div>
  <table>${fila('Provincia', p.prov)}${fila('Cantón', p.canton)}${fila('Parroquia', p.parroq)}${fila('Sector', p.sector)}
  ${fila('Institución (según el nombre)', institucion(p))}${fila('Modalidad', p.modal)}${fila('Categoría', p.categ)}${fila('Calificación', p.calif)}${fila('Fecha de calificación', p.f_calif)}
  ${fila('Capacidad (personas)', p.cap_pers != null ? fmt(p.cap_pers) : null)}${fila('Capacidad (familias)', p.cap_fam != null ? fmt(p.cap_fam) : null)}
  ${fila('Criterio de vínculo MTDH', p.crit_mtdh)}${fila('Zona', p.zona)}</table></div>`;

const enTerr = (p, lat, lon) => (!estado.prov || p.dpa_prov === estado.prov) && (!estado.can || p.dpa_can === estado.can)
  && (!estado.par || p.cod_cc === estado.par) && enSeleccion(lat, lon);

export const casillaAlojamientos = (s = '', nombre = 'Alojamientos temporales') => `
  <label class="chk" data-ayuda="aloj"><input type="checkbox" id="alojOn${s}"><span class="aloj-ic aloj-mtdh"></span>${nombre} <b class="n" id="nAloj${s}"></b></label>
  <div class="seg-mini" id="alojModo${s}"><button type="button" data-m="mtdh" class="active">Solo MTDH</button><button type="button" data-m="todos">Todos</button></div>`;

export function conectarAlojamientos(alCambiar, s = '') {
  const ver = verDe(s), on = document.getElementById(`alojOn${s}`);
  on.onchange = async (e) => {
    ver.activo = e.target.checked;
    if (ver.activo && !DATOS) {
      cargando(true, 'Cargando alojamientos temporales…');
      try { DATOS = await cargar('alojamientos'); } finally { cargando(false); }
    }
    alCambiar();
  };
  document.querySelectorAll(`#alojModo${s} button`).forEach((b) => (b.onclick = () => {
    ver.modo = b.dataset.m;
    document.querySelectorAll(`#alojModo${s} button`).forEach((x) => x.classList.toggle('active', x === b));
    if (!ver.activo) { ver.activo = true; on.checked = true; on.onchange({ target: { checked: true } }); return; }
    alCambiar();
  }));
}

// alojamientos del territorio y modo del módulo (para descargas), con lat/lon en las propiedades
export async function alojamientosFiltrados(s = '', todos = false) {
  const ver = verDe(s);
  if (!DATOS) DATOS = await cargar('alojamientos');
  return DATOS.features.filter((f) => {
    const [lon, lat] = f.geometry.coordinates;
    return (todos || ver.modo === 'todos' || f.properties.mtdh === 1) && enTerr(f.properties, lat, lon);
  }).map((f) => ({ ...f.properties, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }));
}
export const modoAlojamientos = (s = '') => (verDe(s).modo === 'todos' ? 'Todos los alojamientos calificados' : 'Solo alojamientos vinculados al MTDH');

// devuelve los alojamientos visibles (para indicadores)
export function pintarAlojamientos(mostrar = true, s = '') {
  const ver = verDe(s);
  if (grupo) { map.removeLayer(grupo); grupo = null; }
  const n = document.getElementById(`nAloj${s}`);
  if (!mostrar || !ver.activo || !DATOS) { leyenda('alojamientos', null); if (n) n.textContent = ''; return []; }
  const vis = DATOS.features.filter((f) => {
    const [lon, lat] = f.geometry.coordinates;
    return (ver.modo === 'todos' || f.properties.mtdh === 1) && enTerr(f.properties, lat, lon);
  });
  const capas = vis.map((f) => {
    const [lon, lat] = f.geometry.coordinates, p = f.properties;
    const m = p.mtdh
      ? L.marker([lat, lon], { icon: iconoMtdh, pane: 'puntos', zIndexOffset: 500 })
      : L.circleMarker([lat, lon], { radius: 4, color: '#fff', weight: 1.2, fillColor: '#8a8fa3', fillOpacity: 0.95, pane: 'puntos', renderer: rend });
    m.bindTooltip(esc(p.nom), { className: 'tt', direction: 'top' });
    m.bindPopup(() => ficha(p), { maxWidth: 300 });
    return m;
  });
  grupo = L.layerGroup(capas).addTo(map);
  const nM = vis.filter((f) => f.properties.mtdh === 1).length;
  if (n) n.textContent = fmt(vis.length);
  leyenda('alojamientos', '<h4>Alojamientos temporales</h4><div class="row"><span class="aloj-ic aloj-mtdh"></span>Vinculado al MTDH</div>' +
    (ver.modo === 'todos' ? '<div class="row"><span class="pt" style="background:#8a8fa3;border:1.5px solid #fff;outline:1px solid #8a8fa3"></span>Otros alojamientos</div>' : ''), 45);
  return { total: vis.length, mtdh: nM, capPers: vis.reduce((s, f) => s + (+f.properties.cap_pers || 0), 0) };
}
