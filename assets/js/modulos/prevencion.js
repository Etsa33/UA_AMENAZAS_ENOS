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
const PRIO = [['Muy alta', '#99150f'], ['Alta', '#e0503c'], ['Vigilancia', '#f2a93b'], ['Vigilancia por lluvia', '#6f88ad']];
const porServicio = (u) => enServicio(u) && (!filtro.prio || u.prior_ref === filtro.prio);
const rampa = (k) => CONFIG.capas.coropletas.rampas[k].slice(1).map((c) => `<i style="background:${c}"></i>`).join('');
const colS = (k) => CONFIG.capas[k].colores;
const muestraSusc = (k) => `background:linear-gradient(90deg,${Object.values(colS(k)).join(',')});opacity:.75`;

export default {
  id: 'prev',
  titulo: 'Prevención',
  fuentes: [
    ['Unidades de Atención', 'Reporte territorial de Unidades de Atención del SIIMTDH, con corte a noviembre 2026 (UA con georreferenciación validada a nivel parroquial).'],
    ['Susceptibilidad a inundaciones', 'Ministerio de Agricultura y Ganadería (MAG – CGINA) con la Secretaría Nacional de Gestión de Riesgos: Mapa de susceptibilidad a inundaciones del Ecuador continental, escala 1:25.000, primera edición, 2024 (Resoluciones 006, 007 y 008-CONAGE-2024).'],
    ['Susceptibilidad a movimientos en masa', 'Secretaría Nacional de Gestión de Riesgos (SNGR, 2011).'],
    ['Recurrencia de eventos', 'SNGR, 2026: matriz de eventos peligrosos, de 2017 al 28/12/2026 (inundaciones y movimientos en masa).'],
    ['Resultados de exposición', 'DGID – SGDE – MTDH, matriz UA_NOV26_AMENAZAS_1: cruce de las UA con la susceptibilidad a inundaciones (MAG, 2024) y a movimientos en masa (SNGR, 2011), y con la recurrencia de eventos (SNGR, 2026).'],
    ['Lluvia pronosticada', 'INAMHI, 2026: precipitación acumulada pronosticada para enero y febrero de 2027.'],
    FUENTE_DPA, FUENTE_BASE,
  ],
  notas: [
    'Una Unidad de Atención (UA) se considera expuesta cuando tiene, en un radio de 200 m, una amenaza referencial media o alta de inundaciones, o media, alta o muy alta de movimientos en masa.',
    'Amenaza referencial: es la categoría más alta entre la susceptibilidad oficial y la recurrencia de eventos registrados por la SNGR de 2017 a 2026. Un año con eventos equivale a media y dos o más años, a alta; la recurrencia nunca baja la categoría oficial. No calcula intensidad ni período de retorno, y no reemplaza a la susceptibilidad oficial.',
    'Las zonas que se dibujan en el mapa son solo las de susceptibilidad: una UA puede estar expuesta por la recurrencia de eventos aunque no tenga una zona de color cerca.',
    '«No aplicable»: áreas pobladas, cuerpos de agua, terrenos sin cobertura vegetal e infraestructura que la capa de inundaciones no clasifica; no equivale a ausencia de amenaza. «Sin registro» de eventos tampoco lo es: puede que el evento no se haya reportado.',
    'Los antecedentes de damnificados o fallecidos corresponden al entorno de 200 m: no significan que la UA o sus usuarios hayan sido los afectados. Son informativos y no cambian la categoría de amenaza.',
    'Prioridad de alerta: muy alta, UA expuesta y 650 mm o más en enero o febrero; alta, expuesta y de 400 a menos de 650 mm; vigilancia, expuesta y menos de 400 mm en ambos meses; vigilancia por lluvia, sin amenaza media o superior identificada, pero con 400 mm o más en enero o febrero (verificar en sitio la UA y sus vías de acceso). El pronóstico no cubre Galápagos: sus UA expuestas constan en vigilancia.',
    'Multiamenaza referencial: UA expuesta a inundaciones o a movimientos en masa; cada UA se cuenta una sola vez.',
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
      <h2 data-ayuda="refe"><span class="dot"></span>Amenaza referencial</h2>
      <p class="sub">UA expuestas por territorio</p>
      <label class="chk switch" data-ayuda="coro"><input type="checkbox" id="coroOn"> Colorear los territorios</label>
      <div class="layer-list" id="coroList">
        ${Object.entries(INDICADORES).map(([k, d]) => `<button class="layer-opt${k === opciones.ind ? ' active' : ''}" data-ind="${k}" data-ayuda="${k}"><span class="ramp">${rampa(k)}</span><span>${esc(d.nombre)}</span>${ayuda(k)}</button>`).join('')}
      </div>
    </section>
    <section class="card">
      <h2 data-ayuda="susc"><span class="dot"></span>Capas de susceptibilidad</h2>
      <p class="sub">Zonas oficiales: MAG, 2024, y SNGR, 2011</p>
      ${interruptor('susc_inundaciones', muestraSusc('susc_inundaciones'), false, 'sinund')}
      ${interruptor('susc_movimientos_masa', muestraSusc('susc_movimientos_masa'), false, 'smovma')}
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
      dPrevUA: () => descargarExcel({ base: 'UA_prevencion', titulo: 'Unidades de Atención y amenaza de inundaciones y movimientos en masa', criterios: [...crit(), ['Corte de UA', UA_META.corte]], fuentes: fu(), notas: no(), hojas: [{ nombre: 'UA', columnas: COLS_UA, filas: this.l }] }),
      dPrevAloj: async () => descargarExcel({ base: 'alojamientos_temporales', titulo: 'Alojamientos temporales', criterios: [['Alojamientos', modoAlojamientos()]], fuentes: fu(), hojas: [{ nombre: 'Alojamientos', columnas: COLS_ALOJ, filas: await alojamientosFiltrados() }] }),
      dPrevMapa: () => descargarMapa({ base: 'mapa_prevencion', titulo: 'Prevención', fuente: `MTDH – SIIMTDH (Unidades de Atención, ${UA_META.corte.toLowerCase()}); MAG, 2024 (inundaciones); SNGR, 2011 (movimientos en masa) y 2026 (eventos); INAMHI, 2026 (lluvia pronosticada)`, filtros: [estado.serv, estado.mod, filtro.prio && `prioridad ${filtro.prio.toLowerCase()}`].filter(Boolean).join(' · ') }),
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
    // expuestas solo con las capas oficiales, para ver qué agrega la recurrencia
    const sus = ex.filter((u) => ['Alta', 'Media'].includes(u.susc_inund) || ['Muy Alta', 'Alta', 'Media'].includes(u.susc_movma)).length;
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
      [fmt(cnt('prior_ref', 'Muy alta')), 'UA con prioridad muy alta', 'lluvia']]);
    $('infoModulo').innerHTML = `
      <p class="corte" style="margin:0">Corte: ${esc(UA_META.corte)} · exposición en un radio de 200 m${estado.serv ? ` · ${esc(estado.serv)}` : ''}${estado.mod ? ` · ${esc(estado.mod)}` : ''}${filtro.prio ? ` · prioridad ${esc(filtro.prio.toLowerCase())}` : ''}${haySeleccion() ? ' · <b style="color:#b8860b">dentro del polígono dibujado</b>' : ''}</p>
      ${this.aloj && this.aloj.total !== undefined ? `<section class="card">
        <h2><span class="dot"></span>Alojamientos temporales</h2>
        <div class="kpis">${kpi(fmt(this.aloj.total), 'Alojamientos visibles')}${kpi(fmt(this.aloj.mtdh), 'Vinculados al MTDH', 'k2')}${kpi(fmt(this.aloj.capPers), 'Capacidad (personas)', 'k3')}</div>
      </section>` : ''}
      <section class="card">
        <h2><span class="dot"></span>Prioridad de alerta</h2>
        ${PRIO.map(([k, c]) => barra(k, cnt('prior_ref', k), l.length, c)).join('')}
        <p class="note">Cruza la exposición con la lluvia pronosticada para enero y febrero de 2027 (INAMHI). «Vigilancia por lluvia»: UA sin amenaza media o superior identificada, pero con 400 mm o más; verificar en sitio la UA y sus vías de acceso.</p>
      </section>
      <section class="card">
        <h2 data-ayuda="refe"><span class="dot"></span>UA por amenaza referencial ${ayuda('refe')}</h2>
        <p class="sub">Inundaciones</p>
        ${barra('Alta', cnt('ame_inu', 'Alta'), l.length, ci.Alta)}
        ${barra('Media', cnt('ame_inu', 'Media'), l.length, ci.Media)}
        ${barra('Baja', cnt('ame_inu', 'Baja'), l.length, ci.Baja)}
        ${barra('Sin suscept.', cnt('ame_inu', 'Sin susceptibilidad'), l.length, '#cfd8e3')}
        ${barra('No aplicable', cnt('ame_inu', 'No aplicable'), l.length, '#8a8fa3')}
        ${barra('Sin información', cnt('ame_inu', 'Sin información'), l.length, '#b9bdca')}
        <p class="sub" style="margin-top:10px">Movimientos en masa</p>
        ${barra('Muy alta', cnt('ame_mm', 'Muy Alta'), l.length, cm['Muy Alta'])}
        ${barra('Alta', cnt('ame_mm', 'Alta'), l.length, cm.Alta)}
        ${barra('Media', cnt('ame_mm', 'Media'), l.length, cm.Media)}
        ${barra('Baja', cnt('ame_mm', 'Baja'), l.length, cm.Baja)}
        ${barra('Sin suscept.', cnt('ame_mm', 'Sin susceptibilidad'), l.length, '#cfd8e3')}
        ${barra('Sin información', cnt('ame_mm', 'Sin información'), l.length, '#b9bdca')}
        <p class="sub" style="margin-top:10px">Multiamenaza referencial (inundaciones o mov. en masa)</p>
        ${barra('Expuestas', ex.length, l.length, CONFIG.capas.coropletas.rampas.multi[3])}
        <p class="note">Con la susceptibilidad oficial son ${fmt(sus)}; la recurrencia de eventos agrega ${fmt(ex.length - sus)}. «No aplicable»: la capa oficial no clasifica las áreas pobladas; no significa que estén libres de inundación.</p>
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
