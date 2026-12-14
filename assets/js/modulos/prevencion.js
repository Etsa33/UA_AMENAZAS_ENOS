// Módulo PREVENCIÓN: totales de exposición (coropletas), zonas de susceptibilidad, UA expuestas y no expuestas,
// servicio y modalidad, e indicadores del territorio filtrado.
// Etapa 4: selección por polígono y alojamientos temporales (Solo MTDH / Todos). Descargas: Etapa 7.
import { CONFIG, on, estado, esc, fmt, $ } from '../nucleo.js';
import { interruptor, conectarInterruptores } from '../capas.js';
import { UA, UA_META, enTerritorio, suma } from '../ua.js';
import { INDICADORES, opciones, pintarCoropleta, nivelActual } from '../coropleta.js';
import { verPuntos, pintarPuntos } from '../puntos.js';
import { irATerritorio, dpa } from '../interfaz.js';
import { FUENTE_DPA, FUENTE_BASE, NOTA_SRC, kpi, barra, pendiente } from './comun.js';
import { casillaAlojamientos, conectarAlojamientos, pintarAlojamientos, alojamientosFiltrados, modoAlojamientos } from '../alojamientos.js';
import { tarjetaDescargas, conectarDescargas, descargarExcel, descargarGeoJSON, COLS_UA, COLS_ALOJ, COLS_EV } from '../descargas.js';

import { haySeleccion } from '../seleccion.js';

const filtro = { serv: '', mod: '' };
const porServicio = (u) => (!filtro.serv || u.servicio === filtro.serv) && (!filtro.mod || u.mod === filtro.mod);
const rampa = (k) => CONFIG.capas.coropletas.rampas[k].map((c) => `<i style="background:${c}"></i>`).join('');
const colS = (k) => CONFIG.capas[k].colores;
const muestraSusc = (k) => `background:linear-gradient(90deg,${Object.values(colS(k)).join(',')});opacity:.75`;

export default {
  id: 'prev',
  titulo: 'Prevención',
  fuentes: [
    ['Unidades de Atención', 'Reporte territorial de Unidades de Atención del SIIMTDH, con corte a octubre 2026 (UA con georreferenciación validada a nivel parroquial).'],
    ['Susceptibilidad a inundaciones', 'Ministerio de Agricultura y Ganadería (MAG – CGINA) con la Secretaría Nacional de Gestión de Riesgos: Mapa de susceptibilidad a inundaciones del Ecuador continental (diciembre 2023; primera edición 2024).'],
    ['Susceptibilidad a movimientos en masa', 'Secretaría Nacional de Gestión de Riesgos (SNGR, 2011).'],
    ['Resultados de exposición', 'DGID – SGDE – MTDH, matriz UA_OCT2026_AMENAZAS (cruce espacial de las UA con las capas de susceptibilidad).'],
    FUENTE_DPA, FUENTE_BASE,
  ],
  notas: [
    'Una Unidad de Atención (UA) se considera expuesta cuando se ubica a menos de 100 m de zonas de susceptibilidad media o alta a inundaciones, o media, alta o muy alta a movimientos en masa; se registra la categoría más alta dentro de ese radio.',
    'Multiamenaza: UA expuesta a inundaciones o a movimientos en masa; cada UA se cuenta una sola vez.',
    'Las UA clasificadas como "no expuestas" se encuentran fuera de estas categorías; ello no implica ausencia de amenaza o riesgo.',
    'Las UA del análisis corresponden a las que cuentan con georreferenciación validada a nivel parroquial en el reporte mensual del SIIMTDH.',
    'La variable área (urbana o rural) corresponde a la caracterización estimada por el usuario.',
    'Las UA de parroquias urbanas se agregan en la cabecera cantonal correspondiente (variable cod_cc), conforme a la capa parroquial del MDG.',
    'La susceptibilidad es un dato modelado; la exposición es resultado de un análisis espacial. Las zonas de susceptibilidad se simplificaron para su visualización web; el cálculo de exposición se realizó con las geometrías originales.',
    NOTA_SRC,
  ],
  tarjetas: () => `
    <section class="card">
      <h2><span class="dot"></span>Servicio y modalidad</h2>
      <label>Servicio<select id="fServ"><option value="">Todos</option></select></label>
      <label>Modalidad<select id="fMod"><option value="">Todas</option></select></label>
    </section>
    <section class="card">
      <h2><span class="dot"></span>Capas de susceptibilidad</h2>
      <p class="sub">Totales de exposición (N.º de UA expuestas)</p>
      <label class="chk switch"><input type="checkbox" id="coroOn" checked> Mostrar capa en el mapa</label>
      <div class="layer-list" id="coroList">
        ${Object.entries(INDICADORES).map(([k, d]) => `<button class="layer-opt${k === opciones.ind ? ' active' : ''}" data-ind="${k}"><span class="ramp">${rampa(k)}</span>${esc(d.nombre)}</button>`).join('')}
      </div>
      <hr class="sep">
      <p class="sub">Zonas de susceptibilidad</p>
      ${interruptor('susc_inundaciones', muestraSusc('susc_inundaciones'))}
      ${interruptor('susc_movimientos_masa', muestraSusc('susc_movimientos_masa'))}
      <hr class="sep">
      <p class="sub">Unidades de Atención</p>
      <label class="chk"><input type="checkbox" id="ptExp"><span class="pt pt-exp"></span>UA expuestas <b class="n" id="nExp"></b></label>
      <label class="chk"><input type="checkbox" id="ptNoExp"><span class="pt pt-noexp"></span>UA no expuestas <b class="n" id="nNoExp"></b></label>
      <p class="note">Haga clic en un punto para ver la ficha de la UA, o en un territorio del mapa para acercarse.</p>
    </section>
    <section class="card">
      <h2><span class="dot"></span>Alojamientos temporales</h2>
      ${casillaAlojamientos()}
      <p class="note">Rombo morado: alojamiento vinculado al MTDH. Haga clic para ver sus atributos.</p>
    </section>
    <section class="card">
      <h2><span class="dot"></span>Selección por polígono</h2>
      <p class="note">Use las herramientas <b>⬠ polígono</b> o <b>▭ rectángulo</b> del mapa (bajo los botones de zoom) para dibujar un área: los indicadores y los puntos se limitan a las UA dentro de ella. Para quitarla, use <b>✕ Selección</b> o <b>Limpiar filtros</b>.</p>
    </section>
    ${tarjetaDescargas([
      { id: 'dPrevUA', txt: 'Unidades de Atención', tipo: 'xlsx' },
      { id: 'dPrevUAgj', txt: 'Unidades de Atención', tipo: 'geojson' },
      { id: 'dPrevAloj', txt: 'Alojamientos temporales', tipo: 'xlsx' },
      { id: 'dPrevAlojgj', txt: 'Alojamientos temporales', tipo: 'geojson' },
    ])}`,

  iniciar(cont) {
    conectarInterruptores(cont);
    // servicio y modalidad dependientes
    const servs = [...new Set(UA.map((u) => u.servicio))].sort((a, b) => a.localeCompare(b, 'es'));
    $('fServ').innerHTML += servs.map((s) => `<option>${esc(s)}</option>`).join('');
    const llenarMod = () => {
      const mods = [...new Set(UA.filter((u) => !filtro.serv || u.servicio === filtro.serv).map((u) => u.mod))].sort((a, b) => a.localeCompare(b, 'es'));
      $('fMod').innerHTML = '<option value="">Todas</option>' + mods.map((s) => `<option>${esc(s)}</option>`).join('');
    };
    llenarMod();
    $('fServ').onchange = () => { filtro.serv = $('fServ').value; filtro.mod = ''; llenarMod(); this.actualizar(); };
    $('fMod').onchange = () => { filtro.mod = $('fMod').value; this.actualizar(); };
    $('coroOn').onchange = () => { opciones.activa = $('coroOn').checked; this.actualizar(); };
    cont.querySelectorAll('.layer-opt').forEach((b) => (b.onclick = () => {
      opciones.ind = b.dataset.ind;
      cont.querySelectorAll('.layer-opt').forEach((x) => x.classList.toggle('active', x === b));
      if (!opciones.activa) { opciones.activa = true; $('coroOn').checked = true; }
      this.actualizar();
    }));
    $('ptExp').onchange = () => { verPuntos.exp = $('ptExp').checked; this.actualizar(); };
    $('ptNoExp').onchange = () => { verPuntos.noexp = $('ptNoExp').checked; this.actualizar(); };
    conectarAlojamientos(() => this.actualizar());
    const crit = () => [['Servicio', filtro.serv || 'Todos'], ['Modalidad', filtro.mod || 'Todas']];
    const fu = () => this.fuentes, no = () => this.notas;
    conectarDescargas({
      dPrevUA: () => descargarExcel({ base: 'UA_prevencion', titulo: 'Unidades de Atención y susceptibilidad a inundaciones y movimientos en masa', criterios: [...crit(), ['Corte de UA', UA_META.corte]], fuentes: fu(), notas: no(), hojas: [{ nombre: 'UA', columnas: COLS_UA, filas: this.l }] }),
      dPrevUAgj: () => descargarGeoJSON({ base: 'UA_prevencion', filas: this.l, columnas: COLS_UA }),
      dPrevAloj: async () => descargarExcel({ base: 'alojamientos_temporales', titulo: 'Alojamientos temporales', criterios: [['Alojamientos', modoAlojamientos()]], fuentes: fu(), hojas: [{ nombre: 'Alojamientos', columnas: COLS_ALOJ, filas: await alojamientosFiltrados() }] }),
      dPrevAlojgj: async () => descargarGeoJSON({ base: 'alojamientos_temporales', filas: await alojamientosFiltrados(), columnas: COLS_ALOJ }),
    });
    on('filtros', () => estado.modulo === 'prev' && this.actualizar());
    on('limpiar', () => {
      filtro.serv = ''; filtro.mod = ''; $('fServ').value = ''; llenarMod();
      if (estado.modulo === 'prev') this.actualizar();
    });
  },
  // al cambiar de módulo se ocultan coropleta y puntos; al volver se restauran
  salir() { opciones._activaPrev = opciones.activa; opciones.activa = false; pintarCoropleta([]); pintarPuntos([]); pintarAlojamientos(false); },
  entrar() { if (opciones._activaPrev !== undefined) opciones.activa = opciones._activaPrev; },

  actualizar() {
    const base = UA.filter(porServicio);          // para coropletas (todo el país / nivel padre)
    const l = base.filter(enTerritorio);          // territorio filtrado (+ selección por polígono)
    this.l = l;
    pintarCoropleta(base);
    pintarPuntos(l);
    this.aloj = pintarAlojamientos();
    this.info(l);
  },

  info(l) {
    const ex = l.filter((u) => u.expuesta);
    const cnt = (c, v) => l.filter((u) => u[c] === v).length;
    $('nExp').textContent = fmt(ex.length); $('nNoExp').textContent = fmt(l.length - ex.length);
    const ci = colS('susc_inundaciones'), cm = colS('susc_movimientos_masa');
    // territorios con más UA expuestas al indicador elegido (nivel siguiente al filtro)
    const ind = INDICADORES[opciones.ind], niv = nivelActual();
    const campo = { prov: 'dpa_prov', can: 'dpa_can', par: 'cod_cc' }[niv.k];
    const nombres = Object.fromEntries(dpa()[niv.k].map((r) => [r[0], r[1]]));
    const tot = {};
    UA.filter(porServicio).forEach((u) => {
      if (ind.expuesta(u) && (niv.k === 'prov' || (niv.k === 'can' ? u.dpa_prov === estado.prov : u.dpa_can === estado.can))) tot[u[campo]] = (tot[u[campo]] || 0) + 1;
    });
    const top = Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 8), mx = top[0]?.[1] || 1;
    const etq = { prov: 'Provincias', can: 'Cantones', par: 'Parroquias' }[niv.k];
    const colTop = CONFIG.capas.coropletas.rampas[opciones.ind][3];
    $('infoModulo').innerHTML = `
      <div class="kpis">
        ${kpi(fmt(l.length), 'Unidades de Atención')}
        ${kpi(fmt(ex.length), 'UA expuestas (multiamenaza)', 'k2')}
        ${kpi(fmt(suma(ex, 'total')), 'Usuarios en UA expuestas', 'k3')}
      </div>
      <p class="corte">Corte: ${esc(UA_META.corte)} · exposición en un radio de 100 m${filtro.serv ? ` · ${esc(filtro.serv)}` : ''}${filtro.mod ? ` · ${esc(filtro.mod)}` : ''}${haySeleccion() ? ' · <b style="color:#b8860b">dentro del polígono dibujado</b>' : ''}</p>
      ${this.aloj && this.aloj.total !== undefined ? `<section class="card">
        <h2><span class="dot"></span>Alojamientos temporales</h2>
        <div class="kpis">${kpi(fmt(this.aloj.total), 'Alojamientos visibles')}${kpi(fmt(this.aloj.mtdh), 'Vinculados al MTDH', 'k2')}${kpi(fmt(this.aloj.capPers), 'Capacidad (personas)', 'k3')}</div>
      </section>` : ''}
      <section class="card">
        <h2><span class="dot"></span>UA por susceptibilidad</h2>
        <p class="sub">Inundaciones</p>
        ${barra('Alta', cnt('susc_inund', 'Alta'), l.length, ci.Alta)}
        ${barra('Media', cnt('susc_inund', 'Media'), l.length, ci.Media)}
        <p class="sub" style="margin-top:10px">Movimientos en masa</p>
        ${barra('Muy alta', cnt('susc_movma', 'Muy Alta'), l.length, cm['Muy Alta'])}
        ${barra('Alta', cnt('susc_movma', 'Alta'), l.length, cm.Alta)}
        ${barra('Media', cnt('susc_movma', 'Media'), l.length, cm.Media)}
        <p class="sub" style="margin-top:10px">Multiamenaza (inundaciones o mov. en masa)</p>
        ${barra('Expuestas', ex.length, l.length, CONFIG.capas.coropletas.rampas.multi[3])}
      </section>
      <section class="card">
        <h2><span class="dot"></span>${etq} con más UA expuestas</h2>
        <p class="note" style="margin-bottom:6px">${esc(ind.nombre)}</p>
        ${top.length ? top.map(([c, v]) => `<div class="top-row" data-c="${c}"><span class="top-n">${esc(nombres[c] || c)}</span><span class="top-v">${fmt(v)}</span><span class="tr"><span class="fl" style="width:${(100 * v) / mx}%;background:${colTop}"></span></span></div>`).join('')
          : '<div class="empty">Sin UA expuestas con los filtros actuales</div>'}
      </section>`;
    $('infoModulo').querySelectorAll('.top-row').forEach((r) => (r.onclick = () => irATerritorio(niv.k, r.dataset.c)));
  },
};
