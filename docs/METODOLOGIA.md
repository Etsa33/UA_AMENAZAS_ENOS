# Metodología y criterios del geoportal

DGID – MTDH · diciembre 2026. Esta nota resume los criterios vigentes. Donde difiera de los informes de etapas anteriores, prevalece esta nota.

## 1. Sistema de referencia y tratamiento general

- Análisis espaciales en **WGS 84 / UTM 17 S (EPSG:32717)** con las geometrías originales sin simplificar.
- Visualización en **WGS 84 (EPSG:4326)**. Los límites y las zonas de susceptibilidad se simplifican solo para la web; los resultados numéricos no dependen de esa simplificación.
- Límites territoriales: MDG, Organización Territorial del Estado (17/07/2026). Las UA se cruzan con la parroquia por `cod_cc`, porque la capa del MDG contiene cabeceras cantonales y parroquias rurales, no parroquias urbanas.

## 2. Prevención: exposición de las Unidades de Atención

- **Universo:** 9.895 UA del SIIMTDH con georreferenciación validada, corte noviembre 2026. La matriz de origen contiene 9 códigos repetidos (19 filas), pendientes de revisión.
- **Exposición** (matriz UA_NOV26_AMENAZAS_1): una UA está expuesta si en un **radio de 200 m** tiene **amenaza referencial** media o alta de **inundaciones**, o media, alta o muy alta de **movimientos en masa**.
- **Amenaza referencial:** categoría más alta entre la susceptibilidad oficial (inundaciones: MAG, 2024, escala 1:25.000; movimientos en masa: SNGR, 2011) y la **recurrencia** de eventos de la SNGR (2017 al 28/12/2026). Un año calendario con eventos equivale a media; dos o más, a alta. La recurrencia nunca baja la categoría oficial. No calcula intensidad ni período de retorno.
- **Resultado:** 7.698 UA expuestas (inundaciones 3.420; movimientos en masa 5.973; 1.695 con ambas). Solo con la susceptibilidad oficial son 6.773; la recurrencia agrega 925.
- **No aplicable:** la capa de 2024 no clasifica áreas pobladas, cuerpos de agua, terrenos sin cobertura vegetal ni infraestructura. Son 5.158 UA; con la recurrencia, 1.295 tienen categoría media o alta y 3.863 siguen sin ella. No equivale a ausencia de amenaza.
- **Antecedentes de damnificados o fallecidos** (514 UA): son del entorno de 200 m y no significan que la UA o sus usuarios hayan sido los afectados. No cambian la categoría.
- **Prioridad:** muy alta 1.174; alta 2.122; vigilancia 4.402; vigilancia por lluvia 842 (UA sin amenaza media o superior identificada, pero con 400 mm o más; antes se llamaba «acceso»). Combina la exposición con la lluvia pronosticada para enero y febrero de 2027 (umbrales de 400 y 650 mm). En Galápagos, sin pronóstico, 10 UA expuestas quedan en vigilancia.
- **Cambio de capa (30/12/2026):** por disposición institucional se usa la capa de inundaciones vigente (MAG, 2024) en lugar de la de 2015. Las cifras anteriores (7.263 UA expuestas) no son comparables.
- Las zonas que se dibujan son solo las de susceptibilidad: una UA puede estar expuesta por la recurrencia aunque no tenga una zona de color cerca.
- La capa de movimientos en masa se publica como imagen (celda de 100 m) por su tamaño; la exposición se calculó con el vector original.
- Unidades de Atención agrupadas en círculos según la cercanía en pantalla; el aro indica la proporción de UA expuestas y no expuestas. Los números cambian con el acercamiento y no corresponden a un territorio.
- Coropletas (apagadas al inicio): amenaza referencial de inundaciones y de movimientos en masa, multiamenaza referencial y prioridad; no hay coropletas de susceptibilidad, que se ve solo como capa. Muestran el número de UA expuestas por provincia, cantón o parroquia, en tres categorías por cuantiles; en blanco, los territorios sin UA expuestas.
- Filtro desde el mapa: el clic elige la provincia, el cantón o la parroquia cuyo límite contiene ese punto (geometrías simplificadas del MDG).
- **Alojamientos vinculados al MTDH:** se identifican por el nombre del alojamiento (CNH, CDI/CIBV, centros gerontológicos, de discapacidad, MIES/MTDH): 77 de 2.852. No se publica su estado operativo, porque no está validado.

## 3. Preparación

- **Advertencia INAMHI n.º 95** (28/12/2026 16:00 – 01/01/2027 16:00): capa digital de la advertencia. El nivel crítico (17 cantones, que la capa trae sin nivel, y la isla Puná) y el nivel alto de Sevilla Don Bosco (cantón que falta en la capa) se tomaron del PDF oficial. Punto en polígono: crítico 647 UA, muy alto 4.553, alto 2.806, medio 1.889; en zona de crecida, 4.285.

## 4. Respuesta

### 4.0 Afectación territorial: capas visibles al entrar

Se muestra solo la inundación GFM. Los eventos SNGR con 10 o más familias damnificadas, los alojamientos activos y las UA se encienden con su casilla. Al elegir «Última semana», los eventos palpitan.

- **Alojamientos activos:** tabla «Alojamientos Temporales Abiertos» del SITREP 173 (29/12/2026, 15h09): 45 alojamientos, 845 familias y 2.546 personas. Es la fuente que indica el visor El Niño de Alertas Ecuador. El SITREP no publica coordenadas: 15 se ubicaron con la base de alojamientos calificados de la SNGR (mismo nombre y cantón) y 30 tienen **ubicación referencial**, en el centro poblado de su parroquia o recinto.
- **Cifras nacionales y provinciales:** SITREP. **Por cantón y parroquia:** matriz de eventos, que es menos reciente.

### 4.1 Eventos SNGR (desde el 29/08/2026)

Fuente: base de eventos peligrosos de la SNGR (Google Sheets), descargada con `02_eventos_sngr.py`. Los criterios siguen `Resumen_depuracion_eventos_SNGR.xlsx`:

1. **Inundaciones:** evento «Inundación».
2. **Movimientos en masa:** aluvión, avalancha, deslizamiento, hundimiento, reptación, socavamiento y subsidencia de origen hidrometeorológico (época lluviosa o lluvias en la causa o la descripción); caídas solo cuando la causa es la lluvia.
3. **Lluvias intensas y granizadas:** se asignan a la amenaza que menciona su descripción (puede ser a ambas).
4. **Duplicados:** misma fecha, parroquia, amenaza y sector; se conserva el de mayor impacto.
5. **Validación espacial:** el evento se dibuja como punto solo si su coordenada cae dentro de la parroquia declarada (MDG 2026; las parroquias urbanas se asignan a su cabecera cantonal). Todos los eventos se cuentan en los indicadores por su parroquia declarada.
6. **Última semana:** siete días hasta la fecha más reciente de la base. El «mayor impacto» ordena por personas afectadas y damnificadas.
7. No se publican descripciones ni acciones, porque son texto libre que puede contener datos personales.

Resultado al 28/12/2026: 3.350 eventos (2.372 de inundaciones y 978 de movimientos en masa); 2.829 con coordenada validada.

**En el mapa** solo constan los 268 eventos con **10 o más familias damnificadas** (248 inundaciones y 20 movimientos en masa; 236 tienen punto), agrupados por separado según la amenaza. Los totales por cantón y parroquia consideran todos los eventos. No se ofrece la descarga de eventos hasta consultar con la SNGR.

### 4.2 Cuerpos de agua en crecida

Son los nombres de ríos, esteros, quebradas y canales citados en la descripción de los eventos de inundación (extracción automática por patrón de texto). No se dibujan, porque no se dispone de la red hídrica completa a nivel nacional. Pueden aparecer variantes de escritura del mismo río.

### 4.3 Viviendas en zonas susceptibles

- **Insumo:** INEC, cartografía censal 2021, capa `viv_p` (5.578.282 puntos).
- **Depuración:** se retiraron 470.573 puntos que no son viviendas: equipamientos del Catálogo de Objetos Censales (templos, establecimientos educativos y de salud, campos deportivos, parques, casas comunales, etc.) y lotes vacíos. Quedan **5.107.525 viviendas** en parroquias.
- **Exposición:** vivienda (punto) dentro de susceptibilidad a inundaciones media o alta, o a movimientos en masa media, alta o muy alta, con las mismas capas del módulo Prevención. **Resultado:** 1.849.869 viviendas expuestas (36,2 %).
- **Diferencia con `resumen_viviendas_amenaza3`:** aquí no se aplica la recurrencia de eventos ni la capa MULTIAMENAZAS_EC.
- **Limitación:** un edificio multifamiliar cuenta como una vivienda y se incluyen viviendas desocupadas, por lo que las cifras son una aproximación. No se recomienda estimar población multiplicando por el tamaño promedio del hogar.

### 4.4 Acciones del MTDH

Brigadas, kits y bono de contingencia por provincia, del 29/08/2026 al 08/12/2026 (hoja «Provincias» de `MTDH_datos_riesgos`). Cada acción conserva su unidad y no se suman entre sí. No hay desagregación cantonal.

### 4.5 Inundación observada y El Niño

- **Copernicus GFM** (Sentinel-1): por provincia, la imagen más reciente que evaluó al menos el 1 % de su superficie: 29/12/2026 en las ocho provincias observadas. Las escenas consecutivas de una misma pasada se toman juntas. Se cuentan las UA con inundación **hasta 200 m** (88 UA, en su entorno) y **hasta 400 m** (220 UA, incluidas las anteriores), distancia en la que podría influir en la **accesibilidad**, es decir, en llegar a la UA. Es distancia en línea recta, no por carretera. **8.987 UA figuran «sin evaluar»**, por lo que ambos totales son mínimos. Hasta el 28/12/2026 se usaba un radio de 100 m. Puede confundir arrozales inundados con inundación.
- **CAF:** áreas afectadas por El Niño 1972-73, 1982-83 y 1997-98, como referencia histórica.

## 5. Descargas

Se generan en el navegador con los filtros activos (territorio, selección por polígono y filtros del módulo). Cada Excel incluye una hoja CRITERIOS con la fecha de generación, la fecha de corte, los filtros, las fuentes y las notas. Las hojas de UA y alojamientos incluyen latitud y longitud. El Excel de alojamientos temporales de Respuesta tiene las pestañas «Activos» y «Calificados»; la institución se identifica por el nombre del alojamiento, porque la base de la SNGR no trae ese dato, y debe verificarse.

### 5.1 Coropletas de Respuesta

Personas damnificadas (rosado) y afectadas (tomate) en 5 clases por cortes naturales (Jenks). En todas las coropletas, los territorios en cero o sin información van en blanco con transparencia.

## 6. Protección de datos

No se publican nombres ni teléfonos de responsables de alojamientos, el RUC de cooperantes, correos ni teléfonos de las UA, ni las descripciones de eventos. Los insumos de `00_fuentes` no se suben al repositorio.
