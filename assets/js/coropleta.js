// Coropletas del número de UA expuestas por provincia, cantón o parroquia, con etiquetas numéricas.
// Nivel según el filtro: nacional → provincias; provincia → sus cantones; cantón o parroquia → parroquias del cantón.
// Clic en un territorio: se selecciona en los filtros y el mapa se acerca.
import { CONFIG, estado, cargar, esc, fmt } from './nucleo.js';
import { map, leyenda } from './mapa.js';
import { dpa, irATerritorio } from './interfaz.js';

export const INDICADORES = {
  inund: { nombre: 'Inundaciones', txt: 'UA expuestas a inundaciones', expuesta: (u) => ['Alta', 'Media'].includes(u.susc_inund) },
  movma: { nombre: 'Movimientos en masa', txt: 'UA expuestas a movimientos en masa', expuesta: (u) => ['Muy Alta', 'Alta', 'Media'].includes(u.susc_movma) },
  multi: { nombre: 'Multiamenaza (inundaciones o mov. en masa)', txt: 'UA expuestas (multiamenaza)', expuesta: (u) => u.multiamena === 'Sí' },
  prio: { nombre: 'Prioridad muy alta y alta (con lluvia)', txt: 'UA con prioridad muy alta o alta', expuesta: (u) => u.prioridad === 'Muy alta' || u.prioridad === 'Alta' },
};
const NIVEL = {
  prov: { fuente: 'provincias', campoGeo: 'DPA_PROVIN', campoUA: 'dpa_prov', lista: 'prov', etiqueta: 'provincia' },
  can: { fuente: 'cantones', campoGeo: 'DPA_CANTON', campoUA: 'dpa_can', lista: 'can', etiqueta: 'cantón' },
  par: { fuente: 'parroquias', campoGeo: 'DPA_PARROQ', campoUA: 'cod_cc', lista: 'par', etiqueta: 'parroquia' },
};

let capa = null, etiquetas = null, version = 0;
export const opciones = { activa: true, ind: 'inund' };

// nivel de agregación según los filtros territoriales
export function nivelActual() {
  if (estado.can) return { k: 'par', padre: (r) => r[2] === estado.can, sel: estado.par };
  if (estado.prov) return { k: 'can', padre: (r) => r[2] === estado.prov, sel: '' };
  return { k: 'prov', padre: (r) => /^\d{2}$/.test(r[0]) && r[0] !== '90', sel: '' };
}

// cortes por cuantiles de los valores > 0 (hasta 4 clases)
function cortes(vals) {
  const v = vals.filter((x) => x > 0).sort((a, b) => a - b);
  if (!v.length) return [];
  const q = [0.25, 0.5, 0.75, 1].map((p) => v[Math.min(v.length - 1, Math.ceil(p * v.length) - 1)]);
  return [...new Set(q)];
}

// lista: UA ya filtradas por servicio/modalidad (sin filtro territorial)
export async function pintarCoropleta(lista) {
  const yo = ++version;
  if (capa) { map.removeLayer(capa); capa = null; }
  if (etiquetas) { map.removeLayer(etiquetas); etiquetas = null; }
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

  capa = L.geoJSON({ type: 'FeatureCollection', features: gj.features.filter((f) => cods.has(f.properties[N.campoGeo])) }, {
    pane: 'coropleta',
    style: (f) => {
      const c = f.properties[N.campoGeo], sel = c === niv.sel;
      return { color: sel ? '#FFC60A' : '#454193', weight: sel ? 3 : 0.8, opacity: 0.9, fillColor: color(cuenta[c] || 0), fillOpacity: op };
    },
    onEachFeature: (f, l) => {
      const c = f.properties[N.campoGeo], r = unidades.find((x) => x[0] === c);
      l.bindTooltip(`<b>${esc(r ? r[1] : c)}</b><br>${esc(ind.txt)}: <b>${fmt(cuenta[c] || 0)}</b>`, { sticky: true, className: 'tt' });
      l.on('click', () => irATerritorio(niv.k, c));
      l.on('mouseover', () => l.setStyle({ weight: 2.5 }));
      l.on('mouseout', () => capa && capa.resetStyle(l));
    },
  }).addTo(map);

  etiquetas = L.layerGroup(unidades.map((r) => {
    const [lon, lat] = r[r.length - 1].slice(4, 6), v = cuenta[r[0]] || 0;
    return L.marker([lat, lon], { pane: 'etiquetas', interactive: false, keyboard: false,
      icon: L.divIcon({ className: `poly-lbl${r[0] === niv.sel ? ' sel' : ''}`, html: fmt(v), iconSize: [40, 16], iconAnchor: [20, 8] }) });
  })).addTo(map);

  // leyenda
  let lo = 1, filas = '<div class="row"><span class="sw" style="background:#fff"></span>Ninguna</div>';
  br.forEach((b, i) => {
    filas += `<div class="row"><span class="sw" style="background:${rampa[i]};opacity:${Math.max(op, 0.55)}"></span>${lo === b ? fmt(b) : `${fmt(lo)} – ${fmt(b)}`}</div>`;
    lo = b + 1;
  });
  leyenda('coropleta', `<h4>${esc(ind.txt)}<br><span style="font-weight:500;color:#5a6072">N.º por ${N.etiqueta}</span></h4>${filas}`, 10);
}
