# 26.11 APP CONTEO STOCK — Especificación de construcción

**Versión:** 1.3 · **Fecha:** 26/11/2026
**Cambios 1.2:** los datos no se borran nunca (se acumula todo y el Excel siempre trae el histórico); catálogo y sustituciones se consultan solo en Supabase; el botón GUARDAR tiene barra de progreso y estado `GUARDADO ✔`.
**Cambios 1.3:** el catálogo se importa una vez con un script (la app ya arranca cargada, sin botón); VER abre con los últimos 50 y `Cargar más`, sin HOY/TODO; toda la app es responsive y la pantalla VER tiene vista de tabla para la compu.

**Rol de quien lee este documento:** constructor (albañil). El arquitecto ya decidió todo lo que está acá.
**Regla de oro:** lo que no está escrito en este documento **no se inventa**. Si falta un dato, se frena y se pregunta.

---

## 0. Objetivo

App web para celular que sirve para **contar stock en un depósito**. Varios operarios (4 o 5 a la vez, cada uno con su celular) cargan artículos con su ubicación, cantidad y fotos. Todo se guarda **online** en Supabase y se ve sincronizado al instante. Al final del día se baja un **Excel con las fotos adentro** y se comparte por WhatsApp.

Dos pantallas:

1. **CARGA** — se registra el conteo.
2. **VER** — se revisa, se busca, se edita y se borra lo cargado.

Más ventanas que se abren encima (no son pantallas nuevas): teclado alfanumérico, teclado numérico, grilla de cantidad, visor de fotos, aviso de duplicado, panel de opciones.

---

## 1. Datos verificados (no hace falta volver a averiguarlos)

### 1.1 Proyecto Supabase (ya existe y responde)

```
URL:            https://uwsrekhbcpccutipuwiz.supabase.co
Clave pública:  sb_publishable_g7X-YgQ5ft30MqJwM5MK8w_sIzwlsU2
```
Verificado: la clave autentica correctamente (responde error de tabla inexistente, no de permisos). **Las tablas todavía no existen**: hay que correr `04-supabase-schema.sql`.

> La clave `sb_publishable_...` va en el frontend y **es pública por diseño**. No es un secreto. Se usa como `anonKey` en `supabase-js`.

### 1.2 Catálogo de artículos (descripción automática)

```
https://docs.google.com/spreadsheets/d/e/2PACX-1vQlcaOSnbnWlY_UPLuJhNndBcPJACLqnGn2-DQzLP2FCexRxiwOWrl2pZ3BUk373ii14nl2mQYylzqq/pub?gid=1857939394&single=true&output=csv
```
- 128.168 filas. **Todas** tienen código y descripción. **Cero duplicados**, **cero guiones**.
- Encoding: **UTF-8 sin BOM** (fetch + `.text()` lo lee bien, no hay que hacer nada raro).
- Columnas: `ARTICULO`, `DESCRIPCION`, `2,00%`, `ENERO APROX`, `SIN IVA`. Solo se usan las dos primeras. Las demás traen `#REF!` y se ignoran.
- Ojo: los códigos vienen sin guión (`90915YZZD2`), las descripciones con tildes normales.
- Tamaño: 5,5 MB. **Nunca** se descarga en la pantalla de carga: se importa a Supabase una vez.

> **Regla firme:** la app **jamás** consulta Google en el momento de usar la app. El único momento en que se toca Google es cuando alguien aprieta "Sincronizar catálogos". Todo el resto del tiempo se consulta Supabase, que responde al instante.

### 1.3 Sustituciones (aviso "ARTICULO CON SUSTITUCION")

```
https://docs.google.com/spreadsheets/d/e/2PACX-1vR3B6gGC0VMGI7vluTQnCKwIfuAAx0ma1hYw36ZgWAVCCugL-gjRShmLFybO7lP220OvsbXd34laceR/pub?output=csv
```
- 16.259 códigos + 1 fila de encabezado (`OLD_SUBSTITUTION_PNO`).
- **Solo se usa la columna A.** La B (si existe) se ignora.
- La fila 1 es encabezado: se saltea.

### 1.4 Repositorio y equipo del operario

```
Repo GitHub (privado):  https://github.com/garciajesusraul/26.11.24-APP-CONTEO-STOCK.git
Node:                   v24.20.0
npm:                    11.19.0
```
**Windows + PowerShell:** los scripts `.ps1` de npm están bloqueados por política. Todo comando npm se corre así:

```
cmd /c npm install
cmd /c npm run build
cmd /c npm run dev
```
Git ya tiene credenciales configuradas (`manager`), usuario `garciajesusraul`. El push va a pedir login la primera vez (ventana del navegador).

---

## 2. Decisiones cerradas (no discutir, no "mejorar")

| Tema | Decisión |
|---|---|
| Tipo de app | Web app estática (SPA). Se abre desde el navegador del celular y se puede "Agregar a pantalla de inicio". |
| Framework | **Vite + React 18 + TypeScript** |
| Estilos | **CSS plano** con variables. Sin Tailwind, sin librería de componentes. |
| Backend | **Supabase** (Postgres + Storage + Realtime) |
| Catálogo | Se importa **una sola vez con un script**, antes de publicar la app. **La app no tiene botón de sincronizar.** Cuando el operario abre la app, ya está todo cargado. |
| Login | **No hay**. Se elige el nombre de una lista. |
| Fotos | Se comprimen en el celular y se suben a Storage (bucket `fotos`). |
| Hosting | **Cloudflare Pages**, conectado al repo (deploy automático al hacer push a `main`). |
| Export | **ExcelJS** en el navegador → `.xlsx` con fotos embebidas → `navigator.share` (WhatsApp). |
| Estado global | React Context + `useState`. Sin Redux, sin Zustand. |
| Router | **No**. Dos "pantallas" que se muestran con un estado `pantalla: 'carga' | 'ver'`. |
| Idioma | Todo en español rioplatense, sin tecnicismos en la interfaz. |
| Moneda / precios | No aplica. |
| Offline | **No hay modo offline**. Si no hay internet, se avisa y no se pierde lo cargado en pantalla. |
| Borrado masivo | **No existe.** Ningún botón borra registros en masa. La información se acumula para siempre. Exportar el Excel **no borra nada**. |

---

## 3. Estructura de archivos exigida

```
/
├─ index.html
├─ package.json
├─ vite.config.ts
├─ tsconfig.json
├─ .gitignore                  ← node_modules, dist, .env, .env.local
├─ .env.example                ← las 2 variables, con valores vacíos
├─ .env.local                  ← valores reales (NO se sube nunca)
├─ README.md                   ← cómo correrlo y cómo deployar
├─ ESTADO.md                   ← memoria del proyecto (lo mantiene el arquitecto)
├─ scripts/
│  └─ importar-catalogos.mjs   ← importa el catálogo a Supabase. Se corre 1 vez, no lo usa la app.
└─ src/
   ├─ main.tsx
   ├─ App.tsx                  ← elige pantalla, contexto global
   ├─ estilos.css              ← TODO el CSS
   ├─ lib/
   │  ├─ supabase.ts           ← cliente único
   │  ├─ tipos.ts              ← Registro, Foto, Usuario, Ubicacion
   │  ├─ texto.ts              ← normalizarCodigo(), claveCodigo(), ubicacionTexto()
   │  ├─ fotos.ts              ← comprimirImagen(), subirFoto(), borrarFoto()
   │  ├─ api.ts                ← todas las llamadas a Supabase
   │  ├─ exportar.ts           ← Excel + compartir
   │  └─ ajustes.ts            ← localStorage: usuario, tema, escala de letra
   ├─ pantallas/
   │  ├─ Carga.tsx
   │  └─ Ver.tsx
   └─ comp/
      ├─ Selector.tsx          ← desplegable reutilizable (sector, columna, fila, usuario)
      ├─ TecladoAlfa.tsx       ← teclado propio A-Z + 0-9 (alto, formato 9:16)
      ├─ TecladoNum.tsx        ← teclado propio solo números
      ├─ GrillaCantidad.tsx    ← grilla 1-50 / 51-100 a pantalla completa
      ├─ VisorFotos.tsx        ← cuadro de foto con ‹ › y contador
      ├─ Modal.tsx             ← cartel genérico reutilizable
      ├─ AvisoDuplicado.tsx
      ├─ PanelOpciones.tsx
      └─ EditorRegistro.tsx    ← edición desde VER
```

**Nada de subcarpetas extra. Nada de archivos "utils2", "helpers", "constants" sueltos.**

---

## 4. Base de datos

El archivo **`04-supabase-schema.sql`** es la verdad. Se pega completo en Supabase → SQL Editor → RUN.

### 4.1 Tablas

**`usuarios`** — `id`, `nombre` (unique), `creado_en`.
Semilla: Marco, Martín, Nicolás, Raúl.

**`articulos`** — catálogo. `codigo_key` (PK, sin espacios), `codigo`, `descripcion`, `actualizado_en`.

**`sustituciones`** — `codigo_key` (PK), `actualizado_en`.

**`registros`** — el corazón. Un renglón = un artículo contado en una ubicación.

| Columna | Tipo | Para qué |
|---|---|---|
| `id` | uuid | PK |
| `usuario` | text | quién lo cargó (obligatorio) |
| `codigo` | text | código normalizado. Si no había código: `ARTICULO VACIO 001` |
| `codigo_key` | text | código sin espacios. Para los vacíos: `VACIO:7` |
| `es_vacio` | boolean | true si se cargó sin código |
| `descripcion_auto` | text | la que trajo el catálogo |
| `descripcion_manual` | text | la que escribió el operario |
| `cantidad` | integer | total actual (inicial + sumas) |
| `cantidad_inicial` | integer | lo que se contó la primera vez |
| `sumas` | jsonb | `[{cantidad, usuario, fecha}]` — rastro de cada suma |
| `sector` | text | `A`,`B`,`C`,`D`,`E`,`ESCOBILLAS` |
| `columna` | smallint | 0..8 (sectores A-D). NULL en E y Escobillas |
| `fila` | smallint | 1..7 (A-D) · 1..12 (E) · NULL (Escobillas) |
| `casillero` | smallint | 1..10 (solo sector E) |
| `posicion` | text | `I`,`C`,`D` o NULL |
| `tiene_sustitucion` | boolean | el artículo está en la lista de sustituciones |
| `creado_en` | timestamptz | fecha y hora del alta |
| `actualizado_en` | timestamptz | última modificación |

**`fotos`** — `id`, `registro_id` (FK, borra en cascada), `storage_path`, `orden`, `creado_en`.
Camino del archivo: `fotos/{registro_id}/{timestamp}-{random}.jpg`.

### 4.2 Funciones RPC (ya escritas en el SQL — usar tal cual)

- **`fn_guardar_conteo(...)`** → guarda o suma. Es atómico: dos celulares al mismo tiempo no se pisan.
- **`fn_buscar_duplicado(codigo)`** → devuelve los registros existentes de ese código (0 o 1 normalmente).
- **`fn_norm_codigo(texto)`** → normaliza (mayúsculas, sin acentos, sin guiones, sin símbolos).
- **`seq_articulo_vacio`** → numerador de los "ARTICULO VACIO NNN". Nunca se reinicia.

### 4.3 Regla de negocio del guardado

1. El celular llama a `fn_buscar_duplicado(codigo)` cuando el código queda confirmado.
2. Si hay resultado → cartel de duplicado (ver 5.8).
3. Si el operario acepta sumar → `fn_guardar_conteo(..., p_sumar_a = <id existente>)`.
   **No se crea un registro nuevo.** La cantidad se suma y queda el rastro en `sumas`.
4. Si no hay duplicado → `fn_guardar_conteo(..., p_sumar_a = null)`.
5. Código vacío → el RPC le pone `ARTICULO VACIO NNN` solo. **El frontend no calcula números.**

---

## 5. Pantalla CARGA

### 5.1 Layout (vertical, un solo scroll corto, botones fijos abajo)

```
┌──────────────────────────────────────────────┐
│ 26.11 APP CONTEO STOCK                       │  header chico
├──────────────────────────────────────────────┤
│ ┌───────────────────────────┐   ┌─────────┐  │
│ │ Marco                  ▾  │   │    ⚙    │  │
│ └───────────────────────────┘   └─────────┘  │
│ ┌───────────────────────────┐   ┌─────────┐  │
│ │ SECTOR A               ▾  │   │         │  │
│ └───────────────────────────┘   │         │  │
│ ┌───────────────────────────┐   │ (FOTO)  │  │
│ │ COLUMNA 3             ▾   │   │  ‹ 1/3 ›│  │
│ └───────────────────────────┘   │         │  │
│ ┌──────────┐  ◀   ▶            │         │  │
│ │ FILA 5 ▾ │                   └─────────┘  │
│ └──────────┘                   ┌─────────┐  │
│ [ I ] [ C ] [ D ]              │SACAR FOTO│ │
│                                └─────────┘  │
├──────────────────────────────────────────────┤
│ ┌───────────────────────────┐  ┌─────────┐   │
│ │ 90915YZZD2                │  │ abc123  │   │
│ └───────────────────────────┘  └─────────┘   │
├──────────────────────────────────────────────┤
│                 CANTIDAD                     │
│            ◀     [  10  ]     ▶              │
├──────────────────────────────────────────────┤
│ FILTRO DE ACEITE              (automática)   │
├──────────────────────────────────────────────┤
│ (descripción a mano, opcional)               │
│                                              │
├──────────────────────────────────────────────┤
│ [  GUARDAR  ]   [  VER  ]   [  SIG  ]        │  fijo abajo
└──────────────────────────────────────────────┘
```

### 5.2 Desplegables

**Usuario** (`Selector`)
- Opciones: las de la tabla `usuarios` (orden alfabético) + **"+ Agregar usuario"** al final.
- Elegir "+ Agregar usuario" → cartel con campo de texto (teclado del celular) → guarda en la tabla → queda seleccionado.
- El usuario elegido se recuerda en `localStorage` para la próxima vez.
- A la derecha del selector va el botón **⚙ Opciones** (cuadrado, 56x56).

**Sector**
- Opciones fijas: `SECTOR A`, `SECTOR B`, `SECTOR C`, `SECTOR D`, `SECTOR E (CLIPS)`, `SECTOR ESCOBILLAS`.
- Se guarda como `A`..`E`, `ESCOBILLAS`.

**Columna / Casillero** (mismo control, cambia según sector)
- Sector A-D: etiqueta **COLUMNA**, opciones **0 a 8**.
- Sector E: la etiqueta pasa a **CASILLERO**, opciones **1 a 10**.
- Esto responde la duda: "no se usa el 0 al 8" significa que en el sector E ese desplegable **no ofrece 0..8**, ofrece 1..10.
- Escobillas: se ve en gris, desactivado, con texto `—`.

**Fila**
- Sector A-D: **1 a 7**.
- Sector E: **1 a 12**.
- Escobillas: desactivado, `—`.
- Las flechas ◀ ▶ bajan/suben de a uno dentro del rango del sector. En el mínimo no hace nada.
- El botón "FILA 5" también abre la lista.

**I / C / D**
- Tres botones tipo pastilla. Se toca uno y queda marcado. Se puede destildar tocando de nuevo.
- **Opcional siempre.** No se marca en rojo por faltar.
- Visible y activo en A-D y en Escobillas.
- En Escobillas es la única ubicación (junto al sector).
- En sector E se **ocultan** (ahí manda el casillero).

### 5.3 Obligatoriedad (esto es distinto por sector)

| Sector | Obligatorio | Desactivado |
|---|---|---|
| A, B, C, D | Sector, Columna, Fila, Cantidad | — |
| E (Clips) | Sector, Fila, Casillero, Cantidad | I/C/D ocultos |
| Escobillas | Sector, Cantidad | Columna y Fila |

- **Usuario** siempre obligatorio.
- **Código** NO es obligatorio (vacío = ARTICULO VACIO NNN).
- **Descripciones** NO son obligatorias.
- **Fotos** NO son obligatorias.

### 5.4 Validación al tocar GUARDAR

1. Revisar los obligatorios del sector actual.
2. Los que faltan:
   - el control se pinta con fondo `#FFE0E0` y borde `#E53935` (`clase .falta`),
   - se hace scroll al primero que falta,
   - se muestra un cartel: **"Faltan datos: Sector, Cantidad"** (lista de lo que falta).
3. La marca roja se saca sola en cuanto el campo se completa.
4. Si está todo → guarda.

### 5.5 Campo CÓDIGO

- Vacío al entrar. Placeholder gris: `Código`.
- **No acepta guiones**: si el operario escribe `-`, se ignora (no se muestra).
- Normalización en vivo: mayúsculas, sin acentos, sin símbolos; se permite **un** espacio simple entre palabras (para artículos que son texto tipo `DISCOS DE FRENO GARAGE`).
- Largo máximo: 30 caracteres.
- No editable con el teclado del celular: es `readOnly`. Al tocarlo (o al tocar **abc123**) se abre el **teclado propio**.
- Al cerrar el teclado (botón LISTO), el campo queda "confirmado" y dispara:
  1. búsqueda de descripción en el catálogo,
  2. búsqueda de duplicado,
  3. búsqueda de sustitución.

### 5.6 Teclado alfanumérico propio (`TecladoAlfa`)

- Se abre en una capa a pantalla completa, **más alto que ancho** (proporción ~9:16).
- Fila superior: números **1 2 3 4 5 6 7 8 9 0**.
- Debajo: **A B C D E F G H I J K L M N Ñ O P Q R S T U V W X Y Z** (7 filas de 4, o 6 de 5 según ancho).
- Abajo: `BORRAR` (borra el último), `ESPACIO`, `LIMPIAR`, y `LISTO` (verde, más ancho).
- Sin guiones, sin símbolos, sin punto.
- Muestra arriba, grande, lo que se está escribiendo.
- Al tocar LISTO cierra el teclado y vuelve a la pantalla de carga con el valor puesto.

### 5.7 Cantidad

- Vacía al entrar. Se muestra `—` en gris.
- Dos formas:
  - flechas **◀ ▶** que restan/suman 1. Mínimo 1, máximo 9999.
  - tocando el número se abre la **grilla a pantalla completa**.
- **Grilla:** fondo oscuro translúcido, números gigantes (mínimo 2rem), 5 columnas × 10 filas = **1 a 50**. Abajo un botón **"51 a 100"** que cambia la grilla a 51..100. Un botón **"Otro número"** abre el **teclado numérico propio** (`TecladoNum`), que es solo dígitos 0-9, BORRAR y LISTO.
- El número elegido se resalta y la grilla se cierra sola.
- Cantidad es obligatoria.

### 5.8 Duplicado

Cuando `fn_buscar_duplicado` devuelve algo, se abre un cartel (no se puede seguir sin decidir):

```
┌────────────────────────────────────────────┐
│  ⚠  ESTE ARTÍCULO YA ESTÁ CARGADO          │
├────────────────────────────────────────────┤
│  90915YZZD2                                │
│  FILTRO DE ACEITE                          │
│                                            │
│  Cantidad actual: 10                       │
│  Ubicación: SECTOR C · COL 3 · FILA 5 · I  │
│  Lo cargó: Marco                           │
│  Fecha: 26/11/2026 10:32                   │
│  Fotos: 2                                  │
├────────────────────────────────────────────┤
│  ¿Sumar 3 unidades al registro existente?  │
│                                            │
│  [   SUMAR 3   ]        [   CANCELAR   ]   │
└────────────────────────────────────────────┘
```

- **SUMAR**: llama al RPC con `p_sumar_a` y la cantidad cargada. Queda asentado en `sumas` (cantidad, usuario, fecha). Las fotos sacadas en esta carga se agregan al registro existente.
- **CANCELAR**: no guarda, deja la pantalla como está.
- Si el operario toca **GUARDAR** con un código duplicado, sale este mismo cartel (opción A elegida por el dueño: siempre sumar, no crear un segundo registro).
- Los `ARTICULO VACIO` nunca dan duplicado.

### 5.9 Sustitución

- Si el `codigo_key` está en la tabla `sustituciones`, se muestra un cartel:
  **"ARTÍCULO CON SUSTITUCIÓN — VERIFICAR EXCEL"** con botón `ENTENDIDO`.
- No bloquea: se puede seguir guardando.
- El registro se guarda con `tiene_sustitucion = true` (después se ve en VER y en el Excel).

### 5.10 Descripción automática

- Cuadro de solo lectura, fondo gris claro.
- Mientras busca: `Buscando…`.
- Si encuentra: la descripción del catálogo.
- Si no encuentra: queda vacío (no se inventa nada).
- Se guarda en el registro al tocar GUARDAR.
- Si el operario ya escribió una descripción a mano, **no se pisa**.

### 5.11 Descripción a mano

- `textarea`, opcional, 2 líneas visibles, crece hasta 4.
- Al tocarla se abre el **teclado normal del celular** (no el de la app).
- Largo máximo: 200 caracteres.
- Va con la ñ, tildes y todo lo que escriba.

### 5.12 Fotos

**Sacar:**
- Botón `SACAR FOTO` → `<input type="file" accept="image/*" capture="environment">` (abre la cámara directo en Android).
- Debajo del visor aparece `＋ Otra foto` mientras haya fotos pendientes.
- Cada foto se comprime al instante: lado mayor **1280 px**, JPEG calidad **0.72** (≈120-250 KB). Si queda > 400 KB, bajar calidad a 0.6.
- Las fotos quedan **pendientes en memoria** hasta tocar GUARDAR.

**Ver:**
- El cuadro `(FOTO)` muestra la primera. Adentro, abajo, `‹ 1/3 ›`.
- Sin fotos: el marco vacío con el ícono de cámara y el texto `Sin foto`.
- Tocar el marco abre el visor a pantalla completa (con swipe).

**Borrar:**
- En el visor, botón `🗑 Eliminar`. Pide confirmación.
- Si la foto ya estaba guardada, se borra de Storage y de la tabla `fotos`.
- Si era pendiente, solo se descarta.

**Agregar a las existentes:**
- Si el artículo ya tenía fotos (por duplicado o al editarlo), las nuevas **se suman** a las viejas, no las reemplazan.

### 5.13 Botones de abajo (fijos)

**GUARDAR**

Tiene **tres estados visuales**:

1. **Normal:** botón azul con el texto `GUARDAR`.
2. **Guardando:** el botón se desactiva, el texto pasa a `GUARDANDO…` y una **barra de progreso** recorre el ancho del botón de izquierda a derecha, de ida y vuelta, mientras dura la operación. Además una barra fina (4 px) aparece arriba de la barra de botones, para que se vea aunque el botón esté fuera de la vista. No se puede tocar dos veces.
3. **Guardado:** el botón se pone **verde claro** (`#C8E6C9`) con texto verde oscuro (`#1B5E20`) y dice **`GUARDADO ✔`**.

Reglas del estado GUARDADO:

- Mientras el formulario sigue mostrando ese mismo artículo, el botón queda en `GUARDADO` y **no hace nada** si lo tocan (no se guarda dos veces).
- Si el operario sigue cargando cosas de **ese mismo artículo** (por ejemplo, saca una foto más, o corrige la cantidad), el botón **vuelve a `GUARDAR`**. Al tocarlo, **actualiza ese mismo registro** (fotos y campos), no crea uno nuevo ni suma. La app recuerda el `id` del registro recién guardado.
- Al tocar **SIG**, o al cambiar el código del artículo, el botón vuelve a `GUARDAR` normal y se olvida del id.
- Este estado es solo visual, no se guarda en la base.

Otras reglas:

- Valida (5.4) antes de arrancar.
- Éxito: el botón queda en `GUARDADO` y sale un toast verde `Guardado`.
- Error de red: toast rojo `No se pudo guardar. Revisá el internet.` y **no se pierde nada** de lo cargado. El botón vuelve a `GUARDAR`.
- Si el guardado tarda más de 1,5 segundos, se agrega el texto `No cierres esta pantalla`.
- La animación se hace con CSS (`@keyframes`), sin librerías.

**VER**
- Si hay algo cargado (código, cantidad o fotos pendientes) → cartel:
  `¿Querés guardar lo que cargaste antes de ir a VER?` con `GUARDAR` / `SEGUIR SIN GUARDAR` / `CANCELAR`.
- Si el botón ya está en `GUARDADO ✔`, **no pregunta nada**: ya está guardado. Va derecho a VER.
- Después va a la pantalla VER.

**SIG**
- Si hay algo cargado → mismo cartel de arriba.
- Si el botón ya está en `GUARDADO ✔`, no pregunta: limpia directo.
- Después **limpia**: código, descripción automática, descripción a mano, cantidad y **fotos pendientes**.
- **Mantiene**: usuario, sector, columna/casillero, fila e I/C/D.
- Deja el cursor listo para el próximo código (no abre el teclado solo).

---

## 6. Pantalla VER

- Header: `← Volver` · título `REGISTROS` · contador.
- **Buscador arriba, fijo al hacer scroll.** Placeholder: `Buscar código o descripción…`
  - Filtra en tiempo real mientras se escribe, con un retardo de 300 ms (debounce).
  - Busca en: `codigo`, `descripcion_auto`, `descripcion_manual`.
  - Sin distinguir mayúsculas ni tildes.
  - Al filtrar se actualiza también el resumen de abajo.
  - **La búsqueda se hace en el servidor** (`ilike` con `%texto%`, límite 50 resultados), no en el celular: la lista crece durante meses y bajar todo a un celular no es sano.
- **Sin texto en el buscador:** se muestran los **últimos 50 registros**. Al final de la lista, botón `Cargar más` que agrega los siguientes 50 (no reemplaza, acumula). Si ya no hay más, el botón desaparece y queda el texto `No hay más registros.`
- **Sin botones HOY / TODO.** No se agregan.
- El resumen de abajo cuenta lo que hay en pantalla: `50 de 1.350 registros · 8.400 unidades`, donde el total sale de un `count` en el servidor.

### 6.1 Celular (ancho menor a 900 px): tarjetas

```
┌──────┬─────────────────────────────────────┐
│      │ 90915YZZD2                          │
│ foto │ FILTRO DE ACEITE                    │
│ 80px │ 10 unidades                        │  ← grande
│      │ SECTOR C · COL 3 · FILA 5 · I       │
│      │ Marco · 26/11 10:32    [SUSTITUCIÓN]│
└──────┴─────────────────────────────────────┘
```
- Si tiene sumas: chip `+3` al lado de la cantidad, y al tocar la tarjeta se ve el detalle.
- Si es vacío: se ve `ARTICULO VACIO 001` con chip `SIN CÓDIGO`.
- La miniatura es la foto 1 (`orden` más bajo). Se pide con `select('*, fotos(orden, storage_path)')` y se arma la URL pública.
- Orden: **el más nuevo arriba**.
- Tocar una tarjeta abre el editor.

### 6.2 Compu (ancho de 900 px o más): tabla

Ocupa todo el ancho disponible con **máximo 1240 px** centrado. Es la vista pensada para revisar el stock desde la PC.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ REGISTROS                                        [ Buscar código o desc… ]   │
├────┬────────────┬─────────┬─────────────┬────────────────────┬──────┬─────────┤
│FOTO│ FECHA/HORA │ USUARIO │ CÓDIGO      │ DESCRIPCIÓN        │CANT. │UBICACIÓN│
├────┼────────────┼─────────┼─────────────┼────────────────────┼──────┼─────────┤
│ ▣  │26/11 10:32 │ Marco   │ 90915YZZD2  │ FILTRO DE ACEITE   │  10  │C·3·5·I  │
└────┴────────────┴─────────┴─────────────┴────────────────────┴──────┴─────────┘
```
- Columnas, en este orden: `FOTO` (miniatura 40 px, se agranda al pasar el mouse), `FECHA/HORA`, `USUARIO`, `CÓDIGO`, `DESCRIPCIÓN` (automática, y debajo en gris la manual), `CANT.`, `UBICACIÓN` (`SECTOR C · COL 3 · FILA 5 · I`), `SUSTITUCIÓN` (chip ámbar si aplica), `SUMADO` (chip `+3` con tooltip del detalle), `ACCIONES` (botón `Editar`).
- Encabezado de tabla **fijo** al hacer scroll.
- Filas alternadas (zebra), alto 56 px, letra 15 px como mínimo (en la compu se permite un poco menos que en el celular).
- La fila entera es clickeable.
- Al pasar el mouse, la fila se resalta.
- Scroll vertical dentro de la tabla; la página no scrollea de costado.
- El editor en compu se abre como ventana centrada de 720 px, no a pantalla completa.

### 6.3 Editar (tocar una tarjeta o una fila) → `EditorRegistro`

- Celular: capa a pantalla completa. Compu: ventana centrada de 720 px.
- Se pueden cambiar: cantidad, sector, columna/casillero, fila, I/C/D, descripción manual.
- La descripción automática no se edita (es del catálogo).
- Fotos: ver, agregar, borrar.
- `GUARDAR CAMBIOS` → `update` de la fila (no pasa por el RPC; es edición directa).
- `ELIMINAR REGISTRO` (rojo, abajo) → cartel `¿Borrar este registro? No se puede deshacer.` con `BORRAR` / `CANCELAR`. Borra las fotos de Storage y después la fila (la cascada limpia la tabla `fotos`).
- Si cambia la cantidad a mano en el editor, **no** se agrega a `sumas` (eso es solo del flujo de duplicado).

### 6.4 Reglas comunes

- **Acumula todo**: la lista muestra registros de todos los días, no solo los de hoy. Cada fila muestra su fecha.
- Realtime: si otro celular carga algo, la lista se actualiza sola (suscripción a `registros`; volver a pedir la página actual, no hace falta merge fino).
- Vacío: `Todavía no hay registros.`

---

## 7. Panel de Opciones (⚙)

Se abre como capa lateral o modal alto. Contenido, en este orden:

1. **Exportar a Excel (con fotos)** → ver sección 8.
2. **Modo oscuro** → interruptor. Se guarda en `localStorage`. Aplica a toda la app.
3. **Tamaño de letra** → dos botones `A−` y `A+` con 5 pasos (0.9 · 1.0 · 1.1 · 1.25 · 1.4). Se guarda en `localStorage`. Cambia la variable CSS `--escala` de la raíz.
4. Pie: `Usuario: Marco · v1.0.0`

**No hay sección "Avanzado".** No hay botón de sincronizar catálogos: el catálogo se importa una sola vez con `scripts/importar-catalogos.mjs` y la app ya arranca con todo adentro.

**No hay botón de "cerrar el día", ni de vaciar, ni de reiniciar.** No se agrega: el dueño decidió que la información se acumula siempre.

---

## 8. Exportar a Excel

**Regla central:** el Excel **siempre exporta TODOS los registros**, de todos los días, sin filtrar y sin borrar nada. Exportar es una foto del momento, no "cierra" el trabajo. Si mañana se exporta de nuevo, el archivo nuevo trae lo de ayer **y** lo de hoy. La información nunca se recorta.

- Librería: **ExcelJS**, cargada con `import('exceljs/dist/exceljs.min.js')` (carga diferida, solo al exportar).
- Genera un archivo `Conteo_stock_26-11-2026_HHMM.xlsx` (fecha y hora del momento de exportar) con **2 hojas**.
- Antes de generar: si hay más de **80 fotos**, cartel de aviso con el peso estimado:
  `El archivo va a pesar aproximadamente 35 MB y puede tardar. ¿Seguir?` con `SEGUIR` / `CANCELAR`.
- Al terminar, el botón que abrió el export **no borra nada**. Se puede volver a exportar las veces que quiera.

**Hoja 1: `Conteo`** — una fila por registro, **de todos los días**, en este orden exacto (el más viejo arriba, para que se lea como un libro de contabilidad):

| # | Columna | Contenido |
|---|---|---|
| 1 | FECHA | `26/11/2026` (hora Argentina) |
| 2 | HORA | `10:32` |
| 3 | USUARIO | `Marco` |
| 4 | CODIGO | `90915YZZD2` |
| 5 | DESCRIPCION AUTOMATICA | del catálogo |
| 6 | DESCRIPCION MANUAL | lo escrito a mano |
| 7 | CANTIDAD | total |
| 8 | CANTIDAD INICIAL | la primera carga |
| 9 | SUMADO | total sumado (0 si no hubo) |
| 10 | DETALLE DE SUMAS | `+3 Marco 26/11 10:32 · +1 Raúl 26/11 11:05` |
| 11 | SECTOR | `SECTOR C` |
| 12 | COLUMNA | 3 |
| 13 | FILA | 5 |
| 14 | CASILLERO | (solo sector E) |
| 15 | POSICION | `I` / `C` / `D` |
| 16 | UBICACION | `SECTOR C · COL 3 · FILA 5 · I` |
| 17 | SUSTITUCION | `SI` / `NO` |
| 18 | FOTO 1 | imagen embebida, 100 px de alto, columna de 140 px |
| 19 | CANT. FOTOS | 2 |
| 20 | ARCHIVOS | `fotos/{id}/aaa.jpg; fotos/{id}/bbb.jpg` |

- Encabezados en negrita, fondo gris, fila congelada arriba.
- Anchos de columna razonables; las que tienen foto, alto de fila 80.
- Las fotos se bajan de Storage como blob y se embeben con `workbook.addImage({ buffer, extension:'jpeg' })`. Para el Excel se reduce a 600 px de ancho y calidad 0.6 (si no, el archivo pesa 50 MB).

**Hoja 2: `Fotos`** — todas las fotos: `CODIGO`, `USUARIO`, `FECHA`, `N° FOTO`, imagen (200 px).

**Compartir:**
- Al terminar, `navigator.share({ files: [archivo], title: 'Conteo 26/11' })`.
- Si `navigator.canShare` no existe o falla → descarga el archivo y muestra: `Listo. Abrí WhatsApp y adjuntá el archivo.`
- Mientras genera: overlay `Preparando el Excel…` con progreso `Foto 12 de 48`.

---

## 9. Diseño visual

- **Mobile first, pero también para compu.** Se construye pensando en el celular y se adapta a la PC.
- **Pantalla CARGA:** el formulario queda como una columna centrada de **520 px** de ancho en cualquier pantalla. En la compu se ve como un celular en el medio de la pantalla; no se estira.
- **Pantalla VER:** en celular, tarjetas; en compu (900 px o más), tabla a todo el ancho (máximo 1240 px). Es la pantalla que el dueño va a mirar desde la PC.
- **El teclado propio y la grilla de cantidad:** en celular ocupan la pantalla completa; en compu se muestran como un panel centrado de **380 px de ancho por 660 px de alto** (mantiene la proporción alta), con fondo oscurecido alrededor.
- **Nada de scroll horizontal.** Nunca, en ningún tamaño.
- `100dvh` (no `100vh`), `env(safe-area-inset-bottom)` para el botón fijo del iPhone.
- En compu: ancho de tabla con `table-layout: fixed`, textos largos con `text-overflow: ellipsis` y tooltip.
- **Nada de scroll horizontal.** Nunca.
- **Tamaños mínimos** (obligatorios):
  - letra de etiquetas: **18 px**
  - letra de campos: **24 px**
  - letra de botones: **20 px**
  - número de cantidad: **32 px**
  - área táctil de cualquier botón: **48x48 px** como mínimo
- Escala de letra: `html { font-size: calc(16px * var(--escala, 1)); }` y todo el resto en `rem`.
- Paleta (modo claro):
  - fondo `#F5F6F8`, tarjetas `#FFFFFF`, texto `#1A1A1A`, secundario `#6B7280`
  - primario (GUARDAR) `#1565C0` con texto blanco
  - borrar `#D32F2F`
  - aviso/sustitución `#F59E0B`
  - falta `#FFE0E0` con borde `#E53935`
  - ok `#2E7D32`
- Modo oscuro: fondo `#121417`, tarjetas `#1E2126`, texto `#F2F3F5`, bordes `#2C3138`. El azul se aclara a `#4C9AFF`.
- Radio de bordes: 12 px. Sombra suave solo en tarjetas.
- Botones con `:active` (un toque de oscurecido) para que se sienta que respondió.
- Toast: abajo arriba de la barra de botones, 3 segundos, se va solo.

---

## 10. Lógica de textos y normalización (una sola implementación)

```ts
// src/lib/texto.ts
export function normalizarCodigo(txt: string): string {
  return (txt ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')  // saca tildes
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '')                        // saca guiones y símbolos
    .replace(/\s+/g, ' ')                              // un solo espacio
    .trim()
    .slice(0, 30);
}
export const claveCodigo = (txt: string) => normalizarCodigo(txt).replace(/ /g, '');
```
- **Duplicado y catálogo** comparan con `claveCodigo` (sin espacios).
- Mostrar en pantalla: `normalizarCodigo` (conserva espacios si es texto).
- `ubicacionTexto(r)`:
  - Escobillas → `SECTOR ESCOBILLAS · I`
  - E → `SECTOR E (CLIPS) · FILA 3 · CASILLERO 7`
  - A-D → `SECTOR C · COL 3 · FILA 5 · I`

---

## 11. Catálogo: se importa una vez, la app no lo toca

**Regla firme:** la app **nunca** llama a Google. Ni al abrir, ni al cargar un código, ni al guardar. Todo se consulta en Supabase (tablas `articulos` y `sustituciones`).

**No hay botón "sincronizar" en la app.** La importación la corre una sola vez el arquitecto/constructor desde una compu, con el script:

```
scripts/importar-catalogos.mjs
```

Ese script (ya escrito, copia exacta de `05-importar-catalogos.mjs`):
1. Baja los dos CSV publicados de Google.
2. Parsea con un lector de CSV propio (maneja comillas y comas dentro de las descripciones).
3. Normaliza con la misma regla `normalizarCodigo` + `clave`.
4. Sube a Supabase de a **500 filas** por pedido, con `upsert` (`on_conflict=codigo_key`), 3 reintentos por lote.
5. Muestra progreso: `50.000 / 128.168 (39%) · 42s`.
6. Al final verifica con un `count` que estén las 128.168 y las 16.259.

Tiempo real estimado: **3 a 6 minutos**.

**Qué tiene que hacer el constructor:**
- Copiar el script a `scripts/importar-catalogos.mjs` (tal cual).
- Dejarlo también en `package.json` como `"importar": "node scripts/importar-catalogos.mjs"`.
- **No** llamarlo desde la app. No hay UI para esto.

**Una vez importado:** cualquier celular o compu que abra la app tiene el catálogo completo. Listo para siempre. Solo se vuelve a correr si el dueño cambia la planilla de Google, y lo corre el arquitecto, no el operario.

---

## 12. Orden de construcción (fases)

Cada fase se entrega **funcionando y commiteada**. No empezar la siguiente sin cerrar la anterior.

**Fase 1 — Esqueleto**
- Crear proyecto Vite + React + TS, instalar `@supabase/supabase-js` y `exceljs`.
- `.gitignore`, `.env.example`, `.env.local`, `README.md`.
- Cliente Supabase + verificación de conexión (`select` a `usuarios`).
- Layout base con las dos pantallas vacías, estilos y variables CSS.
- Push a GitHub.

**Fase 2 — Base y catálogos**
- (El humano corre el SQL una vez.)
- Copiar `scripts/importar-catalogos.mjs` al repo y correrlo: **el catálogo queda cargado antes de que la app se publique**.
- Verificar con `select count(*)` que estén las 128.168 y 16.259 filas.
- Búsqueda de descripción y de sustitución funcionando contra Supabase (sin Google).

**Fase 3 — Pantalla CARGA (sin fotos ni duplicados)**
- Selectores de usuario, sector, columna/casillero, fila con las reglas por sector.
- I/C/D, flechas de fila.
- Campo código + teclado alfanumérico propio.
- Cantidad + grilla 1-50/51-100 + teclado numérico.
- Descripción automática y manual.
- Validación con rojo y cartel.
- Botón GUARDAR con sus 3 estados (normal / barra de progreso / `GUARDADO ✔` verde claro).
- GUARDAR (sin duplicados), VER, SIG.
- Soporte de "ARTICULO VACIO NNN" (vía RPC).

**Fase 4 — Fotos, duplicados y sustitución**
- Cámara, compresión, visor, borrar, agregar.
- Subida a Storage + filas en `fotos`.
- Aviso de duplicado con suma (RPC) y rastro en `sumas`.
- Aviso de sustitución (consulta a Supabase, no a Google).

**Fase 5 — Pantalla VER**
- Celular: tarjetas. Compu: tabla responsive.
- Últimos 50 + `Cargar más`. Buscador en vivo contra el servidor. Resumen.
- Editor de registro (pantalla completa en celular, ventana centrada en compu), borrado con confirmación y limpieza de Storage.
- Realtime.

**Fase 6 — Opciones y Excel**
- Modo oscuro, escala de letra.
- Export **con todos los registros de todos los días**, con fotos, 2 hojas, compartir por WhatsApp, fallback de descarga.
- **Verificar que exportar no borra nada.**

**Fase 7 — Pulido y deploy**
- Revisar las **31 pruebas** de la sección 13.
- `manifest.webmanifest` + íconos para "Agregar a pantalla de inicio".
- Deploy en Cloudflare Pages y prueba en 2 celulares reales **y en una PC**.

---

## 13. Pruebas de aceptación (el constructor las corre antes de decir "listo")

1. Abre en un celular real en vertical, sin scroll horizontal, y se lee sin zoom.
2. Sector A: no deja guardar sin columna. La zona se pinta roja y sale el cartel con la lista.
3. Sector Escobillas: columna y fila están grises; con sector + cantidad ya guarda.
4. Sector E: la etiqueta dice CASILLERO y ofrece 1..10; fila llega a 12; no se ven I/C/D.
5. El código no acepta guiones ni minúsculas.
6. El teclado propio se abre alto (más alto que ancho) y carga bien en el campo.
7. La cantidad se elige por grilla y por flechas; el mínimo es 1.
8. Código vacío → guarda `ARTICULO VACIO 001`; el siguiente, `002`; borrar el 001 no libera el número.
9. Dos celulares guardando al mismo tiempo sin código → salen 001 y 002, nunca dos iguales.
10. `90915yzzd2` trae `FILTRO DE ACEITE` solo.
11. Cargar el mismo código dos veces → sale el cartel con ubicación, usuario y fecha; al sumar, la cantidad sube y en la base queda el rastro en `sumas`.
12. Un código de la lista de sustituciones → sale el cartel ámbar y el registro queda con `tiene_sustitucion = true`.
13. Sacar 3 fotos → se ven en el visor con ‹ 1/3 ›; borrar una funciona; al guardar quedan en Storage y en la tabla.
14. Cada foto pesa menos de 300 KB.
15. SIG mantiene usuario y ubicación y limpia el resto.
16. VER abre con los **últimos 50** registros y un botón `Cargar más` que agrega 50 más sin borrar los anteriores.
17. VER busca por código y por descripción (automática y manual) mientras se escribe; funciona con más de 50 registros.
18. En la compu (pantalla ancha) VER se ve como **tabla** con las columnas pedidas; en el celular, como tarjetas.
19. En la compu no aparece scroll horizontal y la tabla se lee entera.
20. Editar la cantidad en VER funciona y no ensucia `sumas`.
21. Borrar un registro borra sus fotos de Storage.
22. El Excel abre en Excel/Google Sheets, con las 20 columnas y las fotos visibles.
23. El Excel se comparte por WhatsApp desde el celular.
24. Modo oscuro y los 5 tamaños de letra se mantienen al recargar, en celular y en compu.
25. El repo **no** contiene `.env.local` (probar `git log --all -- .env.local`).
26. Al tocar GUARDAR aparece la barra de progreso dentro del botón; al terminar dice `GUARDADO ✔` en verde claro y no deja guardar dos veces el mismo registro.
27. Después de `GUARDADO`, sacar una foto más y volver a tocar GUARDAR **actualiza ese mismo registro** (no crea otro ni suma).
28. Exportar dos días seguidos: el segundo Excel trae lo del primer día **y** lo del segundo, y la pantalla VER sigue mostrando todo igual.
29. No existe ningún botón ni acción que borre registros en masa; exportar no borra nada.
30. Con la app recién instalada y sin tocar nada raro, cargar un código conocido ya devuelve la descripción (el catálogo viene cargado de fábrica).
31. No hay ningún botón de "sincronizar catálogo" en la interfaz.

---

## 14. Reglas para el constructor

1. **No cambiar el esquema SQL.** Si falta una columna, se pide. No se agrega "por las dudas".
2. **No agregar dependencias** fuera de: `react`, `react-dom`, `@supabase/supabase-js`, `exceljs`, `vite`, `typescript`, `@vitejs/plugin-react`, `@types/react`, `@types/react-dom`.
3. **No usar Tailwind, ni Bootstrap, ni MUI, ni framer-motion.**
4. **No inventar textos** de interfaz en inglés. Todo en español.
5. **No usar `alert()` ni `confirm()` del navegador.** Todos los carteles son propios.
6. **No calcular números de "ARTICULO VACIO" en el frontend.** Los da el RPC.
7. **No guardar fotos en base64 en la base.** Solo en Storage.
8. **No subir el `.env.local`.**
9. TypeScript con `strict: true`. Si un tipo estorba, usar `any` con un comentario `// TODO(tipo)` y seguir; no frenar la entrega por un tipo.
10. **No crear ningún botón de vaciar, reiniciar o "cerrar el día".** Nada se borra en masa.
11. **Nunca consultar Google en tiempo de uso.** El catálogo y las sustituciones salen de Supabase.
12. **No crear ningún botón de sincronizar catálogo.** La carga la hace `scripts/importar-catalogos.mjs`, una vez, fuera de la app.
13. Si algo es ambiguo: frenar y escribir la pregunta. **No adivinar.**

---

## 15. Riesgos conocidos y fase 2 (documentar en el README)

- **Sin login:** cualquiera con la URL de la app y la clave pública puede leer y escribir. Mitigación actual: repo privado, URL no publicada. **Fase 2:** login real (Supabase Auth) con un PIN por operario.
- **Bucket público:** las fotos se leen por link no adivinable (uuid). Si se quiere privado, hay que pasar a URLs firmadas.
- **Sin offline:** si se corta el internet en el depósito, no se puede guardar. La pantalla avisa y no pierde lo cargado.
- **Catálogo en Supabase:** si el dueño cambia la planilla de Google, hay que volver a correr `scripts/importar-catalogos.mjs`. No se actualiza solo.
- **El Excel crece con los días:** como nada se borra, cada exportación trae todo lo histórico. A los meses puede pesar bastante. Si molesta, la solución es exportar y después archivar (fase 2).
