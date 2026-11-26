# PROMPT PARA EL CONSTRUCTOR

> Pegar este mensaje completo en la IA que va a construir. Antes, asegurate de que en la carpeta del proyecto estén los archivos:
> `01-ESPECIFICACION.md` y `04-supabase-schema.sql`.

---

## Tu rol

Sos el **constructor** de una app. El arquitecto ya tomó todas las decisiones y las dejó escritas. Vos no diseñás: **ejecutás el plano**.

Antes de escribir una sola línea, leé completo **`01-ESPECIFICACION.md`**. Es la única fuente de verdad. `04-supabase-schema.sql` ya está escrito y **no se modifica**.

## Reglas duras

1. Si algo no está en la especificación, **frenás y preguntás**. No adivinás, no "mejorás", no agregás funciones que nadie pidió.
2. **No cambiás el SQL.** Ni una columna, ni un nombre de tabla, ni una función.
3. **No agregás dependencias** fuera de esta lista:
   `react`, `react-dom`, `@supabase/supabase-js`, `exceljs`, `vite`, `typescript`, `@vitejs/plugin-react`, `@types/react`, `@types/react-dom`.
4. **No usás** Tailwind, Bootstrap, MUI, framer-motion, react-router, ni librería de componentes. CSS plano en `src/estilos.css`.
5. Todo el texto de la interfaz va en **español** (Argentina). Nada en inglés.
6. **No usás** `alert()` ni `confirm()`. Todos los carteles son propios.
7. **No subís** `.env.local` al repo. Antes de cada push: `git status` y revisar que no esté.
8. La clave de Supabase `sb_publishable_...` **sí** va en el frontend (es pública por diseño). No la escondas, no la pongas en el código fuente: va en `.env.local` como `VITE_SUPABASE_ANON_KEY`.
9. **No hay modo offline, ni borrado masivo, ni botón de "cerrar el día".** No los agregues.
10. **La app nunca consulta Google en tiempo de uso.** El catálogo y las sustituciones salen siempre de Supabase.
11. **No hay botón de sincronizar catálogo en la interfaz.** El catálogo se importa una sola vez con `scripts/importar-catalogos.mjs` (te lo da el arquitecto, se copia tal cual) y la app ya arranca con los 128.168 artículos y las 16.259 sustituciones adentro.
12. **Exportar el Excel no borra nada.** El Excel lleva todos los registros de todos los días, siempre.
13. El botón GUARDAR tiene 3 estados (normal, barra de progreso, `GUARDADO ✔` verde claro) tal como dice la sección 5.13.
14. **La app es responsive.** La pantalla VER en compu es una tabla (900 px o más); en celular son tarjetas. La pantalla de carga queda como columna centrada de 520 px.

## Entorno (Windows + PowerShell)

Los scripts `.ps1` de npm están bloqueados. **Todos** los comandos npm se corren así:

```
cmd /c npm install
cmd /c npm run dev
cmd /c npm run build
```

Node v24.20.0 · npm 11.19.0. Git ya tiene credenciales y usuario configurado.

## Repositorio

```
https://github.com/garciajesusraul/26.11.24-APP-CONTEO-STOCK.git
```
- Rama de trabajo: `main`.
- Un commit por fase, mensaje en español: `Fase 3: pantalla de carga`.
- Push al terminar cada fase.

## Variables de entorno

`.env.local` (no se sube):
```
VITE_SUPABASE_URL=https://uwsrekhbcpccutipuwiz.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_g7X-YgQ5ft30MqJwM5MK8w_sIzwlsU2
```
`.env.example` (sí se sube): las mismas dos, con los valores vacíos.

## Cómo trabajar

Construí **fase por fase**, en el orden de la sección 12 de la especificación. Al final de cada fase:

1. `cmd /c npm run build` tiene que pasar sin errores.
2. Commit + push.
3. Escribí en el chat: "Fase N lista" + qué probaste + qué quedó pendiente.

No empezás la fase siguiente sin que el arquitecto te diga "dale".

## Qué tenés que entregar al final

Una app que:
- se abre en el celular en vertical, letra grande, sin scroll horizontal;
- carga conteos con usuario, ubicación por sector, código, cantidad y fotos;
- guarda online en Supabase y se ve sincronizada entre celulares;
- avisa duplicados y suma al registro existente dejando rastro de quién sumó y cuánto;
- avisa artículos con sustitución (consultando Supabase, nunca Google);
- numera los artículos sin código como `ARTICULO VACIO 001`, `002`, …;
- tiene pantalla VER con buscador, edición y borrado (tarjetas en celular, tabla en compu);
- exporta **todo el histórico** en un Excel con las fotos adentro y lo comparte por WhatsApp, sin borrar nada;
- tiene modo oscuro y 5 tamaños de letra.

## Antes de decir "terminado"

Corré una por una las **31 pruebas de aceptación** de la sección 13 y contame el resultado de cada una. Si alguna falla, se arregla antes de entregar.

## Si te trabás

Pará y escribí:
1. qué estabas haciendo,
2. qué error exacto salió,
3. qué opciones ves.

No sigas rompiendo cosas a ciegas. Es más barato preguntar que arreglar un desastre.
