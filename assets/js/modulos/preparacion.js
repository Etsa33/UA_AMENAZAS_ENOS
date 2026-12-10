// Módulo PREPARACIÓN: advertencia INAMHI (niveles + zona de crecida con tramado), alerta nacional y
// UA expuestas / no expuestas con su ubicación dentro de la advertencia.
// La Etapa 5 añade totales por servicio/modalidad y estado de las UA.
import { CONFIG, on, estado, cargar, esc, fmt, $ } from '../nucleo.js';
import { interruptor, conectarInterruptores, fechaHora } from '../capas.js';
import { UA, enTerritorio, suma } from '../ua.js';
import { nuevoVer, casillasPuntos, conectarPuntos, contarPuntos, pintarPuntos } from '../puntos.js';
import { FUENTE_DPA, FUENTE_BASE, NOTA_SRC, NOTA_ALERTA, alertaNacional, kpi, barra, pendiente } from './comun.js';

let ADV = null;
const ver = nuevoVer();
const c = () => CONFIG.capas.advertencia.colores;
export const URL_INAMHI = 'https://servicios.inamhi.gob.ec/alertas/';
export const botonInamhi = () =>
  `<a class="btn-ext" href="${URL_INAMHI}" target="_blank" rel="noopener noreferrer">Ver alertas vigentes del INAMHI ↗</a>`;

export default {
  id: 'prep',
  titulo: 'Preparación',
  fuentes: [
    ['Advertencia meteorológica', 'INAMHI, advertencia n.º 92 (lluvias, tormentas y viento). Alertas vigentes: servicios.inamhi.gob.ec/alertas.'],
    ['Estado de alerta', 'SNGR, alerta roja a nivel nacional.'],
    ['Unidades de Atención', 'MTDH – SIIMTDH, corte octubre 2026; exposición según la matriz UA_OCT2026_AMENAZAS.'],
    FUENTE_DPA, FUENTE_BASE,
  ],
  notas: [
    'La advertencia meteorológica es un pronóstico con vigencia definida; los niveles se representan con una transparencia del 40 % para permitir la lectura del mapa base.',
    'La zona de crecida (posible inundación) se representa con contorno celeste y tramado inclinado, sobre las demás capas.',
    'La ubicación de cada UA en la advertencia se determinó por punto en polígono con la capa original del INAMHI.',
    NOTA_ALERTA, NOTA_SRC,
  ],
  tarjetas: () => `
    <section class="card">
      <h2><span class="dot"></span>Advertencia INAMHI</h2>
      ${interruptor('advertencia', `background:linear-gradient(90deg,${c().Medio} 0 33%,${c().Alto} 33% 66%,${c()['Muy Alto']} 66%);opacity:.75`, true)}
      <p class="note" id="advVig"></p>
      ${botonInamhi()}
    </section>
    <section class="card">
      <h2><span class="dot"></span>Unidades de Atención</h2>
      ${casillasPuntos('Prep')}
    </section>
    <section class="card">
      <h2><span class="dot"></span>Servicio y modalidad</h2>
      ${pendiente('Totales por servicio y modalidad dentro de la advertencia y estado de las UA: se incorporan en la Etapa 5.')}
    </section>`,
  async iniciar(cont) {
    conectarInterruptores(cont);
    conectarPuntos('Prep', ver, () => this.actualizar());
    ADV = await cargar('advertencia');
    const p = ADV.features[0].properties;
    $('advVig').innerHTML = `Advertencia n.º <b>${esc(p.no)}</b><br>Válida desde <b>${esc(fechaHora(p.start))}</b> hasta <b>${esc(fechaHora(p.end))}</b>`;
    on('filtros', () => estado.modulo === 'prep' && this.actualizar());
  },
  salir() { pintarPuntos([], ver); },
  actualizar() {
    const l = UA.filter(enTerritorio);
    contarPuntos('Prep', l);
    pintarPuntos(l, ver);
    this.info(l);
  },
  info(l = UA.filter(enTerritorio)) {
    const p = ADV.features[0].properties;
    const en = (n) => l.filter((u) => u.adv_nivel === n);
    const dentro = l.filter((u) => u.adv_nivel !== '-');
    const exDentro = dentro.filter((u) => u.expuesta);
    const crec = l.filter((u) => u.adv_crecida === 'Sí');
    $('infoModulo').innerHTML = `${alertaNacional()}
      <section class="card">
        <h2><span class="dot"></span>Advertencia vigente</h2>
        <p class="note">INAMHI · Advertencia n.º <b>${esc(p.no)}</b> – ${esc(p.type)}<br>
        Desde ${esc(fechaHora(p.start))} hasta ${esc(fechaHora(p.end))}</p>
      </section>
      <div class="kpis">
        ${kpi(fmt(dentro.length), 'UA dentro de la advertencia')}
        ${kpi(fmt(exDentro.length), 'UA expuestas dentro de la advertencia', 'k2')}
        ${kpi(fmt(suma(exDentro, 'total')), 'Usuarios en UA expuestas dentro de la advertencia', 'k3')}
        ${kpi(fmt(crec.filter((u) => u.expuesta).length), 'UA expuestas en zona de crecida', 'k4')}
      </div>
      <section class="card">
        <h2><span class="dot"></span>UA por nivel de advertencia</h2>
        ${barra('Muy alto', en('Muy Alto').length, l.length, c()['Muy Alto'])}
        ${barra('Alto', en('Alto').length, l.length, c().Alto)}
        ${barra('Medio', en('Medio').length, l.length, c().Medio)}
        ${barra('Zona de crecida', crec.length, l.length, c().Crecida.contorno)}
        <p class="note">Total de UA en el territorio: ${fmt(l.length)}</p>
      </section>`;
  },
};
