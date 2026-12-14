# Guía paso a paso del geoportal

Esta guía no supone experiencia en programación. Cada comando indica **en qué carpeta** se ejecuta.

Carpetas de referencia en la computadora de trabajo:

| Nombre en esta guía | Ruta |
|---|---|
| **Carpeta del proyecto** | `C:\Users\ANAI\OneDrive\Desktop\EABG\01_procesos\03_geoportal` |
| **Carpeta del geoportal** (la que se publica) | `...\03_geoportal\GEOPORTAL_MTDH` |
| **Insumos** (no se modifican) | `...\03_geoportal\00_fuentes` |
| **Scripts de procesamiento** | `...\03_geoportal\02_procesamiento\scripts` |

---

## 1. Abrir el proyecto en Visual Studio Code

1. Instale Visual Studio Code desde https://code.visualstudio.com (opciones por defecto).
2. Abra Visual Studio Code → menú **File / Archivo → Open Folder / Abrir carpeta…** → elija la **carpeta del geoportal** `GEOPORTAL_MTDH`.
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

1. En PowerShell, ubíquese en la **carpeta del proyecto** (la que contiene `GEOPORTAL_MTDH`):
   ```powershell
   cd "C:\Users\ANAI\OneDrive\Desktop\EABG\01_procesos\03_geoportal"
   ```
2. Inicie el servidor:
   ```powershell
   python -m http.server 8765 --bind 127.0.0.1
   ```
   Debe aparecer `Serving HTTP on 127.0.0.1 port 8765`. **No cierre esa ventana** mientras prueba.
3. En el navegador (Chrome o Edge), abra: **http://127.0.0.1:8765/GEOPORTAL_MTDH/**
4. Para detener el servidor: en la ventana de PowerShell presione `Ctrl + C`.

> Si aparece el error de puerto ocupado (`Address already in use`), cambie `8765` por otro número, por ejemplo `8790`, en el comando y en la dirección.

## 3. Revisar errores

1. Con el geoportal abierto, presione **F12** (herramientas de desarrollo).
2. Pestaña **Console / Consola**: los errores aparecen en rojo. Si no hay mensajes rojos, todo cargó bien.
3. Pestaña **Network / Red**: recargue con `Ctrl + Shift + R`; un archivo en rojo (código 404) significa que falta o que su nombre no coincide (revise mayúsculas y minúsculas).
4. Después de reemplazar archivos, recargue siempre con **`Ctrl + Shift + R`** para no ver una versión guardada en caché.

## 4. Publicar en GitHub Pages

La computadora no tiene Git instalado; el procedimiento usa la página web de GitHub, que no requiere instalar nada. (Alternativa: GitHub Desktop, https://desktop.github.com).

### 4.1 Crear el repositorio

1. Ingrese a https://github.com con su cuenta (`etsa33`).
2. Botón **New** (o **+ → New repository**).
3. **Repository name**: por ejemplo `GEOPORTAL_MTDH_RIESGOS`. **No use** el nombre del repositorio existente `UA_AMENAZAS_ENOS` (la versión 6 sigue publicada allí).
4. Marque **Public** (GitHub Pages gratuito requiere repositorio público).
5. No marque «Add a README» (el proyecto ya trae uno). Clic en **Create repository**.

### 4.2 Subir los archivos

1. En el repositorio nuevo, clic en **uploading an existing file** (o **Add file → Upload files**).
2. Abra en el Explorador de Windows la carpeta `GEOPORTAL_MTDH`, seleccione **todo su contenido** (`index.html`, `README.md`, `.nojekyll`, `.gitignore` y las carpetas `assets`, `config`, `data`, `docs`) y arrástrelo a la página. Se deben subir las carpetas con su estructura, **no** la carpeta `GEOPORTAL_MTDH` misma: `index.html` debe quedar en la raíz del repositorio.
   - Si el Explorador no muestra `.nojekyll` y `.gitignore`: menú **Ver → Mostrar → Elementos ocultos**.
   - La web de GitHub acepta hasta 100 archivos por carga y 25 MB por archivo. El proyecto tiene unos 45 archivos y el mayor pesa 8 MB, así que cabe en una sola carga. Si el navegador no sube carpetas, súbalas una por una creando cada carpeta.
3. Al final de la página escriba un mensaje (por ejemplo `Primera versión del geoportal`) y clic en **Commit changes**. Espere a que termine la carga.

### 4.3 Activar GitHub Pages

1. En el repositorio: **Settings → Pages** (menú izquierdo).
2. En **Build and deployment → Source** elija **Deploy from a branch**.
3. En **Branch** elija `main` y la carpeta `/ (root)`. Clic en **Save**.
4. Espere 1 a 3 minutos. Arriba aparecerá: *Your site is live at* `https://etsa33.github.io/GEOPORTAL_MTDH_RIESGOS/`.

### 4.4 Verificar la publicación

1. Abra la dirección publicada. Deben verse el encabezado, el mapa y los tres módulos.
2. Presione F12 → Consola y verifique que no haya errores en rojo.
3. Pruebe: filtrar una provincia, activar una capa, cambiar a Preparación y Respuesta, y una descarga en Excel.
4. Si ve una página 404, espere unos minutos más y confirme que `index.html` está en la raíz del repositorio (no dentro de una subcarpeta).
5. Para ver el avance de la publicación: pestaña **Actions** del repositorio.

### 4.5 Actualizar archivos publicados

**Add file → Upload files**, arrastre los archivos modificados (con el mismo nombre y en la misma carpeta) y **Commit changes**. GitHub los reemplaza y vuelve a publicar en 1 a 3 minutos. Para subir un archivo dentro de una carpeta, primero entre a esa carpeta en la página del repositorio.

## 5. Actualizar capas y configuraciones sin rehacer el geoportal

### 5.1 Cambios de colores, opacidad o rutas

Edite `config/capas.json` en VS Code (o directamente en GitHub con el ícono del lápiz):

- `"opacidad"`: transparencia de cada capa (0 = transparente, 1 = opaca).
- `"colores"`: colores por categoría (formato `#RRGGBB`).
- `"url"`: archivo de datos de cada capa (dentro de `data/`).

Guarde, recargue con `Ctrl + Shift + R` y, si todo está bien, suba el archivo a GitHub.

### 5.2 Regenerar datos con los scripts

Los scripts están en `02_procesamiento\scripts` (no se publican en GitHub). Antes de ejecutarlos, abra PowerShell y configure el entorno (siempre los cuatro comandos juntos):

```powershell
cd "C:\Users\ANAI\OneDrive\Desktop\EABG\01_procesos\03_geoportal\02_procesamiento\scripts"
$env:PROJ_LIB = "C:\Users\ANAI\anaconda3\envs\geo\Library\share\proj"
$env:PROJ_DATA = $env:PROJ_LIB
$py = "C:\Users\ANAI\anaconda3\envs\geo\python.exe"
```

Luego ejecute el script que corresponda, por ejemplo: `& $py 08_eventos_sngr.py`.

| Para actualizar… | Reemplace el insumo en `00_fuentes` y ejecute | Archivo que cambia en `data/` |
|---|---|---|
| Unidades de Atención (nuevo corte) | `01_exposicion_ua.py` → `03_matriz_excel_shp.py` → `04_capas_web.py` → `06_cruces_ua_preparacion_respuesta.py` | `ua_oct2026.json`, matriz Excel y shapefiles en `03_salidas` |
| Límites DPA (MDG) | `07_dpa_topologia.py` → `05_listas_dpa.py` | `dpa_*.geojson`, `dpa_lista.json` |
| Advertencia INAMHI, GFM, estado de UA | `04_capas_web.py` → `06_cruces_ua_preparacion_respuesta.py` | `advertencia_*.geojson`, `gfm_*.geojson`, `ua_oct2026.json` |
| Eventos SNGR (se descargan solos del Google Sheet) | `08_eventos_sngr.py` | `eventos_sngr.json` |
| Kits, bono y brigadas | `09_acciones_provincia.py` | `acciones_provincia.json` |
| Viviendas (≈ 10 minutos) | `10_viviendas_expuestas.py` | `viviendas_parroquia.json` |

Orden completo cuando cambian varios insumos: `01 → 03 → 04 → 07 → 05 → 06 → 08 → 09 → 10`.

Si cambia el **nombre** de un archivo de datos (por ejemplo, una nueva advertencia `advertencia_inamhi_93.geojson`), actualice su `"url"` en `config/capas.json`. Las fechas de corte que se muestran en pantalla y en las notas están en los módulos `assets/js/modulos/*.js` (textos como «08/12/2026»): búsquelas con `Ctrl + Shift + F` en VS Code y reemplácelas.

Después de regenerar: pruebe localmente (sección 2), revise la consola (sección 3) y suba solo los archivos cambiados (sección 4.5).

## 6. Recomendaciones de seguridad

- No suba al repositorio archivos de `00_fuentes`, matrices con nombres o teléfonos de personas, ni documentos con usuarios y contraseñas.
- Antes de subir datos nuevos, verifique que no contengan nombres, cédulas, teléfonos ni correos de personas.
- El repositorio es público: todo lo que se sube puede ser visto y descargado por cualquier persona.
