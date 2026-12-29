// Módulo PREVENCIÓN: totales de exposición (coropletas), zonas de susceptibilidad, UA expuestas y no expuestas,
// servicio y modalidad, e indicadores del territorio filtrado.
// Etapa 4: selección por polígono y alojamientos temporales (Solo MTDH / Todos). Descargas: Etapa 7.
import { CONFIG, on, estado, esc, fmt, $ } from '../nucleo.js';
import { interruptor, conectarInterruptores } from '../capas.js';
import { UA, UA_META, enTerritorio, enServicio, suma } from '../ua.js';
import { INDICADORES, opciones, pintarCoropleta, nivelActual } from '../coropleta.js';
import { verPuntos, pintarPuntos } from '../puntos.js';
import { irATerritorio, dpa } from '../interfaz.js';
import { FUENTE_DPA, FUENTE_BASE, NOTA_SRC, kpi, barra, franja } from './comun.js';
import { casillaAlojamientos, conectarAlojamientos, pintarAlojamientos, alojamientosFiltrados, modoAlojamientos } from '../alojamientos.js';
import { tarjetaDescargas, conectarDescargas, descargarExcel, COLS_UA, COLS_ALOJ } from '../descargas.js';

import { haySeleccion } from '../seleccion.js';
import { filtroServicio, conectarServicio } from '../servicio.js';
import { ayuda } from '../ayuda.js';
import { descargarMapa } from '../exportar.js';

const filtro = { prio: '' };
const PRIO = [['Muy alta', '#99150f'], ['Alta', '#e0503c'], ['Vigilancia', '#f2a93b'], ['Acceso', '#6f88ad']];
const porServicio = (u) => enServicio(u) && (!filtro.prio || u.prioridad === filtro.prio);
const rampa = (k) => CONFIG.capas.coropletas.rampas[k].slice(1).map((c) => `<i style="background:${c}"></i>`).join('');
const colS = (k) => CONFIG.capas[k].colores;
const muestraSusc = (k) => `background:linear-gradient(90deg,${Object.values(colS(k)).join(',')});opacity:.75`;

export default {
  id: 'prev',
  titulo: 'Prevención',
  fuentes: [
    ['Unidades de Atención', 'Reporte territorial de Unidades de Atención del SIIMTDH, con corte a noviembre 2026 (UA con georreferenciación validada a nivel parroquial).'],
    ['Capa de susceptibilidad a inundaciones del mapa', 'Ministerio de Agricultura y Ganadería (MAG – CGINA) con la Secretaría Nacional de Gestión de Riesgos: Mapa de susceptibilidad a inundaciones del Ecuador continental (diciembre 2023; primera edición 2024).'],
    ['Susceptibilidad a movimientos en masa', 'Secretaría Nacional de Gestión de Riesgos (SNGR, 2011).'],
    ['Resultados de exposición', 'DGID – SGDE – MTDH, matriz UA_NOV26_AMENAZAS: cruce de las UA con la susceptibilidad a inundaciones (MAGAP e IEE, 2015, escala 1:50.000) y a movimientos en masa (SNGR, 2011).'],
    ['Lluvia pronosticada', 'INAMHI, 2026: precipitación acumulada pronosticada para enero y febrero de 2027.'],
    FUENTE_DPA, FUENTE_BASE,
  ],
  notas: [
    'Una Unidad de Atención (UA) se considera expuesta cuando tiene, en un radio de 200 m, zonas de susceptibilidad media o alta a inundaciones, o media, alta o muy alta a movimientos en masa; se registra la categoría más alta dentro de ese radio.',
    'La categoría de inundaciones de cada UA proviene de la cobertura MAGAP e IEE 2015, mientras que la capa que se dibuja en el mapa es la edición 2024 del MAG: un punto y la zona que lo rodea pueden no coincidir.',
    '«Zona urbana sin evaluar»: poblado que la cobertura de inundaciones no categoriza; no equivale a ausencia de amenaza.',
    'Prioridad de alerta: muy alta, UA expuesta y 650 mm o más en enero o febrero; alta, expuesta y de 400 a menos de 650 mm; vigilancia, expuesta y menos de 400 mm en ambos meses; acceso, no expuesta y 400 mm o más (revisar vías de acceso). El pronóstico no cubre Galápagos.',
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
      <h2 data-ayuda="uas"><span class="dot"></span>Unidades de Atención</h2>
      ${filtroServicio()}
      <label class="chk" data-ayuda="exp"><input type="checkbox" id="ptExp" checked><span class="pt pt-exp"></span>UA expuestas <b class="n" id="nExp"></b></label>
      <label class="chk" data-ayuda="noexp"><input type="checkbox" id="ptNoExp"><span class="pt pt-noexp"></span>UA no expuestas <b class="n" id="nNoExp"></b></label>
      <p class="note">Los círculos con número agrupan UA: haga clic en uno para acercarse, o en un punto para ver la ficha de la UA.</p>
    </section>
    <section class="card" data-ayuda="prio">
      <h2><span class="dot"></span>Prioridad de alerta ${ayuda('prio')}</h2>
      <label>Exposición y lluvia pronosticada<select id="fPrio"><option value="">Todas</option>${PRIO.map((p) => `<option>${p[0]}</option>`).join('')}</select></label>
    </section>
    <section class="card">
      <h2 data-ayuda="susc"><span class="dot"></span>Capas de susceptibilidad</h2>
      <p class="sub">UA expuestas por territorio</p>
      <label class="chk switch" data-ayuda="coro"><input type="checkbox" id="coroOn"> Colorear los territorios</label>
      <div class="layer-list" id="coroList">
        ${Object.entries(INDICADORES).map(([k, d]) => `<button class="layer-opt${k === opciones.ind ? ' active' : ''}" data-ind="${k}" data-ayuda="${k}"><span class="ramp">${rampa(k)}</span><span>${esc(d.nombre)}</span>${ayuda(k)}</button>`).join('')}
      </div>
      <hr class="sep">
      <p class="sub">Zonas de susceptibilidad</p>
      ${interruptor('susc_inundaciones', muestraSusc('susc_inundaciones'), false, 'inund')}
      ${interruptor('susc_movimientos_masa', muestraSusc('susc_movimientos_masa'), false, 'movma')}
    </section>
    <section class="card">
      <h2 data-ayuda="aloj"><span class="dot"></span>Alojamientos temporales</h2>
      ${casillaAlojamientos()}
      <p class="note">Rombo morado: alojamiento vinculado al MTDH. Haga clic para ver sus atributos.</p>
    </section>
    <section class="card">
      <h2 data-ayuda="poli"><span class="dot"></span>Selección por polígono</h2>
      <p class="note">Use las herramientas <b>⬠ polígono</b> o <b>▭ rectángulo</b> del mapa (bajo los botones de zoom) para dibujar un área: los indicadores y los puntos se limitan a las UA dentro de ella. Para quitarla, use <b>✕ Selección</b> o <b>Limpiar filtros</b>.</p>
    </section>
    ${tarjetaDescargas([
      { id: 'dPrevUA', txt: 'Unidades de Atención', tipo: 'xlsx' },
      { id: 'dPrevAloj', txt: 'Alojamientos temporales', tipo: 'xlsx' },
      { id: 'dPrevMapa', txt: 'Mapa con los filtros actuales', tipo: 'png' },
    ])}`,

  iniciar(cont) {
    conectarInterruptores(cont);
    conectarServicio('prev');
    $('fPrio').onchange = () => { filtro.prio = $('fPrio').value; this.actualizar(); };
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
    const crit = () => [['Servicio', estado.serv || 'Todos'], ['Modalidad', estado.mod || 'Todas'], ['Prioridad de alerta', filtro.prio || 'Todas']];
    const fu = () => this.fuentes, no = () => this.notas;
    conectarDescargas({
      dPrevUA: () => descargarExcel({ base: 'UA_prevencion', titulo: 'Unidades de Atención y susceptibilidad a inundaciones y movimientos en masa', criterios: [...crit(), ['Corte de UA', UA_META.corte]], fuentes: fu(), notas: no(), hojas: [{ nombre: 'UA', columnas: COLS_UA, filas: this.l }] }),
      dPrevAloj: async () => descargarExcel({ base: 'alojamientos_temporales', titulo: 'Alojamientos temporales', criterios: [['Alojamientos', modoAlojamientos()]], fuentes: fu(), hojas: [{ nombre: 'Alojamientos', columnas: COLS_ALOJ, filas: await alojamientosFiltrados() }] }),
      dPrevMapa: () => descargarMapa({ base: 'mapa_prevencion', titulo: 'Prevención', fuente: `MTDH – SIIMTDH (Unidades de Atención, ${UA_META.corte.toLowerCase()}); MAGAP e IEE, 2015, y MAG – CGINA, 2024 (inundaciones); SNGR, 2011 (movimientos en masa); INAMHI, 2026 (lluvia pronosticada)`, filtros: [estado.serv, estado.mod, filtro.prio && `prioridad ${filtro.prio.toLowerCase()}`].filter(Boolean).join(' · ') }),
    });
    on('filtros', () => estado.modulo === 'prev' && this.actualizar());
    on('limpiar', () => { if (estado.modulo === 'prev') { filtro.prio = ''; $('fPrio').value = ''; } });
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
    franja([[fmt(l.length), 'Unidades de Atención', 'casa'], [fmt(ex.length), 'UA expuestas', 'alerta'], [fmt(suma(ex, 'total')), 'Usuarios en UA expuestas', 'gente'],
      [fmt(l.filter(INDICADORES.inund.expuesta).length), 'Expuestas a inundaciones', 'agua'], [fmt(l.filter(INDICADORES.movma.expuesta).length), 'Expuestas a mov. en masa', 'monte'],
      [fmt(cnt('prioridad', 'Muy alta')), 'UA con prioridad muy alta', 'lluvia']]);
    $('infoModulo').innerHTML = `
      <p class="corte" style="margin:0">Corte: ${esc(UA_META.corte)} · exposición en un radio de 200 m${estado.serv ? ` · ${esc(estado.serv)}` : ''}${estado.mod ? ` · ${esc(estado.mod)}` : ''}${filtro.prio ? ` · prioridad ${esc(filtro.prio.toLowerCase())}` : ''}${haySeleccion() ? ' · <b style="color:#b8860b">dentro del polígono dibujado</b>' : ''}</p>
      ${this.aloj && this.aloj.total !== undefined ? `<section class="card">
        <h2><span class="dot"></span>Alojamientos temporales</h2>
        <div class="kpis">${kpi(fmt(this.aloj.total), 'Alojamientos visibles')}${kpi(fmt(this.aloj.mtdh), 'Vinculados al MTDH', 'k2')}${kpi(fmt(this.aloj.capPers), 'Capacidad (personas)', 'k3')}</div>
      </section>` : ''}
      <section class="card">
        <h2><span class="dot"></span>Prioridad de alerta</h2>
        ${PRIO.map(([k, c]) => barra(k, cnt('prioridad', k), l.length, c)).join('')}
        <p class="note">Cruza la exposición con la lluvia pronosticada para enero y febrero de 2027 (INAMHI). «Acceso»: UA no expuesta con 400 mm o más; revisar sus vías.</p>
      </section>
      <section class="card">
        <h2><span class="dot"></span>UA por susceptibilidad</h2>
        <p class="sub">Inundaciones</p>
        ${barra('Alta', cnt('susc_inund', 'Alta'), l.length, ci.Alta)}
        ${barra('Media', cnt('susc_inund', 'Media'), l.length, ci.Media)}
        ${barra('Baja', cnt('susc_inund', 'Baja'), l.length, ci.Baja)}
        ${barra('Sin suscept.', cnt('susc_inund', 'Sin susceptibilidad'), l.length, '#cfd8e3')}
        ${barra('Urbana s/ evaluar', cnt('susc_inund', 'Zona urbana sin evaluar'), l.length, '#8a8fa3')}
        ${barra('Sin información', cnt('susc_inund', 'Sin información'), l.length, '#b9bdca')}
        <p class="sub" style="margin-top:10px">Movimientos en masa</p>
        ${barra('Muy alta', cnt('susc_movma', 'Muy Alta'), l.length, cm['Muy Alta'])}
        ${barra('Alta', cnt('susc_movma', 'Alta'), l.length, cm.Alta)}
        ${barra('Media', cnt('susc_movma', 'Media'), l.length, cm.Media)}
        ${barra('Baja', cnt('susc_movma', 'Baja'), l.length, cm.Baja)}
        ${barra('Sin suscept.', cnt('susc_movma', 'Sin susceptibilidad'), l.length, '#cfd8e3')}
        ${barra('Sin información', cnt('susc_movma', 'Sin información'), l.length, '#b9bdca')}
        <p class="sub" style="margin-top:10px">Multiamenaza (inundaciones o mov. en masa)</p>
        ${barra('Expuestas', ex.length, l.length, CONFIG.capas.coropletas.rampas.multi[3])}
      </section>
      <section class="card">
        <h2><span class="dot"></span>${etq} con más UA</h2>
        <p class="note" style="margin-bottom:6px">${esc(ind.txt)}</p>
        ${top.length ? top.map(([c, v]) => `<div class="top-row" data-c="${c}"><span class="top-n">${esc(nombres[c] || c)}</span><span class="top-v">${fmt(v)}</span><span class="tr"><span class="fl" style="width:${(100 * v) / mx}%;background:${colTop}"></span></span></div>`).join('')
          : '<div class="empty">Sin UA expuestas con los filtros actuales</div>'}
      </section>`;
    $('infoModulo').querySelectorAll('.top-row').forEach((r) => (r.onclick = () => irATerritorio(niv.k, r.dataset.c)));
  },
};
