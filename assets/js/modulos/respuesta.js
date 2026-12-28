// Módulo RESPUESTA: eventos SNGR desde el 29/08/2026 (inundaciones y movimientos en masa, última semana),
// estado de atención de las UA, acciones del MTDH por provincia (brigadas, kits, bono), alojamientos,
// inundación observada (GFM), El Niño (CAF) y UA expuestas / no expuestas.
import { on, estado, cargar, cargando, esc, fmt, $ } from '../nucleo.js';
import { map, leyenda } from '../mapa.js';
import { interruptor, conectarInterruptores, muestraEnos } from '../capas.js';
import { UA, UA_META, enTerritorio, suma } from '../ua.js';
import { tarjetaDescargas, conectarDescargas, descargarExcel, COLS_UA, COLS_ALOJ, COLS_ACT, COLS_EV } from '../descargas.js';
import { casillasPuntos, conectarPuntos, contarPuntos, pintarPuntos, renderer } from '../puntos.js';
import { casillaAlojamientos, conectarAlojamientos, pintarAlojamientos, alojamientosFiltrados, modoAlojamientos } from '../alojamientos.js';
import { verEv, COL_EV, NOM_EV, cargarEventos, eventosFiltrados, eventosGraves, MIN_FAM, pintarEventos, fFecha } from '../eventos.js';
import { verAct, cargarActivos, activosFiltrados, pintarActivos } from '../activos.js';
import { haySeleccion } from '../seleccion.js';
import { irATerritorio, dpa } from '../interfaz.js';
import { botonInamhi, COL_ESTADO } from './preparacion.js';
import { FUENTE_DPA, FUENTE_BASE, NOTA_SRC, NOTA_ALERTA, alertaNacional, kpi, barra, franja } from './comun.js';

const ver = { exp: true, noexp: true, fino: true }; // UA visibles desde el inicio
const verEstado = { activo: false };
let SIT = null, ACC = null, EVD = null, VIV = null, grupoEst = null;

function pintarEstado(l, mostrar = true) {
  if (grupoEst) { map.removeLayer(grupoEst); grupoEst = null; }
  if (!mostrar || !verEstado.activo) { leyenda('estado_ua', null); return; }
  const af = l.filter((u) => u.estado_ua === 'Cerrada' || u.estado_ua === 'Suspendida');
  grupoEst = L.layerGroup(af.map((u) => L.circleMarker([u.lat, u.lon], { pane: 'puntos', renderer, radius: 6, color: '#fff', weight: 1.5,
    fillColor: COL_ESTADO[u.estado_ua], fillOpacity: 0.95 }).bindTooltip(`${esc(u.nombre)} · ${esc(u.estado_ua)}${u.atencion_ua ? ` (${esc(u.atencion_ua)})` : ''}`, { className: 'tt', direction: 'top' }))).addTo(map);
  leyenda('estado_ua', `<h4>Estado de atención (08/12/2026)</h4>${['Cerrada', 'Suspendida'].map((k) => `<div class="row"><span class="pt" style="background:${COL_ESTADO[k]};border:1.5px solid #fff;box-shadow:0 0 0 1px ${COL_ESTADO[k]}"></span>UA ${k.toLowerCase()}</div>`).join('')}`, 42);
}

const fila = (n, v, mx, col, attr = '') => `<div class="top-row"${attr}><span class="top-n" title="${esc(n)}">${esc(n)}</span><span class="top-v">${fmt(v)}</span><span class="tr"><span class="fl" style="width:${(100 * v) / (mx || 1)}%;background:${col}"></span></span></div>`;

export default {
  id: 'resp',
  titulo: 'Respuesta',
  fuentes: [
    ['Personas y viviendas afectadas', 'SNGR, informe de situación nacional (SITREP) más reciente, tabla «Detalle de afectaciones por provincias».'],
    ['Eventos peligrosos', 'SNGR, matriz de eventos peligrosos en línea (Google Sheets) compartida con el MTDH, eventos desde el 29/08/2026, fecha de la declaratoria de alerta roja nacional (Resolución SNGR-238-2026); depuración de inundaciones y movimientos en masa según los criterios de la DGID–MTDH (Resumen_depuracion_eventos_SNGR).'],
    ['Acciones del MTDH', 'MTDH, datos de riesgos del 29/08/2026 al 08/12/2026: Subsecretaría Territorial (análisis de alertas); kits del registro de entregas y del aplicativo ENOS; ayuda memoria del bono de contingencia.'],
    ['Estado de atención de las UA', 'MTDH, matriz «UA suspendidas y cerradas» (unidades CDI y CNH afectadas), respuesta al 08/12/2026.'],
    ['Cuerpos de agua en crecida', 'SNGR, base de eventos peligrosos: nombres de ríos, esteros, quebradas y canales citados en la descripción de los eventos de inundación.'],
    ['Viviendas', 'INEC, cartografía censal 2021 (capa viv_p), depurada según el Catálogo de Objetos Censales; susceptibilidad a inundaciones (MAG–CGINA/SGR, 2024) y a movimientos en masa (SNGR, 2011); parroquias 2026 del MDG.'],
    ['Alojamientos activos', 'SNGR, SITREP nacional más reciente, tabla «Alojamientos Temporales Abiertos»; es la fuente que indica el visor El Niño de Alertas Ecuador.'],
    ['Alojamientos calificados', 'SNGR, alojamientos temporales calificados.'],
    ['Inundación observada', 'Copernicus Emergency Management Service – Global Flood Monitoring (GFM), Sentinel-1: 27/12/2026; Santa Elena, 23/12/2026. Por provincia, la imagen más reciente que evaluó al menos el 1 % de su superficie.'],
    ['El Niño 1972, 1982 y 1997', 'Corporación Andina de Fomento (CAF).'],
    ['Unidades de Atención', 'MTDH – SIIMTDH, corte noviembre 2026; exposición según la matriz UA_NOV26_AMENAZAS.'],
    ['Estado de alerta', 'SNGR, alerta roja a nivel nacional.'],
    FUENTE_DPA, FUENTE_BASE,
  ],
  notas: [
    'Las cifras del SITREP y las de la matriz de eventos no coinciden: el SITREP incluye todos los eventos por lluvias y es más reciente; la matriz permite ver cada evento, cantón y parroquia, y aquí solo se toman inundaciones y movimientos en masa. Para reportar totales use el SITREP.',
    'El mapa, la lista de mayor impacto y el Excel de eventos incluyen solo eventos con 10 o más familias damnificadas. Los totales de la matriz por cantón y parroquia consideran todos los eventos, para no omitir personas fallecidas o afectadas en eventos menores.',
    'El SITREP no publica las coordenadas de los alojamientos activos. Se usan las de la base de alojamientos calificados de la SNGR cuando coinciden el nombre y el cantón; en los demás casos el punto se ubica en el centro poblado de la parroquia y se indica como ubicación referencial.',
    'Eventos incluidos: inundaciones; movimientos en masa de origen hidrometeorológico (deslizamiento, aluvión, hundimiento, socavamiento, caídas por lluvias, entre otros); y lluvias intensas o granizadas cuya descripción menciona inundación o movimiento en masa. Se eliminan duplicados (misma fecha, parroquia, amenaza y sector).',
    'Un evento se dibuja como punto solo si su coordenada se ubica dentro de la parroquia declarada (MDG 2026; las parroquias urbanas se asignan a su cabecera cantonal). Los eventos sin coordenada válida se cuentan en los indicadores por su parroquia declarada, pero no se dibujan ni entran en la selección por polígono.',
    '«Última semana»: siete días hasta la fecha más reciente registrada en la base. Los eventos de mayor impacto se ordenan por el número de personas afectadas y damnificadas.',
    'No se publican las descripciones ni las acciones de los eventos, por ser texto libre que puede contener datos personales.',
    'Los cuerpos de agua en crecida se identifican por su nombre en la descripción de los eventos de inundación; no se dispone de la red hídrica completa a nivel nacional para dibujarlos.',
    'Viviendas: puntos de vivienda de la cartografía censal 2021 del INEC, sin lotes vacíos ni equipamientos (templos, escuelas, establecimientos de salud, campos deportivos y similares). Un edificio multifamiliar cuenta como una vivienda y se incluyen viviendas desocupadas, por lo que las cifras son una aproximación. Vivienda expuesta: ubicada en susceptibilidad media o alta a inundaciones, o media, alta o muy alta a movimientos en masa. No se aplica la recurrencia de eventos.',
    'Las acciones del MTDH (brigadas, kits y bono) se reportan por provincia; cada acción conserva su unidad y no se suman entre sí.',
    'La mancha de inundación GFM es un dato observado por satélite (radar Sentinel-1) para una fecha; puede omitir zonas urbanas o con vegetación densa. No detecta deslizamientos y puede confundir arrozales inundados con inundación. Una UA se considera en zona inundada cuando se ubica a menos de 100 m de esa mancha; «Sin evaluar» indica que el satélite no pudo evaluar su ubicación.',
    'Las áreas afectadas por El Niño (CAF) son registros históricos de referencia.',
    NOTA_ALERTA, NOTA_SRC,
  ],
  tarjetas: () => `
    <section class="card">
      <h2><span class="dot"></span>Unidades de Atención</h2>
      <label class="chk"><input type="checkbox" id="estOn"><span class="pt" style="background:${COL_ESTADO.Cerrada}"></span>UA cerradas y suspendidas <b class="n" id="nEst"></b></label>
      ${casillasPuntos('Resp', true)}
    </section>
    <section class="card">
      <h2><span class="dot"></span>Alojamientos temporales</h2>
      <label class="chk"><input type="checkbox" id="actOn" checked><span class="act mini"></span>Alojamientos activos <b class="n" id="nAct"></b></label>
      <p class="note" id="actNota"></p>
      ${casillaAlojamientos('Resp', 'Alojamientos calificados')}
    </section>
    <section class="card">
      <h2><span class="dot"></span>Inundación y referencias</h2>
      ${interruptor('gfm', 'background:#E0101A;opacity:.85', true)}
      ${interruptor('enos_caf', muestraEnos())}
      ${botonInamhi()}
    </section>
    <section class="card">
      <h2><span class="dot"></span>Eventos con 10 o más familias damnificadas</h2>
      <label class="chk switch"><input type="checkbox" id="evOn"> Mostrar eventos en el mapa</label>
      <label class="chk"><input type="checkbox" id="evI" checked><span class="pt" style="background:${COL_EV.I}"></span>Inundaciones <b class="n" id="nEvI"></b></label>
      <label class="chk"><input type="checkbox" id="evM" checked><span class="pt" style="background:${COL_EV.M}"></span>Movimientos en masa <b class="n" id="nEvM"></b></label>
      <div class="seg-mini" id="evPer" style="margin-left:0"><button type="button" data-p="todo" class="active">Todo el período</button><button type="button" data-p="ult">Última semana</button></div>
      <p class="note" id="evNota"></p>
    </section>
    ${tarjetaDescargas([
      { id: 'dRespEv', txt: 'Eventos (10 o más familias)', tipo: 'xlsx' },
      { id: 'dRespUA', txt: 'Unidades de Atención', tipo: 'xlsx' },
      { id: 'dRespAct', txt: 'Alojamientos activos', tipo: 'xlsx' },
      { id: 'dRespAloj', txt: 'Alojamientos calificados', tipo: 'xlsx' },
    ], 'Con selección por polígono solo se incluyen eventos con coordenada validada.')}`,
  async iniciar(cont) {
    conectarInterruptores(cont);
    conectarPuntos('Resp', ver, () => this.actualizar());
    conectarAlojamientos(() => this.actualizar(), 'Resp');
    const upd = () => this.actualizar();
    $('actOn').onchange = (e) => { verAct.activo = e.target.checked; upd(); };
    $('evOn').onchange = (e) => { verEv.activo = e.target.checked; upd(); };
    $('evI').onchange = (e) => { verEv.I = e.target.checked; upd(); };
    $('evM').onchange = (e) => { verEv.M = e.target.checked; upd(); };
    $('estOn').onchange = (e) => { verEstado.activo = e.target.checked; upd(); };
    cont.querySelectorAll('#evPer button').forEach((b) => (b.onclick = () => {
      verEv.periodo = b.dataset.p;
      cont.querySelectorAll('#evPer button').forEach((x) => x.classList.toggle('active', x === b));
      upd();
    }));
    on('filtros', () => estado.modulo === 'resp' && this.actualizar());
    on('limpiar', () => {
      verEv.I = verEv.M = true; verEv.periodo = 'todo';
      $('evI').checked = $('evM').checked = true;
      cont.querySelectorAll('#evPer button').forEach((x) => x.classList.toggle('active', x.dataset.p === 'todo'));
      if (estado.modulo === 'resp') this.actualizar();
    });
    const critEv = () => [['Eventos incluidos', `Con ${MIN_FAM} o más familias damnificadas`], ['Amenazas', ['I', 'M'].filter((k) => verEv[k]).map((k) => NOM_EV[k]).join(' y ') || 'Ninguna'],
      ['Período', verEv.periodo === 'todo' ? `Del ${fFecha(EVD.desde)} al ${fFecha(EVD.hasta)}` : `Última semana (siete días hasta el ${fFecha(EVD.hasta)})`],
      ['Descarga de la base SNGR', EVD.descarga]];
    conectarDescargas({
      dRespEv: async () => { await this.entrar(); const ev = eventosGraves(eventosFiltrados()); return descargarExcel({ base: 'eventos_sngr', titulo: 'Eventos peligrosos SNGR: inundaciones y movimientos en masa', criterios: critEv(), fuentes: this.fuentes, notas: this.notas, hojas: [{ nombre: 'Eventos', columnas: COLS_EV, filas: ev }] }); },
      dRespUA: () => descargarExcel({ base: 'UA_respuesta', titulo: 'Unidades de Atención: estado de atención, exposición e inundación observada', criterios: [['Corte de UA', UA_META.corte], ['Estado de atención', 'Reportado al 08/12/2026 (CDI y CNH)']], fuentes: this.fuentes, notas: this.notas, hojas: [{ nombre: 'UA', columnas: COLS_UA, filas: UA.filter(enTerritorio) }] }),
      dRespAct: async () => { const A = await cargarActivos(); return descargarExcel({ base: 'alojamientos_activos', titulo: 'Alojamientos temporales activos', criterios: [['Fuente', `SNGR, SITREP ${A.sitrep}, ${fFecha(A.fecha)}, ${A.hora}`], ['Ubicación', 'Referencial: el SITREP no publica coordenadas y el punto está en el centro poblado de la parroquia']], fuentes: this.fuentes, hojas: [{ nombre: 'Alojamientos activos', columnas: COLS_ACT, filas: activosFiltrados() }] }); },
      dRespAloj: async () => descargarExcel({ base: 'alojamientos_temporales', titulo: 'Alojamientos temporales', criterios: [['Alojamientos', modoAlojamientos('Resp')]], fuentes: this.fuentes, hojas: [{ nombre: 'Alojamientos', columnas: COLS_ALOJ, filas: await alojamientosFiltrados('Resp') }] }),
    });
  },
  async entrar() {
    if (EVD && ACC) return;
    cargando(true, 'Cargando eventos y acciones…');
    try { [SIT, EVD, ACC, VIV] = await Promise.all([cargar('data/sitrep.json'), cargarEventos(), cargar('acciones'), cargar('viviendas').catch(() => null), cargarActivos()]); } finally { cargando(false); }
    $('evNota').innerHTML = `Matriz SNGR, del ${esc(fFecha(EVD.desde))} (alerta roja nacional) al ${esc(fFecha(EVD.hasta))}. Los círculos agrupan eventos: haga clic para acercarse. Solo se dibujan los que tienen coordenada válida.`;
    const A = await cargarActivos();
    $('actNota').innerHTML = `SNGR, SITREP ${esc(A.sitrep)} (${esc(fFecha(A.fecha))}). Ícono blanco: ubicación referencial en la parroquia (${A.alojamientos.filter((a) => !a.ubic.startsWith('Confirmada')).length} de ${A.alojamientos.length}).`;
    if (estado.modulo === 'resp') this.actualizar();
  },
  salir() { pintarPuntos([], ver); pintarEventos([], false); pintarEstado([], false); pintarActivos(false); pintarAlojamientos(false, 'Resp'); },
  actualizar() {
    const l = UA.filter(enTerritorio);
    contarPuntos('Resp', l);
    pintarPuntos(l, ver);
    pintarEstado(l);
    $('nEst').textContent = fmt(l.filter((u) => u.estado_ua === 'Cerrada' || u.estado_ua === 'Suspendida').length);
    this.aloj = pintarAlojamientos(true, 'Resp');
    pintarActivos();
    $('nAct').textContent = fmt(activosFiltrados().length);
    if (!EVD) { this.info(l, []); return; }
    const ev = eventosFiltrados();
    pintarEventos(ev);
    const per = eventosGraves(EVD.eventos).filter((e) => (verEv.periodo === 'todo' || e.ult) && (!estado.prov || (e.cod_cc || '').startsWith(estado.prov))
      && (!estado.can || (e.cod_cc || '').startsWith(estado.can)) && (!estado.par || e.cod_cc === estado.par));
    $('nEvI').textContent = fmt(per.filter((e) => e.am === 'I').length);
    $('nEvM').textContent = fmt(per.filter((e) => e.am === 'M').length);
    this.info(l, ev);
  },
  // cuerpos de agua citados en los eventos de inundación filtrados
  cuerpos(ev) {
    const c = {};
    ev.forEach((e) => (e.ca || []).forEach((n) => { (c[n] ||= { n: 0, par: new Set() }).n++; c[n].par.add(e.par); }));
    const t = Object.entries(c).sort((a, b) => b[1].n - a[1].n);
    if (!t.length) return '';
    const mx = t[0][1].n, max = 12;
    return `<section class="card">
      <h2><span class="dot"></span>Cuerpos de agua en crecida</h2>
      ${t.slice(0, max).map(([n, o]) => fila(n, o.n, mx, '#1E9FD8', ` title="${esc([...o.par].join(', '))}"`)).join('')}
      <p class="note">${t.length > max ? `${fmt(t.length)} cuerpos de agua citados; se muestran los ${max} con más eventos. ` : ''}Número de eventos de inundación que los mencionan. Pase el cursor para ver las parroquias.</p>
    </section>`;
  },
  // viviendas en zonas susceptibles (suma de parroquias del territorio filtrado)
  viviendas() {
    if (!VIV) return '';
    const p = estado.par || estado.can || estado.prov || '';
    const S = [0, 0, 0, 0, 0, 0, 0];
    Object.entries(VIV.parroquias).forEach(([k, x]) => { if (k.startsWith(p)) x.forEach((y, i) => (S[i] += y)); });
    const [tot, im, ia, mm, ma, mx, ex] = S;
    if (!tot) return '';
    const pct = (x) => `${((100 * x) / tot).toLocaleString('es-EC', { maximumFractionDigits: 1 })} %`;
    return `<section class="card">
      <h2><span class="dot"></span>Viviendas en zonas susceptibles</h2>
      <div class="kpis">${kpi(fmt(ex), 'Viviendas expuestas')}${kpi(pct(ex), 'De las viviendas del territorio', 'k2')}</div>
      ${barra('Inundaciones: alta', ia, tot, '#005CE6')}${barra('Inundaciones: media', im, tot, '#00C5FF')}
      ${barra('Mov. en masa: muy alta', mx, tot, '#730000')}${barra('Mov. en masa: alta', ma, tot, '#E60000')}${barra('Mov. en masa: media', mm, tot, '#E69800')}
      <p class="note">Total de viviendas: <b>${fmt(tot)}</b> (INEC, cartografía censal 2021). Aproximación: un edificio multifamiliar cuenta como una vivienda.</p>
    </section>`;
  },
  info(l, ev) {
    const s = (k) => ev.reduce((t, e) => t + (e[k] || 0), 0);
    const act = activosFiltrados();
    const gfm = l.filter((u) => u.gfm_inund === 'Sí');
    const est = (k) => l.filter((u) => u.estado_ua === k).length;
    // territorios con más eventos (nivel siguiente al filtro)
    const D = dpa(), nk = estado.can ? 'par' : estado.prov ? 'can' : 'prov', lon = { prov: 2, can: 4, par: 6 }[nk];
    const nombres = Object.fromEntries(D[nk].map((r) => [r[0], r[1]]));
    const t = {};
    ev.forEach((e) => { if (e.cod_cc) { const c = e.cod_cc.slice(0, lon); t[c] = (t[c] || 0) + 1; } });
    const top = Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const ult = eventosGraves(ev).filter((e) => e.ult).sort((a, b) => (b.af + b.dm) - (a.af + a.dm) || b.imp - a.imp).slice(0, 8);
    // acciones MTDH por provincia
    let acc = '';
    if (ACC) {
      const P = ACC.provincias, ks = estado.prov ? [estado.prov].filter((k) => P[k]) : Object.keys(P);
      const T = (c) => ks.reduce((x, k) => x + (P[k][c] || 0), 0);
      const usd = (v) => `USD ${fmt(Math.round(v))}`;
      acc = `<section class="card">
        <h2><span class="dot"></span>Acciones del MTDH${estado.prov ? '' : ' (nacional)'}</h2>
        ${ks.length ? `<div class="kpis">${kpi(fmt(T('kits')), 'Kits entregados')}${kpi(fmt(T('bono_nucleos')), 'Núcleos familiares con bono gestionado', 'k2')}
          ${kpi(usd(T('bono_monto')), 'Monto del bono gestionado', 'k3')}${kpi(fmt(T('brigadas')), 'Brigadas', 'k4')}</div>
          <p class="note">${esc(ACC.periodo)} · por provincia${estado.can ? ' (no se dispone de datos por cantón)' : ''}.</p>`
          : '<div class="empty">Sin acciones reportadas en esta provincia</div>'}
      </section>`;
    }
    // nivel nacional o provincial sin más filtros: cifras oficiales del SITREP; en el resto, la suma de la matriz de eventos
    const of = SIT && !estado.can && !estado.par && !haySeleccion() && verEv.I && verEv.M && verEv.periodo === 'todo';
    const so = (k) => Object.entries(SIT.prov).reduce((t, [c, r]) => t + (!estado.prov || c === estado.prov ? r[k] : 0), 0);
    const src = of ? `SITREP ${SIT.n}` : 'matriz SNGR';
    franja([[fmt(of ? so('eventos') : ev.length), `${of ? 'Eventos por lluvias' : 'Eventos'} (${src})`, 'alerta'], [fmt(of ? so('afectadas') : s('af')), `Personas afectadas (${src})`, 'gente'],
      [fmt(of ? so('damnificadas') : s('dm')), `Personas damnificadas (${src})`, 'gente'], [fmt(of ? so('fallecidas') : s('fa')), `Personas fallecidas (${src})`, 'gente'],
      [fmt(activosFiltrados().length), 'Alojamientos activos', 'casa'], [fmt(est('Cerrada') + est('Suspendida')), 'UA cerradas y suspendidas', 'casa'], [fmt(gfm.length), 'UA cerca de inundación (GFM)', 'agua']]);
    $('infoModulo').innerHTML = `${alertaNacional()}
      ${SIT && !estado.can && !estado.par ? `<section class="card">
        <h2><span class="dot"></span>Cifras oficiales: SITREP ${esc(SIT.n)}</h2>
        <div class="kpis">${kpi(fmt(so('fallecidas')), 'Personas fallecidas')}${kpi(fmt(so('heridas')), 'Personas heridas', 'k2')}${kpi(fmt(so('viviendas_afectadas')), 'Viviendas afectadas', 'k3')}${kpi(fmt(so('viviendas_destruidas')), 'Viviendas destruidas', 'k4')}</div>
        <p class="note">SNGR, del 29/08/2026 al ${esc(fFecha(SIT.fecha))}, ${esc(SIT.hora)}. Todos los eventos por lluvias.</p>
      </section>` : ''}
      <section class="card">
        <h2><span class="dot"></span>Alojamientos activos</h2>
        <div class="kpis">${kpi(fmt(act.length), 'Alojamientos activos')}${kpi(fmt(act.reduce((t, a) => t + a.fam, 0)), 'Familias alojadas', 'k2')}${kpi(fmt(act.reduce((t, a) => t + a.per, 0)), 'Personas alojadas', 'k3')}</div>
        ${[...act].sort((a, b) => b.fam - a.fam).slice(0, 6).map((a) => `<div class="top-row" data-ll="${a.lat},${a.lon}"><span class="top-n" title="${esc(a.nom)}">${esc(a.canton)} · ${esc(a.nom)}</span><span class="top-v">${fmt(a.fam)}</span></div>`).join('')}
        <p class="note">Valor: familias alojadas. Clic para ubicarlo.</p>
      </section>
      <section class="card">
        <h2><span class="dot"></span>Matriz de eventos SNGR ${verEv.periodo === 'todo' ? '' : '· última semana'}</h2>
        ${EVD ? `
        ${barra(NOM_EV.I, ev.filter((e) => e.am === 'I').length, ev.length, COL_EV.I)}
        ${barra(NOM_EV.M, ev.filter((e) => e.am === 'M').length, ev.length, COL_EV.M)}
        <p class="note">Inundaciones y movimientos en masa del ${esc(fFecha(EVD.desde))} al ${esc(fFecha(EVD.hasta))}.<br>Viviendas afectadas: <b>${fmt(s('va'))}</b> · destruidas: <b>${fmt(s('vd'))}</b> · personas albergadas: <b>${fmt(s('al'))}</b></p>` : '<p class="note">Cargando…</p>'}
      </section>
      ${ult.length ? `<section class="card">
        <h2><span class="dot"></span>Mayor impacto en la última semana</h2>
        ${ult.map((e) => `<div class="top-row"${e.lat != null ? ` data-ll="${e.lat},${e.lon}"` : ''}><span class="top-n" title="${esc(e.par)} (${esc(e.can)})">${esc(fFecha(e.f).slice(0, 5))} · ${esc(e.tipo)} · ${esc(e.par)}</span><span class="top-v">${fmt(e.af + e.dm)}</span></div>`).join('')}
        <p class="note">Eventos con 10 o más familias damnificadas. Valor: personas afectadas y damnificadas. Clic para ubicar el evento (si tiene coordenada válida).</p>
      </section>` : ''}
      ${top.length ? `<section class="card">
        <h2><span class="dot"></span>${{ prov: 'Provincias', can: 'Cantones', par: 'Parroquias' }[nk]} con más eventos</h2>
        ${top.map(([c, v]) => fila(nombres[c] || c, v, top[0][1], '#1565C0', ` data-c="${c}"`)).join('')}
      </section>` : ''}
      ${this.cuerpos(ev)}
      ${this.viviendas()}
      ${acc}
      <section class="card">
        <h2><span class="dot"></span>Unidades de Atención</h2>
        ${barra('Cerradas', est('Cerrada'), l.length, COL_ESTADO.Cerrada)}
        ${barra('Suspendidas', est('Suspendida'), l.length, COL_ESTADO.Suspendida)}
        <p class="note">Estado reportado al 08/12/2026 (CDI y CNH).</p>
        <div class="kpis" style="margin-top:8px">
          ${kpi(fmt(gfm.length), 'UA a menos de 100 m de inundación detectada (GFM)')}
          ${kpi(fmt(gfm.filter((u) => u.expuesta).length), 'UA expuestas en zona inundada', 'k2')}
          ${kpi(fmt(suma(gfm, 'total')), 'Usuarios en UA en zona inundada', 'k3')}
        </div>
        <p class="note">GFM: 27/12/2026; Santa Elena, 23/12/2026. UA que el satélite no pudo evaluar: <b>${fmt(l.filter((u) => u.gfm_inund === 'Sin evaluar').length)}</b> de ${fmt(l.length)}.</p>
      </section>
      ${this.aloj && this.aloj.total !== undefined ? `<section class="card">
        <h2><span class="dot"></span>Alojamientos calificados</h2>
        <div class="kpis">${kpi(fmt(this.aloj.total), 'Alojamientos visibles')}${kpi(fmt(this.aloj.mtdh), 'Vinculados al MTDH', 'k2')}${kpi(fmt(this.aloj.capPers), 'Capacidad (personas)', 'k3')}</div>
      </section>` : ''}`;
    $('infoModulo').querySelectorAll('.top-row[data-c]').forEach((r) => (r.onclick = () => irATerritorio(nk, r.dataset.c)));
    $('infoModulo').querySelectorAll('.top-row[data-ll]').forEach((r) => (r.onclick = () => {
      const [a, b] = r.dataset.ll.split(',').map(Number); map.flyTo([a, b], 13, { duration: 0.6 });
    }));
  },
};
