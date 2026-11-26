# ESTADO — 26.11 APP CONTEO STOCK

## Para qué sirve

App web para celular (y compu) para **contar stock en un depósito**. Cada operario carga: usuario, ubicación (sector / columna / fila / I-C-D), código del artículo, cantidad y fotos. Todo se guarda online en Supabase y se ve al instante entre 4 o 5 celulares. Al final se baja un Excel con las fotos adentro y se comparte por WhatsApp.

Dos pantallas:

1. **CARGA** — se registra el conteo.
2. **VER** — se revisa, se busca, se edita y se borra. En compu se ve como tabla.

## Cómo está armado

- **Frontend:** Vite + React 18 + TypeScript + CSS plano. Sin librería de componentes.
- **Datos:** Supabase (Postgres + Storage + Realtime). Proyecto `uwsrekhbcpccutipuwiz`.
- **Hosting:** Cloudflare Pages (todavía no configurado).
- **Repo:** https://github.com/garciajesusraul/26.11.24-APP-CONTEO-STOCK (privado).
- **Excel:** ExcelJS en el navegador, con fotos embebidas; se comparte con `navigator.share`.

### Archivos del proyecto

| Archivo | Qué es |
|---|---|
| `01-ESPECIFICACION.md` | El plano completo. Fuente de verdad para el constructor. |
| `02-PROMPT-CONSTRUCTOR.md` | El mensaje que se le pega a la IA que construye. |
| `03-CHECKLIST-REVISION.md` | Lista de control del arquitecto para revisar cada fase. |
| `04-supabase-schema.sql` | Esquema de la base. **Ya ejecutado en Supabase.** |
| `05-importar-catalogos.mjs` | Importador del catálogo y las sustituciones. **Ya ejecutado.** |
| `00-PASOS-PARA-VOS.md` | Manual simple para el dueño (Supabase, Cloudflare, celulares). |
| `26.11 App Conteo stock.png` | Bosquejo original de la pantalla de carga. |
| `prompt.txt` | Pedido original del dueño, textual. |

## Qué funciona hoy

- **Base de datos creada y verificada** en Supabase: `usuarios`, `articulos`, `sustituciones`, `registros`, `fotos`, bucket `fotos`, funciones `fn_guardar_conteo`, `fn_buscar_duplicado`, `fn_norm_codigo` y la secuencia `seq_articulo_vacio`.
- **Usuarios cargados:** Marco, Martín, Nicolás, Raúl.
- **Catálogo cargado:** 128.168 artículos con descripción. Verificado: `90915YZZD2` → `FILTRO ACEITE`.
- **Sustituciones cargadas:** 15.204 códigos (la planilla tenía 1.054 repetidos).
- **Probado:** `fn_norm_codigo('90915-yzzd2')` devuelve `90915YZZD2`.

**La app todavía no existe.** No hay código de frontend. Ese es el próximo paso.

## En qué quedó

Se cerró toda la planificación y se preparó la base. Falta que la IA constructora haga la app, fase por fase (son 7), y que el arquitecto revise cada fase con el checklist.

## Decisiones tomadas

1. **Dos pantallas**, sin router: un estado `pantalla: 'carga' | 'ver'`.
2. **Sin login.** Se elige el nombre de una lista. La clave pública de Supabase va en el frontend (es pública por diseño).
3. **La base no se borra nunca.** Se acumula todo; el Excel siempre exporta el histórico completo y exportar no borra nada. No existe botón de "cerrar el día".
4. **Catálogo y sustituciones se consultan solo en Supabase.** La app nunca llama a Google. La importación se hace una vez con `05-importar-catalogos.mjs`; no hay botón en la app.
5. **Obligatoriedad por sector:** A-D piden sector + columna (0-8) + fila (1-7) + cantidad. Sector E (Clips) pide sector + fila (1-12) + casillero (1-10) + cantidad, y no muestra I/C/D. Escobillas pide solo sector + cantidad, con columna y fila desactivadas (grises) e I/C/D activos.
6. **I/C/D es opcional** siempre.
7. **Código:** sin guiones, sin espacios si es alfanumérico, hasta 30 caracteres. Se permite espacio para artículos que son texto (`DISCOS DE FRENO GARAGE`). Comparación con el código sin espacios y sin tildes.
8. **Código vacío** → `ARTICULO VACIO 001`, 002, … Lo numera la secuencia `seq_articulo_vacio` en la base, no el frontend. Nunca se reinicia.
9. **Duplicado** → cartel con ubicación, usuario, fecha y fotos del existente; opción **sumar al registro existente** (no se crea un segundo registro). Queda rastro en la columna `sumas` (cantidad, usuario, fecha).
10. **Sustitución** → cartel ámbar "ARTÍCULO CON SUSTITUCIÓN — VERIFICAR EXCEL", no bloquea, marca `tiene_sustitucion = true`.
11. **SIG** mantiene usuario y ubicación, limpia código, cantidad, descripciones y fotos pendientes.
12. **Cantidad:** grilla 1-50 con botón "51 a 100" y teclado numérico para otro número. Flechas ±1. Mínimo 1.
13. **Teclado propio** alfanumérico (números arriba, A-Z abajo), alto, solo para el código. La descripción a mano usa el teclado del celular.
14. **Fotos:** comprimidas a 1280 px / JPEG 0.72 (menos de 300 KB), bucket público `fotos`, varias por artículo, se suman a las existentes.
15. **Botón GUARDAR con 3 estados:** normal, barra de progreso, `GUARDADO ✔` verde claro. Tocarlo de nuevo no guarda dos veces; si se agrega una foto después, actualiza ese mismo registro.
16. **VER** abre con los últimos 50 y `Cargar más`. Búsqueda en el servidor. Sin botones HOY/TODO.
17. **Responsive:** carga centrada en 520 px; VER es tabla en compu (≥900 px) y tarjetas en celular.
18. **Opciones (⚙):** exportar Excel con fotos, modo oscuro, 5 tamaños de letra.

## No tocar o descartado

- **No** hay botón de sincronizar catálogo en la app.
- **No** hay modo offline (la app avisa si no hay internet y no pierde lo cargado).
- **No** hay botón de vaciar / reiniciar / cerrar el día.
- **No** se agrega nada al SQL sin pedirlo.
- **No** se suben claves al repo: `.env.local` va en `.gitignore`.
- Descartado: guardar fotos en base64 en la base. Van a Storage.
- Descartado: los botones HOY / TODO (los pidió y después los sacó).

## Pendientes

1. Construir la app (7 fases del `01-ESPECIFICACION.md`).
2. Crear el proyecto en Cloudflare Pages y cargar las dos variables de entorno.
3. Probar en 2 celulares reales y en una PC.
4. Revisar cada fase con `03-CHECKLIST-REVISION.md`.
5. (Futuro) login real con PIN por operario. Hoy cualquiera con el link puede cargar y borrar.

## Cómo probarlo

**Base de datos (andando ya):**

```powershell
node 05-importar-catalogos.mjs   # re-importa el catálogo (opcional)
```

Consulta rápida por API (devuelve la descripción de un código):

```
https://uwsrekhbcpccutipuwiz.supabase.co/rest/v1/articulos?codigo_key=eq.90915YZZD2&select=*
```

**App (cuando exista):**

```powershell
cmd /c npm install
cmd /c npm run dev
cmd /c npm run build
```

> `npm` en esta compu está bloqueado por política de PowerShell: hay que usar `cmd /c npm ...`.

## Historial de sesiones

- **25/11/2026 · RAUL26** — Relevamiento del pedido (imagen del bosquejo + `prompt.txt`). Se definieron las 2 pantallas, la estructura del depósito por sector, el teclado propio, la grilla de cantidad y el flujo de duplicados. Se eligió Supabase online (no local) para que 4-5 operarios vean todo sincronizado.
- **25/11/2026 · RAUL26** — Se verificó el catálogo de Google: 128.168 filas, todas con código y descripción, sin duplicados ni guiones, UTF-8. Se verificó la hoja de sustituciones: 16.259 códigos en la columna A. Se verificó que la clave pública de Supabase autentica.
- **26/11/2026 · RAUL26** — Se escribió la planificación completa (versión 1.3): especificación, prompt del constructor, checklist de revisión, SQL y script de importación. Cambios de último momento: nada se borra nunca (se acumula), el catálogo se importa con script y no con botón, GUARDAR con barra de progreso y estado GUARDADO, VER con 50 + Cargar más y vista de tabla para compu.
- **26/11/2026 · RAUL26** — Se ejecutó el SQL en Supabase y se importó el catálogo: 128.168 artículos y 15.204 sustituciones (0 errores, 1m54s). Verificado `90915YZZD2` → `FILTRO ACEITE`. Se copiaron los 6 documentos a la carpeta del proyecto y se inicializó el repo Git.

## Última actualización

26/11/2026 · RAUL26
