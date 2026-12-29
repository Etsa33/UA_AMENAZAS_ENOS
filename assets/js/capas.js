// Capas temáticas (polígonos) declaradas en config/capas.json: estilo, leyenda, ventana emergente
// e interruptores en el panel (capa completa y cada categoría). Se descargan solo al activarlas.
import { CONFIG, cargar, cargando, emitir, esc } from './nucleo.js';
import { map, leyenda, filaLeyenda } from './mapa.js';
import { renderer } from './puntos.js';
import { ayuda } from './ayuda.js';
import { UA_META, fechaGfm } from './ua.js';

export const fechaHora = (s) => {
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : s;
};
// estado de la advertencia según la hora de Ecuador (UTC-5)
export const vigencia = (p) => {
  const t = (s) => new Date(`${s}-05:00`).getTime(), h = Date.now();
  return h < t(p.start) ? 'Aún no inicia' : h > t(p.end) ? 'VENCIDA' : 'Vigente';
};
const col = (clave) => CONFIG.capas[clave].colores;
const opa = (clave) => CONFIG.capas[clave].opacidad;

// ---- definiciones: `campo` y `cats` permiten encender/apagar cada categoría ----
// las fuentes no se muestran en la leyenda: van en «Fuentes y notas técnicas»
const ORDEN_SUSC = ['Muy Alta', 'Alta', 'Media', 'Baja', 'Sin'];
const NOM_SUSC = { 'Muy Alta': 'Muy alta', Sin: 'Sin susceptibilidad' };
const defSusc = (clave, nombre) => ({
  nombre: `Susceptibilidad a ${nombre.toLowerCase()}`,
  pane: 'amenaza',
  campo: 'susc',
  cats: () => ORDEN_SUSC.filter((k) => col(clave)[k]).map((k) => [k, NOM_SUSC[k] || k, col(clave)[k], k === 'Baja' || k === 'Sin']), // 4.º: desmarcada al inicio
  muestraCat: (c) => `background:${c[2]};opacity:${opa(clave)}`,
  estilo: (f) => ({ stroke: false, fillColor: col(clave)[f.properties.susc], fillOpacity: opa(clave) }),
  tooltip: (p) => `Susceptibilidad <b>${esc(p.susc.toLowerCase())}</b> a ${esc(nombre.toLowerCase())}`,
  leyenda: (gj, cats) => `<h4>Susceptibilidad a ${esc(nombre.toLowerCase())}</h4>` +
    cats.map((c) => filaLeyenda(c[2], c[1], `opacity:${opa(clave)}`)).join(''),
});

// muestra con tramado inclinado (zona de crecida)
const rayado = (c) => `background:repeating-linear-gradient(135deg,${c} 0 2px,#fff 2px 5px);border:2px solid ${c}`;
let rendC = null;
const rendCrecida = () => (rendC ||= L.svg({ pane: 'crecida' }));

// colores del mapa «El Niño 1972, 1982 y 1997» (MTDH); 1997 en rosado para no confundirse con los límites morados
const ENOS = {
  '1972': { relleno: '#7CB342', borde: '#558B2F' },
  '1982': { relleno: '#00ACC1', borde: '#00838F' },
  '1997': { relleno: '#EC6FA9', borde: '#B5367A' },
};
const ENOS_COL = Object.fromEntries(Object.entries(ENOS).map(([a, c]) => [a, c.relleno]));
export const muestraEnos = () => `background:linear-gradient(90deg,${ENOS['1972'].relleno} 0 33%,${ENOS['1982'].relleno} 33% 66%,${ENOS['1997'].relleno} 66%);opacity:.75`;

export const DEF = {
  susc_inundaciones: defSusc('susc_inundaciones', 'Inundaciones'),
  susc_movimientos_masa: defSusc('susc_movimientos_masa', 'Movimientos en masa'),
  advertencia: {
    nombre: 'Advertencia meteorológica INAMHI',
    pane: 'advertencia',
    campo: 'level',
    cats: () => [['Crecida', 'Zona de crecida (posible inundación)', col('advertencia').Crecida.contorno],
      ...(col('advertencia')['Crítico'] ? [['Crítico', 'Nivel crítico', col('advertencia')['Crítico']]] : []),
      ['Muy Alto', 'Nivel muy alto', col('advertencia')['Muy Alto']], ['Alto', 'Nivel alto', col('advertencia').Alto],
      ['Medio', 'Nivel medio', col('advertencia').Medio]],
    muestraCat: (c) => (c[0] === 'Crecida' ? rayado(c[2]) : `background:${c[2]};opacity:${opa('advertencia')}`),
    estilo: (f) => {
      const c = col('advertencia'), lv = f.properties.level;
      return lv === 'Crecida'
        ? { color: c.Crecida.contorno, weight: 2.4, opacity: 1, fill: true, fillOpacity: 1, className: 'crecida-rayado' }
        : { color: c[lv], weight: 0.6, opacity: 0.9, fillColor: c[lv], fillOpacity: opa('advertencia') };
    },
    // la zona de crecida va en su propio panel (encima de las demás capas) y en SVG, para el tramado inclinado
    alCrear: (f, l) => {
      if (f.properties.level !== 'Crecida') return;
      l.options.pane = 'crecida';
      l.options.renderer = rendCrecida();
    },
    // al pasar el cursor; el clic queda para elegir el territorio
    tooltip: (p) => `Advertencia n.º ${esc(p.no)}: <b>${p.level === 'Crecida' ? 'zona de crecida' : `nivel ${esc(p.level.toLowerCase())}`}</b><br>${esc(p.type)}<br>Del ${esc(fechaHora(p.start))} al ${esc(fechaHora(p.end))}`,
    leyenda: (gj, cats) => {
      const p = gj.features[0].properties;
      return `<h4>Advertencia INAMHI n.º ${esc(p.no)}</h4>` +
        cats.map((c) => (c[0] === 'Crecida' ? filaLeyenda('#fff', c[1], rayado(c[2])) : filaLeyenda(c[2], c[1], `opacity:${opa('advertencia')}`))).join('') +
        `<div class="row" style="font-size:10.5px;color:#5a6072">${esc(vigencia(p))}: ${esc(fechaHora(p.start))} – ${esc(fechaHora(p.end))}${p.origen ? '<br>Digitalizada del PDF; provisional' : ''}</div>`;
    },
  },
  enos_caf: {
    nombre: 'Afectación por El Niño (CAF)',
    pane: 'respuesta',
    campo: 'anio',
    cats: () => Object.entries(ENOS_COL).map(([a, c]) => [a, `${a}-${String(+a + 1).slice(2)}`, c]),
    muestraCat: (c) => `background:${c[2]};opacity:.75;border:1.5px solid ${ENOS[c[0]].borde}`,
    estilo: (f) => {
      const c = ENOS[f.properties.anio] || { relleno: '#999', borde: '#666' };
      return { color: c.borde, weight: 1.6, opacity: 0.95, fillColor: c.relleno, fillOpacity: 0.45 };
    },
    tooltip: (p) => `Área afectada por El Niño <b>${esc(p.anio)}-${esc(String(+p.anio + 1).slice(2))}</b>`,
    leyenda: (gj, cats) => '<h4>Áreas afectadas por El Niño (CAF)</h4>' +
      cats.map((c) => filaLeyenda(c[2], c[1], `opacity:.75;border:1.5px solid ${ENOS[c[0]].borde}`)).join(''),
  },
  gfm: defGfm(),
};
// inundación detectada por el GFM: una categoría por provincia, todas en rojo
const GFM_ROJO = '#E0101A';
const GFM_PROV = ['Guayas', 'Los Ríos', 'Manabí', 'Santa Elena', 'Esmeraldas', 'El Oro', 'Santo Domingo', 'Galápagos'];
const num = (v, d = 0) => Number(v).toLocaleString('es-EC', { maximumFractionDigits: d });
function defGfm() {
  return {
    get nombre() { return `Inundación detectada por satélite (${UA_META.gfm.fecha})`; },
    pane: 'respuesta',
    campo: 'prov',
    cats: () => GFM_PROV.map((p) => [p, p, GFM_ROJO]),
    muestraCat: (c) => `background:${c[2]};opacity:.85`,
    // mismo lienzo que las UA (debajo de ellas): así responden al cursor tanto las manchas como las UA
    alCrear: (f, l) => { l.options.pane = 'puntos'; l.options.renderer = renderer; },
    alFondo: true,
    // el borde fino mantiene visibles las manchas pequeñas al alejar el mapa
    estilo: () => ({ color: GFM_ROJO, weight: 1.8, opacity: 0.9, fillColor: GFM_ROJO, fillOpacity: 0.75 }),
    tooltip: (p) => `<b>${esc(p.prov)}</b>: inundación detectada el ${esc(p.fecha.split('-').reverse().join('/'))}<br>${num(p.ha)} ha en la provincia · ${num(p.pct)} % de la superficie evaluada`,
    leyenda: () => `<h4>Inundación detectada (GFM)</h4>${filaLeyenda(GFM_ROJO, fechaGfm(), 'opacity:.85')}` +
      '<div class="row" style="font-size:10.5px;color:#5a6072">Sin rojo no significa sin inundación: hay zonas que el satélite no pudo evaluar.</div>',
  };
}

// ---- estado de capas ----
const capas = {};       // clave -> L.GeoJSON
const datos = {};       // clave -> GeoJSON descargado
const activas = new Set();
const visibles = {};    // clave -> Set de categorías visibles

export const categoriasVisibles = (clave) => [...(visibles[clave] || [])];
export const capaActiva = (clave) => activas.has(clave);

const catsVisibles = (clave) => (DEF[clave].cats ? DEF[clave].cats().filter((c) => visibles[clave].has(c[0])) : []);
const pasa = (clave) => (f) => !DEF[clave].campo || visibles[clave].has(String(f.properties[DEF[clave].campo]));

function refrescar(clave) {
  const d = DEF[clave], l = capas[clave];
  if (!l) return;
  if (l._imgs) { // capa ráster: una imagen por categoría
    Object.entries(l._imgs).forEach(([k, img]) => (visibles[clave].has(k) ? l.addLayer(img) : l.removeLayer(img)));
  } else {
    l.clearLayers(); l.addData(datos[clave]);
    Object.entries(l._extra || {}).forEach(([k, img]) => visibles[clave].has(k) && l.addLayer(img)); // categorías bajas, como imagen
  }
  if (d.alFondo) l.bringToBack();
  const cats = catsVisibles(clave);
  leyenda(clave, activas.has(clave) && (!d.cats || cats.length) ? d.leyenda(datos[clave], cats) : null, d.pane === 'amenaza' ? 20 : 30);
  emitir('capas', clave);
}

export async function activar(clave, si) {
  const d = DEF[clave];
  if (!si) {
    activas.delete(clave);
    if (capas[clave]) map.removeLayer(capas[clave]);
    leyenda(clave, null);
    emitir('capas', clave);
    return;
  }
  activas.add(clave);
  if (!capas[clave]) {
    cargando(true, `Cargando ${d.nombre.toLowerCase()}…`);
    try {
      if (CONFIG.capas[clave].tipo === 'imagen') { // ráster: PNG por categoría (EPSG:3857), más liviano que el vector
        const img = await cargar(clave);
        capas[clave] = L.layerGroup();
        capas[clave]._imgs = Object.fromEntries(Object.entries(img.archivos).map(([k, url]) =>
          [k, L.imageOverlay(url, img.limites, { pane: d.pane, opacity: CONFIG.capas[clave].opacidad, className: 'img-pixel' })]));
        return activar2(clave);
      }
      datos[clave] = await cargar(clave);
      capas[clave] = L.geoJSON(null, {
        pane: d.pane, style: d.estilo, filter: pasa(clave),
        onEachFeature: (f, l) => {
          d.alCrear?.(f, l);
          if (d.tooltip) l.bindTooltip(d.tooltip(f.properties), { sticky: true, className: 'tt' });
        },
      });
      if (CONFIG.capas[clave].imagenes) {
        const im = await cargar(CONFIG.capas[clave].imagenes);
        capas[clave]._extra = Object.fromEntries(Object.entries(im.archivos).map(([k, url]) =>
          [k, L.imageOverlay(url, im.limites, { pane: d.pane, opacity: CONFIG.capas[clave].opacidad, className: 'img-pixel' })]));
      }
    } finally { cargando(false); }
  }
  activar2(clave);
}
function activar2(clave) {
  if (!activas.has(clave)) return; // se desactivó mientras cargaba
  capas[clave].addTo(map);
  refrescar(clave);
}

// ---- interruptores: casilla de la capa + una casilla por categoría ----
export function interruptor(clave, muestra, marcado = false, concepto = '') {
  const d = DEF[clave];
  if (d.cats && !visibles[clave]) visibles[clave] = new Set(d.cats().filter((c) => c[3] !== true).map((c) => c[0]));
  const subs = d.cats
    ? `<div class="subcats${d.cats().every((c) => c[1].length < 14) ? ' dos' : ''}${new Set(d.cats().map((c) => c[2])).size === 1 ? ' un-color' : ''}">${d.cats().map((c) => `<label class="chk sub-chk"><input type="checkbox" data-cat="${esc(c[0])}" data-de="${clave}" ${c[3] === true ? '' : 'checked'}>` +
        `<span class="sw" style="${d.muestraCat(c)}"></span>${esc(c[1])}</label>`).join('')}</div>`
    : '';
  return `<div class="capa-grupo"${concepto ? ` data-ayuda="${concepto}"` : ''}><label class="chk"><input type="checkbox" data-capa="${clave}" ${marcado ? 'checked' : ''}>` +
    `<span class="sw" style="${muestra}"></span><span>${esc(d.nombre)}</span>${concepto ? ayuda(concepto) : ''}</label>${subs}</div>`;
}

export function conectarInterruptores(cont) {
  cont.querySelectorAll('input[data-capa]').forEach((i) => {
    i.onchange = () => {
      i.closest('.capa-grupo').classList.toggle('apagada', !i.checked);
      activar(i.dataset.capa, i.checked).catch((e) => { i.checked = false; alert(e.message); });
    };
    i.closest('.capa-grupo').classList.toggle('apagada', !i.checked);
  });
  cont.querySelectorAll('input[data-cat]').forEach((i) => {
    i.onchange = () => {
      const clave = i.dataset.de;
      if (i.checked) visibles[clave].add(i.dataset.cat); else visibles[clave].delete(i.dataset.cat);
      const capa = cont.querySelector(`input[data-capa="${clave}"]`);
      if (i.checked && !capa.checked) { capa.checked = true; capa.onchange(); return; } // encender la capa al elegir una categoría
      refrescar(clave);
    };
  });
}
export function apagarInterruptores(cont) {
  cont.querySelectorAll('input[data-capa]').forEach((i) => activar(i.dataset.capa, false));
}
export function encenderMarcadas(cont) {
  cont.querySelectorAll('input[data-capa]:checked').forEach((i) => activar(i.dataset.capa, true));
}
