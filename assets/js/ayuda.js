// Explicaciones breves de los conceptos: aparecen al pasar el cursor sobre la opción (o al tocar la «i» en el celular).
// Lo usan el Geoportal y los submódulos de Respuesta (respuesta/embebido.js).
const PRIO = [['#99150f', 'Muy alta', 'UA expuesta y 650 mm o más'], ['#e0503c', 'Alta', 'UA expuesta y de 400 a menos de 650 mm'],
  ['#f2a93b', 'Vigilancia', 'UA expuesta y menos de 400 mm'], ['#6f88ad', 'Vigilancia por lluvia', 'UA sin amenaza media o superior identificada, pero con 400 mm o más: verificar en sitio la UA y sus vías de acceso']];
const TXT = {
  inund: ['Amenaza referencial: inundaciones', `<p>UA con categoría media o alta a 200 m o menos, por cualquiera de estas dos fuentes:</p>
    <p><b>Susceptibilidad</b> oficial del terreno a inundarse (MAG, 2024).</p>
    <p><b>Recurrencia:</b> años con inundaciones registradas por la SNGR de 2017 a 2026. Un año es media; dos o más, alta.</p>`],
  movma: ['Amenaza referencial: movimientos en masa', `<p>UA con categoría media, alta o muy alta a 200 m o menos, por cualquiera de estas dos fuentes:</p>
    <p><b>Susceptibilidad</b> oficial del terreno a deslizamientos, derrumbes o flujos de lodo (SNGR, 2011).</p>
    <p><b>Recurrencia:</b> años con estos eventos registrados por la SNGR de 2017 a 2026. Un año es media; dos o más, alta.</p>`],
  sinund: ['Susceptibilidad a inundaciones', `<p>Qué tan propenso es un terreno a inundarse por sus características, como el relieve y el suelo.</p>
    <p>Indica <b>dónde</b> podría ocurrir, no <b>cuándo</b>.</p><p class="ay-n">No clasifica las áreas pobladas: donde no hay color puede haber inundación.</p>`],
  smovma: ['Susceptibilidad a movimientos en masa', `<p>Qué tan propenso es un terreno a deslizamientos, derrumbes o flujos de lodo, por ejemplo por su pendiente y su tipo de suelo y roca.</p>
    <p>Indica <b>dónde</b> podría ocurrir, no <b>cuándo</b>.</p>`],
  multi: ['Multiamenaza referencial', `<p>Reúne las dos amenazas referenciales: una UA entra aquí si está expuesta a <b>inundaciones</b>, a <b>movimientos en masa</b> o a ambas.</p>
    <p class="ay-n">Cada UA se cuenta una sola vez, aunque tenga las dos.</p>`],
  prio: ['Prioridad según la lluvia', `<p>Cruza la exposición de cada UA con la lluvia acumulada que el INAMHI pronostica para enero y febrero de 2027 (se toma el mes más lluvioso):</p>
    ${PRIO.map(([c, k, t]) => `<p class="ay-f"><i style="background:${c}"></i><span><b>${k}:</b> ${t}</span></p>`).join('')}
    <p class="ay-n">Sirve para ordenar la atención; no es un nivel de alerta oficial.</p>`],
  refe: ['Amenaza referencial', `<p>Junta dos fuentes, a 200 m o menos de cada UA, y toma la categoría más alta:</p>
    <p><b>Susceptibilidad:</b> la de las capas oficiales (MAG, 2024, y SNGR, 2011).</p>
    <p><b>Recurrencia:</b> años con eventos registrados por la SNGR de 2017 a 2026. Un año equivale a media; dos o más, a alta. Nunca baja la categoría oficial.</p>
    <p class="ay-n"><b>No aplicable:</b> áreas pobladas y otras que la capa de inundaciones no clasifica. No significa que estén libres de inundación.</p>`],
  terr: ['Filtros territoriales', `<p>Elija provincia, cantón y parroquia para ver solo ese territorio. También puede hacer clic en el mapa.</p>
    <p class="ay-n">El filtro vale solo para el mapa que está viendo; los demás conservan los suyos.</p>`],
  uas: ['Unidades de Atención (UA)', `<p>Lugares y servicios donde el MTDH atiende a la población, propios o con cooperantes.</p>
    <p>Aquí puede filtrarlas por servicio y modalidad, y mostrarlas u ocultarlas en el mapa.</p>`],
  serv: ['Servicio', '<p>Tipo de atención que brinda la UA. Al elegir un servicio, la lista de modalidades se ajusta a él.</p>'],
  moda: ['Modalidad', '<p>Forma en que se presta el servicio dentro de cada tipo de atención.</p>'],
  exp: ['UA expuestas', `<p>UA con amenaza referencial media o alta de <b>inundaciones</b>, o media, alta o muy alta de <b>movimientos en masa</b>, a 200 m o menos.</p>
    <p>La amenaza sale de la susceptibilidad oficial o de los eventos registrados de 2017 a 2026: vale la categoría más alta.</p>
    <p class="ay-n">Indica que podría verse afectada, no que ya lo esté.</p>`],
  noexp: ['UA no expuestas', `<p>UA sin susceptibilidad media o más, ni eventos registrados, a 200 m o menos.</p><p class="ay-n">No significa que no tengan riesgo: puede haber ciudades sin clasificar, eventos sin reportar u otras amenazas.</p>`],
  gfm: ['Inundación detectada por satélite', `<p>Zonas con agua de inundación que vio el radar del satélite Sentinel-1 (servicio europeo Copernicus GFM) en la fecha indicada. Es lo <b>observado</b>, no un pronóstico.</p>
    <p><b>Hasta 200 m</b> de una UA: inundación en su entorno. <b>Hasta 400 m</b>: podría dificultar el acceso.</p>
    <p class="ay-n">Donde no hay rojo puede haber inundación: el satélite no evalúa bien ciudades ni vegetación densa. También puede confundir arrozales con inundación.</p>`],
  enos: ['Afectación por El Niño (CAF)', `<p>Áreas afectadas en los eventos El Niño de 1972-73, 1982-83 y 1997-98, según la Corporación Andina de Fomento.</p>
    <p class="ay-n">Es una referencia histórica: no muestra la situación actual.</p>`],
  adv: ['Advertencia meteorológica', `<p>Aviso del INAMHI sobre lluvias y tormentas <b>pronosticadas</b> para unas fechas definidas. El color indica el nivel: medio, alto, muy alto o crítico, que es el mayor.</p>
    <p><b>Zona de crecida:</b> donde los ríos podrían crecer e inundar.</p><p class="ay-n">Vale solo durante su vigencia. Revise siempre la alerta vigente del INAMHI.</p>`],
  evt: ['Eventos con 10 o más familias damnificadas', `<p>Inundaciones y movimientos en masa que <b>ya ocurrieron</b>, registrados por la SNGR desde el 29/08/2026, fecha de la alerta roja nacional.</p>
    <p class="ay-n">Los eventos con menos familias no se dibujan, pero sí se cuentan en los totales.</p>`],
  aloj: ['Alojamientos temporales', `<p>Lugares para recibir por un tiempo a familias que deben salir de su vivienda.</p>
    <p><b>Calificados:</b> la SNGR los evaluó para ese uso; no significa que estén abiertos.</p>
    <p><b>Solo MTDH:</b> los vinculados al Ministerio, según su nombre. <b>Todos:</b> incluye los demás.</p>`],
  act: ['Alojamientos activos', `<p>Alojamientos <b>abiertos</b>, según el SITREP más reciente de la SNGR.</p><p class="ay-n">Ícono blanco: el SITREP no da la dirección exacta y el punto se ubica en la parroquia.</p>`],
  coro: ['Colorear los territorios', `<p>Pinta cada provincia, cantón o parroquia según cuántas UA expuestas tiene: a color más fuerte, más UA.</p><p class="ay-n">En blanco, los territorios sin UA expuestas.</p>`],
  susc: ['Capas de susceptibilidad', `<p>Muestran dónde el terreno es más propenso a inundarse o a deslizarse, según las capas oficiales. No incluyen los eventos registrados.</p>`],
  poli: ['Selección por polígono', '<p>Dibuje un área en el mapa para ver solo las UA y los totales que están dentro de ella.</p>'],
  desc: ['Descargas', '<p>Baje los datos en Excel, con coordenadas, o el mapa como imagen. Respetan los filtros que haya elegido.</p>'],
  base: ['Mapa base', '<p>Cambia el fondo del mapa: calles (OpenStreetMap), fondo oscuro o imagen de satélite. No cambia los datos.</p>'],
  // ---- submódulos de Respuesta ----
  centros: ['Centros de acopio', '<p>Puntos del MTDH que reciben, guardan y despachan las donaciones. El color indica si tienen bienes en stock.</p>'],
  bod: ['Bodegas', '<p>Lugares de almacenamiento informados por el MTDH. Se suman a los totales solo si marca esta opción.</p>'],
  dirp: ['Direcciones provinciales', '<p>Oficinas del MTDH en cada provincia. Se suman a los totales solo si marca esta opción.</p>'],
  tras: ['Traslados entre centros', `<p>Bienes enviados de un centro de acopio a otro. La flecha va del origen al destino.</p><p class="ay-n">No es una entrega a la población ni el recorrido por carretera.</p>`],
  stockt: ['Kits en stock por territorio', '<p>Pinta cada territorio según los kits que tienen guardados sus centros de acopio. En blanco, los que no tienen kits.</p><p class="ay-n">Puede incluir kits estimados: 1 por cada 6 artículos sueltos de alimentación y aseo.</p>'],
  dem: ['Personas damnificadas y afectadas', `<p>Pinta cada provincia según el número de personas que reporta el SITREP de la SNGR. Puede ver la suma o cada grupo por separado.</p><p class="ay-n">Son cantidades de personas, no tasas por habitante.</p>`],
  entr: ['Entregas efectivas', '<p>Kits que ya se entregaron a la población. Mientras más grande la esfera, más kits.</p><p class="ay-n">La esfera va al centro del territorio, no en el lugar de la entrega.</p>'],
  orig: ['Origen de los bienes', `<p><b>Asistencia complementaria MTDH:</b> stock comprometido (planificado para entregar) y bienes de SENAE.</p><p><b>Juntos ante el Fenómeno de El Niño:</b> kits disponibles por provincia.</p>`],
  comp: ['Stock comprometido', '<p>Cantidades que ya están planificadas para entregarse como ayuda humanitaria.</p>'],
  senae: ['SENAE', '<p>Bienes del Servicio Nacional de Aduana registrados por provincia: los que van en camión FedEx y los que no se transportan.</p>'],
  disp: ['Stock disponible', '<p>Kits que quedan por provincia: stock inicial, más ingresos, menos egresos.</p>'],
  desp: ['Despachos programados', '<p>Salidas de camiones FedEx desde las bodegas. La flecha va del punto de partida al de entrega.</p><p class="ay-n">El estado se calcula con las fechas programadas: la fuente no confirma la llegada.</p>'],
  bre: ['Mapa de brechas', `<p><b>Alertas de stock:</b> qué provincias necesitan adquirir kits, tienen suficientes o podrían redistribuir.</p><p><b>Cobertura potencial:</b> qué parte de los kits requeridos se cubriría con los disponibles.</p><p class="ay-n">Son umbrales referenciales de gestión.</p>`],
  ruta: ['Ruta óptima', '<p>Elija el origen y el destino: la ruta se abre en Google Maps, que la calcula con el tráfico del momento.</p>'],
  capas: ['Capas', '<p>Marque lo que quiere ver sobre el mapa. Cada color se puede encender o apagar por separado.</p>'],
};
export const ayuda = (k) => `<span class="ay-i" data-ay="${k}" role="button" tabindex="0" aria-label="Explicación: ${TXT[k][0]}">i</span>`;

let caja = null, fija = false, actual = null;
function mostrar(el, k) {
  if (!caja) { caja = document.createElement('div'); caja.className = 'ay-caja'; caja.setAttribute('role', 'tooltip'); document.body.appendChild(caja); }
  caja.innerHTML = `<h4>${TXT[k][0]}</h4>${TXT[k][1]}`; caja.classList.add('ver');
  const r = el.getBoundingClientRect(), pn = el.closest('.panel')?.getBoundingClientRect(), der = Math.max(r.right, pn?.right || 0), a = caja.offsetWidth, h = caja.offsetHeight, m = 10;
  const lado = der + m + a < innerWidth; // a la derecha del panel; si no cabe, debajo o encima
  const x = lado ? der + m : Math.max(m, Math.min(r.left, innerWidth - a - m));
  const y = lado ? r.top - 6 : r.bottom + h + m < innerHeight ? r.bottom + 6 : r.top - h - 6;
  caja.style.left = `${x}px`; caja.style.top = `${Math.max(m, Math.min(y, innerHeight - h - m))}px`;
}
let espera = 0;
const ocultar = () => { clearTimeout(espera); fija = false; caja?.classList.remove('ver'); };

// agrega la «i» a los títulos y a las opciones que tienen explicación
export function ponerAyudas(raiz = document) {
  raiz.querySelectorAll('h2[data-ayuda],.chk[data-ayuda],.capa-grupo[data-ayuda]>.chk').forEach((e) => {
    if (!e.querySelector('.ay-i')) e.insertAdjacentHTML('beforeend', ayuda(e.dataset.ayuda || e.parentElement.dataset.ayuda));
  });
}

export function iniciarAyuda() {
  ponerAyudas();
  const de = (e) => e.target.closest?.('[data-ayuda]');
  if (matchMedia('(hover:hover)').matches) {
    document.addEventListener('mouseover', (e) => { const el = de(e); if (el && el === actual && caja?.classList.contains('ver')) return;
      if (!fija) ocultar(); else if (!el) return;
      actual = el; if (el) espera = setTimeout(() => { fija = false; mostrar(el, el.dataset.ayuda); }, 180); });
    document.addEventListener('mouseleave', ocultar);
  }
  // la «i» abre la explicación sin activar la opción
  const abrir = (e) => {
    const i = e.target.closest?.('.ay-i');
    if (!i) { if (e.type === 'click' && !de(e)) ocultar(); return; }
    e.preventDefault(); e.stopPropagation();
    if (fija) { ocultar(); return; }
    mostrar(i.closest('[data-ayuda]') || i, i.dataset.ay); fija = true;
  };
  document.addEventListener('click', abrir, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') ocultar(); else if (e.key === 'Enter' && e.target.closest?.('.ay-i')) abrir(e); }, true);
  document.addEventListener('scroll', ocultar, true);
}
