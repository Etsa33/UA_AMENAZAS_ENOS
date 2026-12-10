// Módulo RESPUESTA: inundación observada (GFM), El Niño (CAF), enlace a alertas INAMHI y UA expuestas / no expuestas
// con su relación con la inundación observada. La Etapa 6 añade eventos SNGR, cuerpos de agua en crecida,
// estado de UA, kits y bonos, viviendas por parroquia y alojamientos.
import { on, estado, fmt, $ } from '../nucleo.js';
import { interruptor, conectarInterruptores, muestraEnos } from '../capas.js';
import { UA, enTerritorio, suma } from '../ua.js';
import { nuevoVer, casillasPuntos, conectarPuntos, contarPuntos, pintarPuntos } from '../puntos.js';
import { botonInamhi } from './preparacion.js';
import { FUENTE_DPA, FUENTE_BASE, NOTA_SRC, NOTA_ALERTA, alertaNacional, kpi, pendiente } from './comun.js';

const ver = nuevoVer();

export default {
  id: 'resp',
  titulo: 'Respuesta',
  fuentes: [
    ['Inundación observada', 'Copernicus Emergency Management Service – Global Flood Monitoring (GFM), Sentinel-1, 05/12/2026 (Manabí y Guayas).'],
    ['El Niño 1972, 1982 y 1997', 'Corporación Andina de Fomento (CAF).'],
    ['Estado de alerta', 'SNGR, alerta roja a nivel nacional.'],
    ['Unidades de Atención', 'MTDH – SIIMTDH, corte octubre 2026; exposición según la matriz UA_OCT2026_AMENAZAS.'],
    FUENTE_DPA, FUENTE_BASE,
  ],
  notas: [
    'La mancha de inundación GFM es un dato observado por satélite (radar Sentinel-1) para una fecha; puede omitir zonas urbanas o con vegetación densa. Para Esmeraldas no hubo detección útil.',
    'Una UA se considera en zona inundada cuando se ubica a menos de 100 m de la inundación observada GFM (mismo radio que el análisis de exposición).',
    'Las áreas afectadas por El Niño (CAF) son registros históricos de referencia.',
    NOTA_ALERTA, NOTA_SRC,
  ],
  tarjetas: () => `
    <section class="card">
      <h2><span class="dot"></span>Capas de referencia</h2>
      ${interruptor('gfm_manabi', 'background:#0b63ce;opacity:.75')}
      ${interruptor('gfm_guayas', 'background:#0b63ce;opacity:.75')}
      ${interruptor('enos_caf', muestraEnos())}
      ${botonInamhi()}
    </section>
    <section class="card">
      <h2><span class="dot"></span>Unidades de Atención</h2>
      ${casillasPuntos('Resp')}
    </section>
    <section class="card">
      <h2><span class="dot"></span>Eventos adversos</h2>
      ${pendiente('Eventos SNGR desde el 29/08/2026, última semana, cuerpos de agua en crecida, estado de UA, kits y bonos, viviendas y alojamientos: se incorporan en la Etapa 6.')}
    </section>`,
  iniciar(cont) {
    conectarInterruptores(cont);
    conectarPuntos('Resp', ver, () => this.actualizar());
    on('filtros', () => estado.modulo === 'resp' && this.actualizar());
  },
  salir() { pintarPuntos([], ver); },
  actualizar() {
    const l = UA.filter(enTerritorio);
    contarPuntos('Resp', l);
    pintarPuntos(l, ver);
    this.info(l);
  },
  info(l = UA.filter(enTerritorio)) {
    const gfm = l.filter((u) => u.gfm_inund === 'Sí');
    const exGfm = gfm.filter((u) => u.expuesta);
    $('infoModulo').innerHTML = `${alertaNacional()}
      <section class="card">
        <h2><span class="dot"></span>Inundación observada (GFM, 05/12/2026)</h2>
        <div class="kpis">
          ${kpi(fmt(gfm.length), 'UA en zona inundada (radio de 100 m)')}
          ${kpi(fmt(exGfm.length), 'UA expuestas en zona inundada', 'k2')}
          ${kpi(fmt(suma(gfm, 'total')), 'Usuarios en UA en zona inundada', 'k3')}
        </div>
        <p class="note">Cobertura GFM disponible: Manabí y Guayas.</p>
      </section>
      ${pendiente('Indicadores de eventos y personas afectadas y damnificadas: Etapa 6.')}`;
  },
};
