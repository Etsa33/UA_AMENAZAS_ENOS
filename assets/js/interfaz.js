// Interfaz general: panel de filtros (botón de tres líneas), módulos, filtros territoriales,
// panel de indicadores y pie de fuentes desplegable.
import { estado, emitir, cargar, esc, $ } from './nucleo.js';
import { map, cambiarBase, encuadrar, margenFichas, PAIS } from './mapa.js';
import { tomarSeleccion, ponerSeleccion } from './seleccion.js';
import { apagarInterruptores, encenderMarcadas } from './capas.js';

let DPA, MODULOS = {};

export async function iniciarInterfaz(modulos) {
  MODULOS = modulos;
  // ---- paneles ----
  const ajustar = () => { margenFichas(); setTimeout(() => map.invalidateSize(), 260); };
  window.addEventListener('resize', margenFichas);
  if (window.innerWidth < 760) document.body.classList.remove('panel-abierto', 'info-abierta');
  else if (window.innerWidth < 1100) document.body.classList.remove('info-abierta'); // tableta: solo filtros al inicio
  const angosta = () => window.innerWidth < 760; // en celular, un solo panel abierto a la vez
  $('btnPanel').onclick = () => {
    const ab = document.body.classList.toggle('panel-abierto');
    if (ab && angosta()) document.body.classList.remove('info-abierta');
    $('btnPanel').setAttribute('aria-expanded', ab); ajustar();
  };
  $('btnInfo').onclick = () => {
    const ab = document.body.classList.toggle('info-abierta');
    if (ab && angosta()) { document.body.classList.remove('panel-abierto'); $('btnPanel').setAttribute('aria-expanded', false); }
    ajustar();
  };
  margenFichas();
  // en el celular, tocar el mapa cierra el panel abierto
  $('map').addEventListener('click', (e) => {
    if (!angosta() || !(document.body.classList.contains('panel-abierto') || document.body.classList.contains('info-abierta'))) return;
    e.stopPropagation(); document.body.classList.remove('panel-abierto', 'info-abierta'); $('btnPanel').setAttribute('aria-expanded', false);
  }, true);
  $('btnPie').onclick = () => {
    const ab = $('pie').classList.toggle('abierto');
    $('btnPie').setAttribute('aria-expanded', ab);
  };
  document.querySelectorAll('#segBase .seg-btn').forEach((b) => (b.onclick = () => {
    document.querySelectorAll('#segBase .seg-btn').forEach((x) => x.classList.toggle('active', x === b));
    cambiarBase(b.dataset.base);
  }));

  // ---- tarjetas de cada módulo ----
  const cont = $('tarjetasModulo');
  for (const m of Object.values(MODULOS)) {
    const div = document.createElement('div');
    div.className = 'tarjetas'; div.dataset.mod = m.id; div.hidden = m.id !== estado.modulo;
    div.innerHTML = m.tarjetas();
    cont.appendChild(div);
    m.cont = div;
  }
  document.querySelectorAll('.mod-btn').forEach((b) => (b.onclick = () => cambiarModulo(b.dataset.mod)));

  // ---- filtros territoriales (DPA MDG 17.07.2026) ----
  DPA = await cargar('dpa_lista');
  llenar($('fProv'), DPA.prov.filter((p) => /^\d{2}$/.test(p[0])), 'Todas');
  $('fProv').onchange = () => fijarTerritorio('prov', $('fProv').value);
  $('fCan').onchange = () => fijarTerritorio('can', $('fCan').value);
  $('fPar').onchange = () => fijarTerritorio('par', $('fPar').value);
  $('btnLimpiar').onclick = limpiar;

  for (const m of Object.values(MODULOS)) await m.iniciar?.(m.cont);
  await cambiarModulo(estado.modulo, true);
}

function llenar(sel, filas, todos) {
  filas = [...filas].sort((a, b) => a[1].localeCompare(b[1], 'es'));
  sel.innerHTML = `<option value="">${todos}</option>` + filas.map((r) => `<option value="${r[0]}">${esc(r[1])}</option>`).join('');
}

export function fijarTerritorio(nivel, codigo) {
  if (nivel === 'prov') {
    estado.prov = codigo; estado.can = ''; estado.par = '';
    $('fProv').value = codigo;
    llenar($('fCan'), DPA.can.filter((c) => c[2] === codigo), 'Todos'); $('fCan').disabled = !codigo;
    llenar($('fPar'), [], 'Todas'); $('fPar').disabled = true;
  } else if (nivel === 'can') {
    estado.can = codigo; estado.par = '';
    $('fCan').value = codigo;
    llenar($('fPar'), DPA.par.filter((p) => p[2] === codigo), 'Todas'); $('fPar').disabled = !codigo;
  } else { estado.par = codigo; $('fPar').value = codigo; }
  avisarTerritorio();
  emitir('filtros');
}
function avisarTerritorio() {
  const t = territorioActual();
  $('ambito').innerHTML = t ? `${esc(t.nombre)}<small>${esc(t.ruta)}</small>` : 'Nivel nacional<small>Ecuador</small>';
  emitir('territorio', t);
}

// selecciona un territorio desde el mapa o los listados, actualizando los filtros
export function irATerritorio(nivel, codigo) {
  if (nivel === 'prov') return fijarTerritorio('prov', codigo);
  const c = nivel === 'can' ? DPA.can.find((r) => r[0] === codigo) : DPA.can.find((r) => r[0] === DPA.par.find((p) => p[0] === codigo)?.[2]);
  if (!c) return;
  if (estado.prov !== c[2]) fijarTerritorio('prov', c[2]);
  if (nivel === 'can' || estado.can !== c[0]) fijarTerritorio('can', c[0]);
  if (nivel === 'par') fijarTerritorio('par', codigo);
}
export const dpa = () => DPA;

// territorio más detallado seleccionado: { nivel, codigo, nombre, ruta, bbox }
export function territorioActual() {
  const p = DPA.prov.find((r) => r[0] === estado.prov);
  const c = DPA.can.find((r) => r[0] === estado.can);
  const q = DPA.par.find((r) => r[0] === estado.par);
  if (q) return { nivel: 'par', codigo: q[0], nombre: `Parroquia ${q[1]}`, ruta: `${c[1]} · ${p[1]}`, bbox: q[3] };
  if (c) return { nivel: 'can', codigo: c[0], nombre: `Cantón ${c[1]}`, ruta: p[1], bbox: c[3] };
  if (p) return { nivel: 'prov', codigo: p[0], nombre: `Provincia ${p[1]}`, ruta: 'Ecuador', bbox: p[2] };
  return null;
}
export const nombreTerritorio = () => territorioActual()?.nombre || 'Nivel nacional';

// quita los filtros del módulo a la vista (los demás módulos conservan los suyos)
function limpiar() { emitir('limpiar'); fijarTerritorio('prov', ''); }

// ---- cada módulo tiene sus propios filtros, su polígono y su acercamiento ----
const MEM = {};
function guardarFiltros(id) {
  const { prov, can, par, serv, mod } = estado;
  MEM[id] = { prov, can, par, serv, mod, sel: tomarSeleccion(), centro: map.getCenter(), zoom: map.getZoom() };
}
function ponerFiltros(id) {
  const f = MEM[id] || { prov: '', can: '', par: '', serv: '', mod: '', sel: null };
  map.stop(); map.closePopup();
  Object.assign(estado, { prov: f.prov, can: f.can, par: f.par, serv: f.serv, mod: f.mod });
  llenar($('fCan'), DPA.can.filter((c) => c[2] === f.prov), 'Todos'); $('fCan').disabled = !f.prov;
  llenar($('fPar'), DPA.par.filter((p) => p[2] === f.can), 'Todas'); $('fPar').disabled = !f.can;
  $('fProv').value = f.prov; $('fCan').value = f.can; $('fPar').value = f.par;
  ponerSeleccion(f.sel);
  estado.quieto = true; avisarTerritorio(); estado.quieto = false;
  if (f.centro) map.setView(f.centro, f.zoom, { animate: false }); else encuadrar(PAIS, false);
}

async function cambiarModulo(id, inicial = false) {
  const prev = MODULOS[estado.modulo];
  if (!inicial) {
    if (prev.id === id) return;
    apagarInterruptores(prev.cont); prev.salir?.(); guardarFiltros(prev.id);
  }
  estado.modulo = id;
  if (!inicial) ponerFiltros(id);
  $('panelIzq').scrollTop = $('panelDer').scrollTop = 0;
  document.body.classList.remove('mod-prev', 'mod-prep', 'mod-resp');
  document.body.classList.add(`mod-${id}`);
  document.querySelectorAll('.mod-btn').forEach((b) => b.classList.toggle('active', b.dataset.mod === id));
  document.querySelectorAll('.tarjetas').forEach((d) => (d.hidden = d.dataset.mod !== id));
  const m = MODULOS[id];
  encenderMarcadas(m.cont);
  const listo = m.entrar?.();
  pintarPie(m);
  emitir('filtros');
  if (inicial) await listo; // la primera vez se espera a que estén los datos
}

// ---- pie: fuentes y notas técnicas del módulo activo ----
function pintarPie(m) {
  $('pieResumen').textContent = m.fuentes.map((f) => f[0]).join(' · ');
  $('pieCuerpo').innerHTML =
    `<h5>Fuentes – ${esc(m.titulo)}</h5><ul>${m.fuentes.map(([c, d]) => `<li><b>${esc(c)}:</b> ${esc(d)}</li>`).join('')}</ul>` +
    `<h5>Notas técnicas</h5><ul>${m.notas.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` +
    `<h5>Elaboración</h5><ul><li>Dirección de Gestión de Información y Datos (DGID) – Subsecretaría de Gestión de Datos y Estudios (SGDE) – Ministerio de Trabajo y Desarrollo Humano (MTDH).</li></ul>`;
}
