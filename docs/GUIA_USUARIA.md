# Guía paso a paso del geoportal

Esta guía no supone experiencia en programación. Cada comando indica **en qué carpeta** se ejecuta.

Carpetas de referencia en la computadora de trabajo:

| Nombre en esta guía | Ruta |
|---|---|
| **Carpeta del proyecto** | `C:\Users\ANAI\OneDrive\Desktop\EABG\01_procesos\03_geoportal` |
| **Carpeta del geoportal** (la que se publica) | `...\03_geoportal\GEOPORTAL_MTDH_UNIFICADO` |
| **Insumos** (no se modifican) | `...\03_geoportal\00_fuentes` |
| **Scripts de procesamiento** | `...\03_geoportal\02_procesamiento\geoportal_unificado` |

---

## 1. Abrir el proyecto en Visual Studio Code

1. Instale Visual Studio Code desde https://code.visualstudio.com (opciones por defecto).
2. Abra Visual Studio Code → menú **File / Archivo → Open Folder / Abrir carpeta…** → elija la **carpeta del geoportal** `GEOPORTAL_MTDH_UNIFICADO`.
3. A la izquierda verá `index.html`, `config`, `assets`, `data` y `docs`.
4. Para abrir una terminal dentro de VS Code: menú **Terminal → New Terminal**. Se abre PowerShell ubicado en la carpeta del geoportal.

### Dependencias

El geoportal **no necesita instalar paquetes** (no usa Node.js ni `npm`). Solo se requiere:

- **Python** para el servidor local de prueba. Ya está en la computadora (Anaconda). Para comprobarlo, en PowerShell:
  ```powershell
  python --version
  ```
  Si responde con una versión (por ejemplo `Python 3.12`), está listo. Si no, use la ruta completa: `C:\Users\ANAI\anaconda3\python.exe`.
- **Conexión a internet** (las librerías Leaflet y ExcelJS y los mapas base se cargan desde internet).

Para **regenerar los datos** se usa el entorno conda `geo` (sección 5).

## 2. Ejecutar el servidor local y abrir el geoportal

Los navegadores bloquean la lectura de datos si se abre `index.html` con doble clic, por eso se usa un servidor local.

1. En PowerShell, ubíquese en la **carpeta del proyecto** (la que contiene `GEOPORTAL_MTDH_UNIFICADO`):
   ```powershell
   cd "C:\Users\ANAI\OneDrive\Desktop\EABG\01_procesos\03_geoportal"
   ```
2. Inicie el servidor:
   ```powershell
   python -m http.server 8765 --bind 127.0.0.1
   ```
   Debe aparecer `Serving HTTP on 127.0.0.1 port 8765`. **No cierre esa ventana** mientras prueba.
3. En el navegador (Chrome o Edge), abra: **http://127.0.0.1:8765/GEOPORTAL_MTDH_UNIFICADO/**
4. Para detener el servidor: en la ventana de PowerShell presione `Ctrl + C`.

> Si aparece el error de puerto ocupado (`Address already in use`), cambie `8765` por otro número, por ejemplo `8790`, en el comando y en la dirección.

## 3. Revisar errores

1. Con el geoportal abierto, presione **F12** (herramientas de desarrollo).
2. Pestaña **Console / Consola**: los errores aparecen en rojo. Si no hay mensajes rojos, todo cargó bien.
3. Pestaña **Network / Red**: recargue con `Ctrl + Shift + R`; un archivo en rojo (código 404) significa que falta o que su nombre no coincide (revise mayúsculas y minúsculas).
4. Después de reemplazar archivos, recargue siempre con **`Ctrl + Shift + R`** para no ver una versión guardada en caché.

## 4. Publicar en GitHub Pages

El Geoportal se publica desde la rama `main` del repositorio `UA_AMENAZAS_ENOS`: https://etsa33.github.io/UA_AMENAZAS_ENOS/

1. Ejecute el control de datos personales: `python 06_control_datos_personales.py` (carpeta de scripts). Si informa hallazgos, no publique.
2. Entre al repositorio en GitHub → **Add file → Upload files**. Arrastre los archivos modificados, en la misma carpeta y con el mismo nombre, y presione **Commit changes**.
3. Espere de 1 a 3 minutos y recargue la página con `Ctrl + Shift + R`.

## 5. Actualizar capas y configuraciones sin rehacer el geoportal

### 5.1 Cambios de colores, opacidad o rutas

Edite `config/capas.json` en VS Code (o directamente en GitHub con el ícono del lápiz):

- `"opacidad"`: transparencia de cada capa (0 = transparente, 1 = opaca).
- `"colores"`: colores por categoría (formato `#RRGGBB`).
- `"url"`: archivo de datos de cada capa (dentro de `data/`).

Guarde, recargue con `Ctrl + Shift + R` y, si todo está bien, suba el archivo a GitHub.

### 5.2 Regenerar datos con los scripts

Los scripts están en `02_procesamiento\geoportal_unificado` (no se publican). Use el entorno `geo`: `C:\Users\ANAI\anaconda3\envs\geo\python.exe`.

| Para actualizar… | Script | Archivo que cambia |
|---|---|---|
| Unidades de Atención y advertencia INAMHI | `01_ua_noviembre.py` | `data/ua.json`, `data/advertencia_inamhi.geojson` |
| Amenaza referencial y prioridad de las UA (sin tocar advertencia ni GFM) | `08_amenaza_referencial.py` | `data/ua.json` |
| Eventos SNGR (se descargan solos) | `02_eventos_sngr.py` | `data/eventos_sngr.json` |
| SITREP y los cinco módulos de respuesta | `03_modulos_respuesta.py` | `data/sitrep.json`, `respuesta/` |
| Alojamientos activos (después del 03) | `04_alojamientos_activos.py` | `data/alojamientos_activos.json` |
| Inundación GFM (después del 01) | `05_gfm.py` | `data/gfm_inundacion.geojson`, `data/ua.json` |
| Control previo a publicar (siempre al final) | `06_control_datos_personales.py` | `data/ua.json` |

Las fechas de corte que se muestran en pantalla están en `assets/js/capas.js`, `puntos.js`, `descargas.js` y `modulos/*.js`.

Después de regenerar: pruebe localmente (sección 2), revise la consola (sección 3) y suba solo los archivos cambiados (sección 4.5).

## 6. Recomendaciones de seguridad

- No suba al repositorio archivos de `00_fuentes`, matrices con nombres o teléfonos de personas, ni documentos con usuarios y contraseñas.
- Antes de subir datos nuevos, verifique que no contengan nombres, cédulas, teléfonos ni correos de personas.
- El repositorio es público: todo lo que se sube puede ser visto y descargado por cualquier persona.
