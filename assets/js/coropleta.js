// Coropletas de amenaza referencial (no de susceptibilidad): número de UA expuestas por provincia, cantón o parroquia (apagadas al inicio; el número se ve al pasar el cursor).
// Nivel según el filtro: nacional → provincias; provincia → sus cantones; cantón o parroquia → parroquias del cantón.
// El clic para filtrar está en territorio.js.
import { CONFIG, estado, cargar, esc, fmt } from './nucleo.js';
import { map, leyenda } from './mapa.js';
import { dpa } from './interfaz.js';

export const INDICADORES = {
  inund: { nombre: 'Amenaza referencial: inundaciones', txt: 'UA con amenaza referencial de inundaciones', expuesta: (u) => ['Alta', 'Media'].includes(u.ame_inu) },
  movma: { nombre: 'Amenaza referencial: movimientos en masa', txt: 'UA con amenaza referencial de movimientos en masa', expuesta: (u) => ['Muy Alta', 'Alta', 'Media'].includes(u.ame_mm) },
  multi: { nombre: 'Multiamenaza referencial (inundaciones o mov. en masa)', txt: 'UA con multiamenaza referencial', expuesta: (u) => u.multi_ref === 'Sí' },
  prio: { nombre: 'Prioridad muy alta y alta (con lluvia)', txt: 'UA con prioridad muy alta o alta', expuesta: (u) => u.prior_ref === 'Muy alta' || u.prior_ref === 'Alta' },
};
const NIVEL = {
  prov: { fuente: 'provincias', campoGeo: 'DPA_PROVIN', campoUA: 'dpa_prov', lista: 'prov', etiqueta: 'provincia' },
  can: { fuente: 'cantones', campoGeo: 'DPA_CANTON', campoUA: 'dpa_can', lista: 'can', etiqueta: 'cantón' },
  par: { fuente: 'parroquias', campoGeo: 'DPA_PARROQ', campoUA: 'cod_cc', lista: 'par', etiqueta: 'parroquia' },
};

let capa = null, version = 0, conZoom = false;
// al acercarse la coropleta se aclara para que se vean las calles
const opZoom = () => { const z = map.getZoom(), op = CONFIG.capas.coropletas.opacidad; return z >= 13 ? Math.min(op, 0.35) : z >= 11 ? Math.min(op, 0.6) : op; };
export const opciones = { activa: false, ind: 'inund' };

// nivel de agregación según los filtros territoriales
export function nivelActual() {
  if (estado.can) return { k: 'par', padre: (r) => r[2] === estado.can, sel: estado.par };
  if (estado.prov) return { k: 'can', padre: (r) => r[2] === estado.prov, sel: '' };
  return { k: 'prov', padre: (r) => /^\d{2}$/.test(r[0]) && r[0] !== '90', sel: '' };
}

// cortes por cuantiles de los valores > 0 (hasta 3 clases; los territorios sin UA van en blanco)
function cortes(vals) {
  const v = vals.filter((x) => x > 0).sort((a, b) => a - b);
  if (!v.length) return [];
  const q = [1 / 3, 2 / 3, 1].map((p) => v[Math.min(v.length - 1, Math.ceil(p * v.length) - 1)]);
  return [...new Set(q)];
}

// lista: UA ya filtradas por servicio/modalidad (sin filtro territorial)
export async function pintarCoropleta(lista) {
  const yo = ++version;
  if (capa) { map.removeLayer(capa); capa = null; }
  if (!opciones.activa) { leyenda('coropleta', null); return; }
  const ind = INDICADORES[opciones.ind], niv = nivelActual(), N = NIVEL[niv.k];
  const gj = await cargar(N.fuente);
  if (yo !== version) return; // otra actualización empezó mientras se cargaba
  const unidades = dpa()[N.lista].filter(niv.padre);
  const cods = new Set(unidades.map((r) => r[0]));
  const cuenta = {};
  lista.forEach((u) => { const c = u[N.campoUA]; if (cods.has(c) && ind.expuesta(u)) cuenta[c] = (cuenta[c] || 0) + 1; });
  const br = cortes(unidades.map((r) => cuenta[r[0]] || 0));
  const rampa = CONFIG.capas.coropletas.rampas[opciones.ind].slice(4 - br.length);
  const color = (x) => (x ? rampa[br.findIndex((b) => x <= b)] : '#ffffff');
  const op = CONFIG.capas.coropletas.opacidad;

  if (!conZoom) { conZoom = true; map.on('zoomend', () => capa && capa.setStyle({ fillOpacity: opZoom() })); }
  capa = L.geoJSON({ type: 'FeatureCollection', features: gj.features.filter((f) => cods.has(f.properties[N.campoGeo])) }, {
    pane: 'coropleta',
    style: (f) => {
      const c = f.properties[N.campoGeo], sel = c === niv.sel;
      return { color: sel ? '#FFC60A' : '#454193', weight: sel ? 3 : 0.8, opacity: 0.9, fillColor: color(cuenta[c] || 0), fillOpacity: opZoom() };
    },
    onEachFeature: (f, l) => {
      const c = f.properties[N.campoGeo], r = unidades.find((x) => x[0] === c);
      l.bindTooltip(`<b>${esc(r ? r[1] : c)}</b><br>${esc(ind.txt)}: <b>${fmt(cuenta[c] || 0)}</b>`, { sticky: true, className: 'tt' });
      l.on('mouseover', () => l.setStyle({ weight: 2.5 }));
      l.on('mouseout', () => capa && capa.resetStyle(l));
    },
  }).addTo(map);

  // leyenda
  let lo = 1, filas = '<div class="row"><span class="sw" style="background:#fff"></span>Ninguna</div>';
  br.forEach((b, i) => {
    filas += `<div class="row"><span class="sw" style="background:${rampa[i]};opacity:${op}"></span>${lo === b ? fmt(b) : `${fmt(lo)} – ${fmt(b)}`}</div>`;
    lo = b + 1;
  });
  leyenda('coropleta', `<h4>${esc(ind.txt)}<br><span style="font-weight:500;color:#5a6072">N.º por ${N.etiqueta}</span></h4>${filas}`, 10);
}
