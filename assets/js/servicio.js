// Filtro de servicio y modalidad (dependientes). Cada módulo tiene el suyo, en la misma tarjeta donde se encienden las UA.
import { estado, on, emitir, esc, $ } from './nucleo.js';
import { UA } from './ua.js';

const opciones = (campo, l) => [...new Set(l.map((u) => u[campo]))].sort((a, b) => a.localeCompare(b, 'es')).map((s) => `<option>${esc(s)}</option>`).join('');
const modalidades = (serv) => '<option value="">Todas</option>' + opciones('mod', UA.filter((u) => !serv || u.servicio === serv));

export const filtroServicio = (s = '') => `
  <label data-ayuda="serv">Servicio<select id="fServ${s}"><option value="">Todos</option>${opciones('servicio', UA)}</select></label>
  <label data-ayuda="moda">Modalidad<select id="fMod${s}">${modalidades('')}</select></label>`;

export function conectarServicio(modulo, s = '') {
  const fS = $(`fServ${s}`), fM = $(`fMod${s}`);
  const fijar = (serv) => { estado.serv = serv; estado.mod = ''; fS.value = serv; fM.innerHTML = modalidades(serv); };
  fS.onchange = () => { fijar(fS.value); emitir('filtros'); };
  fM.onchange = () => { estado.mod = fM.value; emitir('filtros'); };
  on('limpiar', () => estado.modulo === modulo && fijar(''));
}
