// Punto de entrada del geoportal. Todas las rutas son relativas: funciona en localhost y en
// https://<usuario>.github.io/<repositorio>/ sin cambios.
import { cargarConfig, cargando } from './nucleo.js';
import { iniciarMapa, iniciarDpa } from './mapa.js';
import { iniciarInterfaz } from './interfaz.js';
import { cargarUA } from './ua.js';
import { iniciarSeleccion } from './seleccion.js';
import { iniciarSubmodulos } from './submodulos.js';
import { iniciarTerritorio } from './territorio.js';
import prevencion from './modulos/prevencion.js';
import preparacion from './modulos/preparacion.js';
import respuesta from './modulos/respuesta.js';

(async () => {
  try {
    await cargarConfig();
    iniciarMapa();
    iniciarSeleccion();
    await Promise.all([iniciarDpa(), cargarUA()]);
    iniciarSubmodulos();
    await iniciarInterfaz({ prev: prevencion, prep: preparacion, resp: respuesta });
    iniciarTerritorio();
  } catch (e) {
    console.error(e);
    document.getElementById('loadingTxt').textContent = `No se pudieron cargar los datos: ${e.message}`;
    return;
  }
  cargando(false);
})();
