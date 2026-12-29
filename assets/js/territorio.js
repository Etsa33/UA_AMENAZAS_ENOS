// Filtros territoriales desde el mapa: clic en una provincia, luego en un cantón y luego en una parroquia.
// Funciona en los tres módulos y con cualquier capa encendida, porque busca el territorio por la coordenada del clic.
// La barra de ruta («Ecuador › Manabí › Portoviejo») permite volver a un nivel anterior.
import { estado, on, cargar, esc, $ } from './nucleo.js';
import { map, encuadrar, PAIS } from './mapa.js';
import { irATerritorio, fijarTerritorio, dpa } from './interfaz.js';
import { hayAbanico } from './puntos.js';

const NIVEL = { prov: ['provincias', 'DPA_PROVIN'], can: ['cantones', 'DPA_CANTON'], par: ['parroquias', 'DPA_PARROQ'] };
const SIGUE = { nac: 'una provincia', prov: 'un cantón', can: 'una parroquia' };

// extensión de cada polígono, para descartar rápido los que no pueden contener el punto
function caja(f) {
  if (f._caja) return f._caja;
  let o = 180, s = 90, e = -180, n = -90;
  anillos(f).forEach((r) => r.forEach(([x, y]) => { if (x < o) o = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y; }));
  return (f._caja = [o, s, e, n]);
}
const anillos = (f) => (f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates.flat());
function contiene(f, lat, lon) {
  const [o, s, e, n] = caja(f);
  if (lon < o || lon > e || lat < s || lat > n) return false;
  let dentro = false;
  for (const r of anillos(f)) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) dentro = !dentro;
    }
  }
  return dentro;
}

// territorio que se elegiría con un clic en ese punto: otra provincia, un cantón de la elegida o una parroquia del cantón elegido
async function territorioEn({ lat, lng }) {
  for (const nivel of ['prov', 'can', 'par']) {
    const [fuente, campo] = NIVEL[nivel];
    const f = (await cargar(fuente)).features.find((x) => contiene(x, lat, lng));
    if (!f) return null;
    const codigo = f.properties[campo];
    if (codigo !== estado[nivel]) return { nivel, codigo, f };
  }
  return null; // ya está elegida esa parroquia
}

const nombre = (nivel, codigo) => dpa()[nivel].find((r) => r[0] === codigo)?.[1] || '';

function pintarRuta(sobre = '') {
  const pasos = [['', 'Ecuador'], ['prov', nombre('prov', estado.prov)], ['can', nombre('can', estado.can)], ['par', nombre('par', estado.par)]].filter((p) => p[1]);
  const ult = pasos.length - 1, hondo = estado.can ? 'can' : estado.prov ? 'prov' : 'nac';
  $('ruta').innerHTML = pasos.map(([k, t], i) => (i === ult ? `<b>${esc(t)}</b>` : `<button type="button" data-k="${k}" title="Volver a ${esc(t)}">${esc(t)}</button>`)).join('<i>›</i>')
    + (sobre ? `<i>›</i><em>${esc(sobre)}</em>` : estado.par ? '' : `<span>Clic en ${SIGUE[hondo]} para filtrar</span>`);
  $('ruta').querySelectorAll('button').forEach((b) => (b.onclick = () => (b.dataset.k ? irATerritorio(b.dataset.k, estado[b.dataset.k]) : fijarTerritorio('prov', ''))));
}

export function iniciarTerritorio() {
  map.invalidateSize({ animate: false }); encuadrar(PAIS, false); // el país completo a la vista, sin que lo tapen los paneles
  let dibujando = false, cierre = 0, espera = null;
  map.on(L.Draw.Event.DRAWSTART, () => { dibujando = true; });
  map.on(L.Draw.Event.DRAWSTOP, () => setTimeout(() => { dibujando = false; }, 350));
  map.on('popupclose', () => { cierre = performance.now(); });
  map.on('click', (e) => {
    clearTimeout(espera);
    // no filtra al dibujar un polígono, al cerrar una ficha o un grupo abierto, ni con doble clic (acercar)
    if (dibujando || performance.now() - cierre < 80 || hayAbanico() || e.originalEvent?.detail > 1) return;
    espera = setTimeout(async () => { const t = await territorioEn(e.latlng); if (t) irATerritorio(t.nivel, t.codigo); }, 230);
  });

  // al pasar el cursor se resalta el territorio que se elegiría
  let sobre = null, capa = null, turno = 0;
  const quitar = () => { turno++; if (capa) map.removeLayer(capa); if (sobre) pintarRuta(); capa = sobre = null; };
  if (matchMedia('(hover:hover)').matches) {
    map.on('mousemove', async (e) => {
      if (dibujando) return;
      const yo = ++turno, t = await territorioEn(e.latlng);
      if (yo !== turno) return;
      if (!t) { quitar(); return; }
      if (sobre === t.nivel + t.codigo) return;
      if (capa) map.removeLayer(capa);
      sobre = t.nivel + t.codigo;
      capa = L.geoJSON(t.f, { pane: 'seleccion', interactive: false, style: { color: '#454193', weight: 2.8, opacity: 1, fillColor: '#454193', fillOpacity: 0.1 } }).addTo(map);
      pintarRuta(nombre(t.nivel, t.codigo));
    });
    map.on('mouseout', quitar);
  }
  on('territorio', () => { quitar(); pintarRuta(); });
  pintarRuta();
}
