# ESTADO — 26.11 APP CONTEO STOCK

## Para qué sirve

App web para celular (y PC) para contar stock en un depósito. Cada operario carga usuario, ubicación, código del artículo, cantidad y fotos. Todo se guarda online en Supabase y se ve al instante entre varios celulares. Al final se baja un Excel con las fotos adentro y se comparte por WhatsApp.

Dos pantallas:
1. **CARGA** — se registra el conteo.
2. **VER** — se revisa, se busca, se edita y se borra. En compa se ve como tabla.

## Cómo está armado

- **Frontend:** Vite 6 + React 18 + TypeScript + CSS propio (`src/estilos.css`, sin Tailwind).
- **Datos:** Supabase (proyecto `uwsrekhbcpccutipuwiz`).
- **Claves:** puestas DIRECTO en `src/lib/supabase.ts` (el Worker de Cloudflare no acepta variables de entorno para sitios estáticos). La clave es pública por diseño; la protección la da Supabase RLS.
- **Hosting:** Cloudflare Worker (NO Pages):
  - Producción: `https://26-11-24-app-conteo-stock.garciajesusraul.workers.dev`
  - Local: `http://localhost:5173` (o `http://192.168.9.12:5173` desde el celular en el mismo WiFi)
- **Excel:** ExcelJS por CDN en `index.html`.

## Qué funciona hoy (verificado)

- App desplegada y andando en Cloudflare.
- Usuarios desde Supabase: Marco, Martín, Nicolás, Raúl.
- Catálogo 128.168 artículos (`90915YZZD2` → `FILTRO ACEITE`). Sustituciones 15.204.
- Pantalla CARGA con el layout del dibujo del usuario:
  - Usuario arriba (ancho completo)
  - Sector / Columna a la izquierda, **cuadro de FOTO arriba a la derecha** (170 x 196 px)
  - La foto se saca con el botón **+** rojo que está dentro del cuadro (abre la cámara directo). **NO hay más botón "SACAR FOTO"**. Tocar la foto ya cargada abre el visor.
  - Fila con flechas ▲ ▼ (en Escobillas **no se muestra Fila**, y Columna dice "No aplica")
  - Posición I / C / D
  - Código + botón `abc123` (teclado propio a pantalla completa, acepta teclado físico de la PC)
  - Cantidad **arranca en 1**; flechas ± y grilla 1-50 / 51-100
  - Descripción automática y a mano
  - Botones fijos GUARDAR / VER / SIG
- Botón **⚙ Opciones funciona** (callback desde `App.tsx`), abre panel con pantalla completa:
  - **Exportar a Excel** (con fotos, para WhatsApp)
  - **Modo claro / oscuro como DESPLEGABLE** (Selector) — verificado que al elegir "Modo oscuro" se aplica de verdad (fondo `rgb(14,15,18)`)
  - **Tamaño de letra como desplegable**
- Botón de usuario (ej "Marco") abre modal con la lista de usuarios (Marco, Martín, Nicolás, Raúl) y el campo para agregar uno nuevo.
- Pantalla VER: buscador en vivo, últimos 50 + `Cargar más`, tarjetas en celular y tabla en PC, botón ⚙ de Opciones. (OJO: el ESTILO está roto, ver notas abajo.)
- Grilla de cantidad (1-50 / 51-100): reescrita con el estilo nuevo, **fondo sólido** (panel blanco + teclas grises, el elegido en rojo). Antes usaba clases de Tailwind viejas y por eso se veía transparente.
- Teclado del código (`abc123`): ahora es tipo **QWERTY de celular** (fila de números arriba, QWERTYUIOP / ASDFGHJKLÑ / ZXCVBNM), ocupa **todo el ancho** de la pantalla. Abajo: **LIMPIAR** (chico) — **ESPACIO** (ancho, al medio) — **⌫** (chico, a la derecha). Sigue aceptando el teclado físico de la PC.
  - La aclaración de abajo del visor quedó como **"Sin guiones ni símbolos"**, al doble de grande (1.5rem).
  - En compu se muestra como panel centrado de 430 x 660 (no estirado).

## Estilo nuevo (diseño de referencia `ultima.png`)

- Barra superior NEGRA (`--barra: #17181C`), tarjeta BLANCA, acento ROJO (`--rojo: #E4002B`).
- Iconos custom en `src/comp/Iconos.tsx` (SVG propio, sin emojis en botones nuevos).
- Nuevas clases CSS en `src/estilos.css`: `.tarjeta-c`, `.btn-c`, `.btn-rojo`, `.btn-redondo`, `.foto-caja`, `.barra-top`, `.barra-bottom`, `.cantidad-c`, `.tecla-c`, `.modal-fondo/.modal-caja/.modal-cabecera/.modal-cuerpo`, `.pantalla-completa`, `.barra-progreso-c`, `.grid-cols-5`, etc.

## Notas técnicas importantes

- El servidor de desarrollo de Vite **se quedó con CSS viejo** una vez (el navegador tenía 131 reglas y no aplicaba `max-w-md`). Se arregló matiendo el proceso de Vite y levantándolo de nuevo. **Si una clase nueva no aplica, reiniciar el dev server.**
- Las clases CSS útiles (Tailwind-like, hechas a mano) están en `src/estilos.css`: `.grid-cols-N`, `.max-w-md`, `.items-center`, colores semánticos, etc. Cuando se agregue una clase nueva al JSX, verificar que exista en el CSS.
- **Problema del deploy: la app en la nube (workers.dev) está dando 404** desde hace un rato. Se investigó: hay un **incidente activo de Cloudflare sobre Workers** (estado: identified, fix en camino, started 2026-11-10). El status oficial dice que los Workers ya desplegados "no se ven afectados" pero la URL actual responde 404 igual. Pendiente: re-chequear la URL cuando pase el fix / si sigue igual, reinstalar el worker. Mientras tanto, la app **sí funciona en local** (localhost:5173).
- **Clases viejas de Tailwind:** el proyecto ya NO usa Tailwind, tiene CSS propio en `src/estilos.css`. Varios archivos (`src/pantallas/Ver.tsx`, `src/comp/AvisoDuplicado.tsx`, `src/comp/EditorRegistro.tsx`, `src/App.tsx` en la pantalla de exportar) siguen usando clases tipo `bg-white`, `text-[#1565C0]`, `dark:bg-...` que **no existen** en el CSS, por eso esas pantallas salen sin fondo. Hay que reescribirlas con las clases del diseño nuevo (`.tarjeta-c`, `.btn-c`, `.btn-rojo`, `.tabla-c`, etc.). La grilla de cantidad ya se corrigió.

## Pendiente para el lunes (anotado el 27/11/2026)

1. **BUG de la FOTO (lo probó el usuario en el celular):** al tocar el **+** se abre la cámara, saca la foto, pero **la foto no aparece en el cuadro de vista previa** de la pantalla principal. Hips: puede ser el `multiple` del input de cámara (en algunos Android el flujo de cámara con `multiple` no cierra/devuelve bien el archivo), o que la página se suspende al abrir la cámara y se pierde el estado. A probar: sacar el `multiple`, no autoabrir el visor después de sacar (mostrar la foto directo en el cuadro), y guardar la URL de la vista previa en estado (hoy se crea una nueva en cada render).
2. **Dimensiones de la pantalla CARGA:** el usuario mandó un screenshot de cómo las quiere (app más angosta; el cuadro de la foto más grande; los textos de los selectores se recortan tipo "Se...", "Co...", "Fila"). Ajustar `ANCHO_PANTALLA` (hoy 500) y el tamaño del cuadro de foto (hoy 170 x 196).
3. **Título y logo:** el título de la barra de arriba tiene que decir **"TOYOTA STOCK"** (hoy dice "26.11 APP CONTEO STOCK") y llevar el **logo de Toyota**. Assets del usuario en `C:\Users\Usuario\Downloads\`: `LOGO TOYOTA ADMIN (1).png`, `LOGO TOYOTA ADMIN (1).svg` (el SVG es de 960x540 con fondo negro y el logo en blanco). El título de la pestaña está en `index.html`.
4. Arreglar el estilo de VER, aviso de duplicado y editor de registro (clases viejas de Tailwind).
5. Re-chequear el 404 de la URL en la nube (incidente de Cloudflare).

## Cómo probarlo

```powershell
cmd /c npm run dev     # http://localhost:5173
cmd /c npm run build   # compilar (debe pasar sin errores)
```

## Repo

GitHub privado: `https://github.com/garciajesusraul/26.11.24-APP-CONTEO-STOCK.git`
Rama `main`. Commits recientes:
- `a23bc19` grilla de cantidad con fondo sólido, foto con botón + y cuadro más grande
- `42c74be` ajustes de pantalla CARGA, teclados, opciones con desplegable de letra
- `fe6c527` claves Supabase directo en el código
- `0324cde` Vite 6 para Cloudflare
- `f954adf` Fase 1: esqueleto completo

## Última actualización

27/11/2026 · RAUL26 — Tanda cerrada el viernes a la tarde. Hecho y pusheado: grilla de cantidad con fondo sólido; foto con botón + (sin SACAR FOTO, cuadro 170 x 196); teclado qwerty a todo el ancho con ESPACIO ancho al medio, LIMPIAR y ⌫ a los costados, Ñ al lado de la L, y la aclaración "Sin guiones ni símbolos" al doble de grande. El usuario probó en el celular: el + abre bien la cámara pero la foto no queda en la vista previa (BUG anotado arriba). Todo lo pendiente quedó escrito en "Pendiente para el lunes".