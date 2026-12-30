// Módulo PREPARACIÓN: advertencia INAMHI (niveles + zona de crecida con tramado), alerta nacional,
// servicio y modalidad, y totales de UA dentro de los niveles de advertencia marcados.
import { CONFIG, on, estado, cargar, esc, fmt, $ } from '../nucleo.js';
import { interruptor, conectarInterruptores, fechaHora, vigencia, categoriasVisibles, capaActiva } from '../capas.js';
import { UA, UA_META, enTerritorio, enServicio, suma } from '../ua.js';
import { tarjetaDescargas, conectarDescargas, descargarExcel, COLS_UA, COLS_ALOJ } from '../descargas.js';
import { casillaAlojamientos, conectarAlojamientos, pintarAlojamientos, alojamientosFiltrados, modoAlojamientos } from '../alojamientos.js';
import { filtroServicio, conectarServicio } from '../servicio.js';
import { descargarMapa } from '../exportar.js';
import { nuevoVer, casillasPuntos, conectarPuntos, contarPuntos, pintarPuntos } from '../puntos.js';
import { FUENTE_DPA, FUENTE_BASE, NOTA_SRC, NOTA_ALERTA, alertaNacional, kpi, barra, franja } from './comun.js';

let ADV = null;
const ver = nuevoVer();
const c = () => CONFIG.capas.advertencia.colores;
export const URL_INAMHI = 'https://servicios.inamhi.gob.ec/alertas/';
export const botonInamhi = () =>
  `<a class="btn-ext" href="${URL_INAMHI}" target="_blank" rel="noopener noreferrer">Ver alertas vigentes del INAMHI ↗</a>`;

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
    ['Advertencia meteorológica', 'INAMHI, advertencia n.º 95 (lluvias y tormentas), del 28/12/2026, 16:00, al 01/01/2027, 16:00; capa digital, con el nivel crítico según el PDF oficial. Alertas vigentes: servicios.inamhi.gob.ec/alertas.'],
    ['Estado de alerta', 'SNGR, alerta roja a nivel nacional.'],
    ['Unidades de Atención', 'MTDH – SIIMTDH, corte noviembre 2026; exposición según la matriz UA_NOV26_AMENAZAS_1 (susceptibilidad oficial y recurrencia de eventos, a 200 m).'],
    FUENTE_DPA, FUENTE_BASE,
  ],
  notas: [
    'La advertencia meteorológica es un pronóstico con vigencia definida; los niveles se representan con una transparencia del 30 % para permitir la lectura del mapa base.',
    'La zona de crecida (posible inundación) se representa con contorno celeste y tramado inclinado, sobre las demás capas.',
    'La ubicación de cada UA en la advertencia se determinó por punto en polígono con la capa digital de la advertencia n.º 95; el nivel crítico (17 cantones y la isla Puná) y el nivel alto de Sevilla Don Bosco se tomaron del PDF oficial, porque no constan en la capa. Los totales por servicio y modalidad consideran solo las UA dentro de los niveles marcados.',
    NOTA_ALERTA, NOTA_SRC,
  ],
  tarjetas: () => `
    <section class="card">
      <h2 data-ayuda="uas"><span class="dot"></span>Unidades de Atención</h2>
      ${filtroServicio('Prep')}
      ${casillasPuntos('Prep')}
    </section>
    <section class="card">
      <h2 data-ayuda="adv"><span class="dot"></span>Advertencia INAMHI</h2>
      ${interruptor('advertencia', `background:linear-gradient(90deg,${c().Medio} 0 33%,${c().Alto} 33% 66%,${c()['Muy Alto']} 66%);opacity:.75`, true, 'adv')}
      <p class="note">Marque o desmarque niveles: los totales se calculan con las UA dentro de los niveles marcados.</p>
      <p class="note" id="advVig"></p>
      ${botonInamhi()}
    </section>
    <section class="card">
      <h2 data-ayuda="aloj"><span class="dot"></span>Alojamientos temporales</h2>
      ${casillaAlojamientos('Prep')}
    </section>
    ${tarjetaDescargas([
      { id: 'dPrepUA', txt: 'UA en la advertencia', tipo: 'xlsx' },
      { id: 'dPrepAloj', txt: 'Alojamientos temporales', tipo: 'xlsx' },
      { id: 'dPrepMapa', txt: 'Mapa con los filtros actuales', tipo: 'png' },
    ], 'Se descargan las UA dentro de los niveles de advertencia marcados.')}`,
  async iniciar(cont) {
    conectarInterruptores(cont);
    conectarServicio('prep', 'Prep');
    conectarPuntos('Prep', ver, () => this.actualizar());
    conectarAlojamientos(() => this.actualizar(), 'Prep');
    const crit = () => {
      const cats = capaActiva('advertencia') ? categoriasVisibles('advertencia') : ['Crítico', 'Muy Alto', 'Alto', 'Medio', 'Crecida'];
      const p = ADV.features[0].properties;
      return [['Servicio', estado.serv || 'Todos'], ['Modalidad', estado.mod || 'Todas'], ['Advertencia INAMHI', `n.º ${p.no}, válida del ${fechaHora(p.start)} al ${fechaHora(p.end)}`],
        ['Niveles incluidos', cats.join(', ')], ['Corte de UA', UA_META.corte]];
    };
    conectarDescargas({
      dPrepUA: () => descargarExcel({ base: 'UA_advertencia_inamhi', titulo: 'Unidades de Atención en la advertencia meteorológica del INAMHI', criterios: crit(), fuentes: this.fuentes, notas: this.notas, hojas: [{ nombre: 'UA en advertencia', columnas: COLS_UA, filas: this.dentro || [] }] }),
      dPrepAloj: async () => descargarExcel({ base: 'alojamientos_temporales', titulo: 'Alojamientos temporales', criterios: [['Alojamientos', modoAlojamientos('Prep')]], fuentes: this.fuentes, hojas: [{ nombre: 'Alojamientos', columnas: COLS_ALOJ, filas: await alojamientosFiltrados('Prep') }] }),
      dPrepMapa: () => descargarMapa({ base: 'mapa_preparacion', titulo: 'Preparación', fuente: `INAMHI, advertencia n.º ${ADV.features[0].properties.no}; MTDH – SIIMTDH (Unidades de Atención, ${UA_META.corte.toLowerCase()})`, filtros: [estado.serv, estado.mod].filter(Boolean).join(' · ') }),
    });
    ADV = await cargar('advertencia');
    const p = ADV.features[0].properties;
    $('advVig').innerHTML = `Advertencia n.º <b>${esc(p.no)}</b><br>Válida desde <b>${esc(fechaHora(p.start))}</b> hasta <b>${esc(fechaHora(p.end))}</b>`;
    on('filtros', () => estado.modulo === 'prep' && this.actualizar());
    on('capas', (k) => k === 'advertencia' && estado.modulo === 'prep' && this.actualizar());
  },
  salir() { pintarPuntos([], ver); pintarAlojamientos(false, 'Prep'); },
  actualizar() {
    if (!ADV) return;
    const l = UA.filter((u) => enServicio(u) && enTerritorio(u));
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
      <p class="corte" style="margin:0">Niveles considerados: ${esc(etiquetaNiveles())}${estado.serv ? ` · ${esc(estado.serv)}` : ''}${estado.mod ? ` · ${esc(estado.mod)}` : ''}</p>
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
