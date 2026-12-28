// Módulo PREPARACIÓN: advertencia INAMHI (niveles + zona de crecida con tramado), alerta nacional,
// servicio y modalidad, totales de UA dentro de los niveles de advertencia marcados y estado de atención
// (cerrada, suspendida, sin novedad) donde está reportado (Desarrollo Infantil Integral, CDI y CNH).
import { CONFIG, on, estado, cargar, esc, fmt, $ } from '../nucleo.js';
import { interruptor, conectarInterruptores, fechaHora, vigencia, categoriasVisibles, capaActiva } from '../capas.js';
import { UA, UA_META, enTerritorio, suma } from '../ua.js';
import { tarjetaDescargas, conectarDescargas, descargarExcel, COLS_UA, COLS_ALOJ } from '../descargas.js';
import { casillaAlojamientos, conectarAlojamientos, pintarAlojamientos, alojamientosFiltrados, modoAlojamientos } from '../alojamientos.js';
import { nuevoVer, casillasPuntos, conectarPuntos, contarPuntos, pintarPuntos } from '../puntos.js';
import { FUENTE_DPA, FUENTE_BASE, NOTA_SRC, NOTA_ALERTA, alertaNacional, kpi, barra, franja } from './comun.js';

let ADV = null, FECHA_EST = '08/12/2026';
const ver = nuevoVer();
const filtro = { serv: '', mod: '' };
const c = () => CONFIG.capas.advertencia.colores;
export const COL_ESTADO = { Cerrada: '#1F2937', Suspendida: '#FFC60A', 'Sin novedad': '#2E9E4F' };
export const URL_INAMHI = 'https://servicios.inamhi.gob.ec/alertas/';
export const botonInamhi = () =>
  `<a class="btn-ext" href="${URL_INAMHI}" target="_blank" rel="noopener noreferrer">Ver alertas vigentes del INAMHI ↗</a>`;

const porServicio = (u) => (!filtro.serv || u.servicio === filtro.serv) && (!filtro.mod || u.mod === filtro.mod);
// UA dentro de los niveles de advertencia marcados (si la capa está apagada, se consideran todos los niveles)
function enAlerta(u) {
  const cats = capaActiva('advertencia') ? categoriasVisibles('advertencia') : ['Crítico', 'Muy Alto', 'Alto', 'Medio', 'Crecida'];
  return cats.includes(u.adv_nivel) || (cats.includes('Crecida') && u.adv_crecida === 'Sí');
}
const etiquetaNiveles = () => {
  if (!capaActiva('advertencia')) return 'todos los niveles';
  const n = { 'Crítico': 'crítico', 'Muy Alto': 'muy alto', Alto: 'alto', Medio: 'medio', Crecida: 'zona de crecida' };
  const v = categoriasVisibles('advertencia');
  return v.length ? v.map((k) => n[k]).join(', ') : 'ningún nivel marcado';
};
const contar = (lista, campo) => {
  const t = {};
  lista.forEach((u) => { t[u[campo]] = (t[u[campo]] || 0) + 1; });
  return Object.entries(t).sort((a, b) => b[1] - a[1]);
};

export default {
  id: 'prep',
  titulo: 'Preparación',
  fuentes: [
    ['Advertencia meteorológica', 'INAMHI, advertencia n.º 95 (lluvias y tormentas), del 28/12/2026, 16:00, al 01/01/2027, 16:00; digitalizada del PDF oficial. Alertas vigentes: servicios.inamhi.gob.ec/alertas.'],
    ['Estado de alerta', 'SNGR, alerta roja a nivel nacional.'],
    ['Unidades de Atención', 'MTDH – SIIMTDH, corte noviembre 2026; exposición según la matriz UA_NOV26_AMENAZAS.'],
    ['Estado de atención de las UA', 'MTDH, matriz «UA suspendidas y cerradas» (unidades CDI y CNH afectadas), respuesta al 08/12/2026.'],
    FUENTE_DPA, FUENTE_BASE,
  ],
  notas: [
    'La advertencia meteorológica es un pronóstico con vigencia definida; los niveles se representan con una transparencia del 30 % para permitir la lectura del mapa base.',
    'La zona de crecida (posible inundación) se representa con contorno celeste y tramado inclinado, sobre las demás capas.',
    'La ubicación de cada UA en la advertencia se determinó por punto en polígono con la capa digitalizada del PDF de la advertencia n.º 95, provisional hasta que el INAMHI publique la suya: los niveles se leyeron por cantón (Guayaquil, con la isla Puná aparte) y el borde de la zona de crecida es aproximado. Los totales por servicio y modalidad consideran solo las UA dentro de los niveles marcados.',
    'El estado de atención solo está reportado para Desarrollo Infantil Integral (CDI y CNH): las unidades que no constan en la matriz de afectadas se presentan como «sin novedad». Para los demás servicios no se muestra estado. De las 114 unidades reportadas, 98 constan en el listado de UA con georreferenciación validada.',
    NOTA_ALERTA, NOTA_SRC,
  ],
  tarjetas: () => `
    <section class="card">
      <h2><span class="dot"></span>Servicio y modalidad</h2>
      <label>Servicio<select id="fServPrep"><option value="">Todos</option></select></label>
      <label>Modalidad<select id="fModPrep"><option value="">Todas</option></select></label>
    </section>
    <section class="card">
      <h2><span class="dot"></span>Advertencia INAMHI</h2>
      ${interruptor('advertencia', `background:linear-gradient(90deg,${c().Medio} 0 33%,${c().Alto} 33% 66%,${c()['Muy Alto']} 66%);opacity:.75`, true)}
      <p class="note">Marque o desmarque niveles: los totales se calculan con las UA dentro de los niveles marcados.</p>
      <p class="note" id="advVig"></p>
      ${botonInamhi()}
    </section>
    <section class="card">
      <h2><span class="dot"></span>Unidades de Atención</h2>
      ${casillasPuntos('Prep')}
    </section>
    <section class="card">
      <h2><span class="dot"></span>Alojamientos temporales</h2>
      ${casillaAlojamientos('Prep')}
    </section>
    ${tarjetaDescargas([
      { id: 'dPrepUA', txt: 'UA en la advertencia', tipo: 'xlsx' },
      { id: 'dPrepAloj', txt: 'Alojamientos temporales', tipo: 'xlsx' },
    ], 'Se descargan las UA dentro de los niveles de advertencia marcados.')}`,
  async iniciar(cont) {
    conectarInterruptores(cont);
    conectarPuntos('Prep', ver, () => this.actualizar());
    conectarAlojamientos(() => this.actualizar(), 'Prep');
    const servs = [...new Set(UA.map((u) => u.servicio))].sort((a, b) => a.localeCompare(b, 'es'));
    $('fServPrep').innerHTML += servs.map((s) => `<option>${esc(s)}</option>`).join('');
    const llenarMod = () => {
      const mods = [...new Set(UA.filter((u) => !filtro.serv || u.servicio === filtro.serv).map((u) => u.mod))].sort((a, b) => a.localeCompare(b, 'es'));
      $('fModPrep').innerHTML = '<option value="">Todas</option>' + mods.map((s) => `<option>${esc(s)}</option>`).join('');
    };
    llenarMod();
    $('fServPrep').onchange = () => { filtro.serv = $('fServPrep').value; filtro.mod = ''; llenarMod(); this.actualizar(); };
    $('fModPrep').onchange = () => { filtro.mod = $('fModPrep').value; this.actualizar(); };
    const crit = () => {
      const cats = capaActiva('advertencia') ? categoriasVisibles('advertencia') : ['Crítico', 'Muy Alto', 'Alto', 'Medio', 'Crecida'];
      const p = ADV.features[0].properties;
      return [['Servicio', filtro.serv || 'Todos'], ['Modalidad', filtro.mod || 'Todas'], ['Advertencia INAMHI', `n.º ${p.no}, válida del ${fechaHora(p.start)} al ${fechaHora(p.end)}`],
        ['Niveles incluidos', cats.join(', ')], ['Corte de UA', UA_META.corte], ['Estado de atención', 'Reportado al 08/12/2026 (CDI y CNH)']];
    };
    conectarDescargas({
      dPrepUA: () => descargarExcel({ base: 'UA_advertencia_inamhi', titulo: 'Unidades de Atención en la advertencia meteorológica del INAMHI', criterios: crit(), fuentes: this.fuentes, notas: this.notas, hojas: [{ nombre: 'UA en advertencia', columnas: COLS_UA, filas: this.dentro || [] }] }),
      dPrepAloj: async () => descargarExcel({ base: 'alojamientos_temporales', titulo: 'Alojamientos temporales', criterios: [['Alojamientos', modoAlojamientos('Prep')]], fuentes: this.fuentes, hojas: [{ nombre: 'Alojamientos', columnas: COLS_ALOJ, filas: await alojamientosFiltrados('Prep') }] }),
    });
    ADV = await cargar('advertencia');
    const p = ADV.features[0].properties;
    $('advVig').innerHTML = `Advertencia n.º <b>${esc(p.no)}</b><br>Válida desde <b>${esc(fechaHora(p.start))}</b> hasta <b>${esc(fechaHora(p.end))}</b>`;
    on('filtros', () => estado.modulo === 'prep' && this.actualizar());
    on('capas', (k) => k === 'advertencia' && estado.modulo === 'prep' && this.actualizar());
    on('limpiar', () => { filtro.serv = ''; filtro.mod = ''; $('fServPrep').value = ''; llenarMod(); if (estado.modulo === 'prep') this.actualizar(); });
  },
  salir() { pintarPuntos([], ver); pintarAlojamientos(false, 'Prep'); },
  actualizar() {
    if (!ADV) return;
    const l = UA.filter((u) => porServicio(u) && enTerritorio(u));
    const dentro = l.filter(enAlerta);
    this.dentro = dentro;
    contarPuntos('Prep', dentro);
    pintarPuntos(dentro, ver);
    pintarAlojamientos(true, 'Prep');
    this.info(l, dentro);
  },
  info(l, dentro) {
    const p = ADV.features[0].properties;
    const ex = dentro.filter((u) => u.expuesta);
    const nivel = (n) => l.filter((u) => u.adv_nivel === n).length;
    const servs = contar(dentro, 'servicio'), mods = contar(dentro, 'mod').slice(0, 10);
    const mxS = servs[0]?.[1] || 1, mxM = mods[0]?.[1] || 1;
    const conEstado = dentro.filter((u) => u.estado_ua);
    const mostrarEstado = conEstado.length && (filtro.serv === 'DESARROLLO INFANTIL INTEGRAL' || (filtro.mod && conEstado.length === dentro.length));
    const fila = (n, v, mx, col) => `<div class="top-row"><span class="top-n" title="${esc(n)}">${esc(n)}</span><span class="top-v">${fmt(v)}</span><span class="tr"><span class="fl" style="width:${(100 * v) / mx}%;background:${col}"></span></span></div>`;
    franja([[fmt(dentro.length), 'UA dentro de la advertencia', 'casa'], [fmt(ex.length), 'De ellas, expuestas', 'alerta'], [fmt(suma(dentro, 'total')), 'Usuarios en esas UA', 'gente'],
      [fmt(nivel('Crítico')), 'UA en nivel crítico', 'lluvia'], [fmt(nivel('Muy Alto')), 'UA en nivel muy alto', 'lluvia'], [fmt(dentro.filter((u) => u.adv_crecida === 'Sí').length), 'UA en zona de crecida', 'agua']]);
    $('infoModulo').innerHTML = `${alertaNacional()}
      <section class="card">
        <h2><span class="dot"></span>Advertencia INAMHI n.º ${esc(p.no)}</h2>
        <p class="note"><b>${esc(vigencia(p))}</b> · ${esc(p.type)}<br>
        Desde ${esc(fechaHora(p.start))} hasta ${esc(fechaHora(p.end))}</p>
        ${p.origen ? '<p class="aviso">Capa provisional, digitalizada del PDF del INAMHI. La zona de crecida es aproximada.</p>' : ''}
      </section>
      <p class="corte" style="margin:0">Niveles considerados: ${esc(etiquetaNiveles())}${filtro.serv ? ` · ${esc(filtro.serv)}` : ''}${filtro.mod ? ` · ${esc(filtro.mod)}` : ''}</p>
      ${mostrarEstado ? `<section class="card">
        <h2><span class="dot"></span>Estado de atención</h2>
        ${['Cerrada', 'Suspendida', 'Sin novedad'].map((k) => barra(k === 'Cerrada' ? 'Cerradas' : k === 'Suspendida' ? 'Suspendidas' : 'Sin novedad', conEstado.filter((u) => u.estado_ua === k).length, conEstado.length, COL_ESTADO[k])).join('')}
        <p class="note">Respuesta al ${esc(FECHA_EST)}. Estado reportado para CDI y CNH.</p>
      </section>` : ''}
      <section class="card">
        <h2><span class="dot"></span>UA por servicio</h2>
        ${servs.length ? servs.map(([k, v]) => fila(k, v, mxS, '#454193')).join('') : '<div class="empty">Sin UA con los filtros actuales</div>'}
      </section>
      <section class="card">
        <h2><span class="dot"></span>UA por modalidad${mods.length === 10 ? ' (10 principales)' : ''}</h2>
        ${mods.length ? mods.map(([k, v]) => fila(k, v, mxM, '#8A84D6')).join('') : '<div class="empty">Sin UA con los filtros actuales</div>'}
      </section>
      <section class="card">
        <h2><span class="dot"></span>UA por nivel de advertencia</h2>
        ${barra('Crítico', nivel('Crítico'), l.length, c()['Crítico'])}
        ${barra('Muy alto', nivel('Muy Alto'), l.length, c()['Muy Alto'])}
        ${barra('Alto', nivel('Alto'), l.length, c().Alto)}
        ${barra('Medio', nivel('Medio'), l.length, c().Medio)}
        ${barra('Zona de crecida', l.filter((u) => u.adv_crecida === 'Sí').length, l.length, c().Crecida.contorno)}
        <p class="note">Sobre ${fmt(l.length)} UA del territorio y servicio filtrados.</p>
      </section>`;
  },
};
