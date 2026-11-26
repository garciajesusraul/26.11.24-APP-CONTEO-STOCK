# ESTADO — 26.11 APP CONTEO STOCK

## Para qué sirve

App web para celular (y PC) para contar stock en un depósito. Cada operario carga usuario, ubicación, código del artículo, cantidad y fotos. Todo se guarda online en Supabase y se ve al instante entre varios celulares. Al final se baja un Excel con las fotos adentro y se comparte por WhatsApp.

Dos pantallas:

1. **CARGA** — se registra el conteo.
2. **VER** — se revisa, se busca, se edita y se borra. En compu se ve como tabla.

## Cómo está armado

- **Frontend:** Vite + React 18 + TypeScript + CSS plano. **YA CONSTRUIDO Y FUNCIONANDO.**
- **Datos:** Supabase (Postgres + Storage + Realtime). Proyecto `uwsrekhbcpccutipuwiz`.
- **Hosting:** Cloudflare Pages (pendiente de configurar).
- **Repo:** https://github.com/garciajesusraul/26.11.24-APP-CONTEO-STOCK (privado).
- **Excel:** ExcelJS por CDN, con fotos embebidas; se comparte con `navigator.share`.

## Qué funciona hoy (Fase 1 completada)

### Base de datos (ya en Supabase, verificada)
- Tablas: `usuarios`, `articulos`, `sustituciones`, `registros`, `fotos`, bucket `fotos`.
- Funciones: `fn_guardar_conteo`, `fn_buscar_duplicado`, `fn_norm_codigo`.
- Usuarios: Marco, Martín, Nicolás, Raúl.
- Catálogo: 128.168 artículos con descripción. Verificado: `90915YZZD2` → `FILTRO ACEITE`.
- Sustituciones: 15.204 códigos.

### App frontend (en GitHub, rama `main`, build pasa limpio)
- `npm run build` ✅ sin errores de TypeScript.
- Pantalla CARGA con todos los controles del diseño original.
- Pantalla VER con buscador, últimos 50 + Cargar más.
- Responsive: celular (tarjetas) y PC (tabla).
- Modo oscuro y 5 tamaños de letra.
- Botón GUARDAR con 3 estados (normal / barra de progreso / GUARDADO ✔).
- Duplicados con suma y rastro en `sumas`.
- Sustitución con aviso.
- Fotos con compresión y Storage.
- Exportar a Excel con fotos (todavía sin datos reales porque la app no está deployada).

## En qué quedó

- **Deploy en Cloudflare Pages** pendiente (paso manual del usuario: conectar repo, cargar las 2 variables de entorno).
- **Probar en 2 celulares reales y en una PC.**
- **(Futuro)** Login real con PIN por operario.

## Archivos clave en el repo

| Archivo | Qué es |
|---|---|
| `src/App.tsx` | Orquesta pantallas, opciones y exportar |
| `src/pantallas/Carga.tsx` | Pantalla de carga completa |
| `src/pantallas/Ver.tsx` | Pantalla de ver con buscador y tabla/tarjetas |
| `src/lib/api.ts` | Llamadas a Supabase |
| `src/lib/fotos.ts` | Compresión y subida de fotos |
| `src/lib/exportar.ts` | Generación de Excel con fotos |
| `src/estilos.css` | CSS propio, responsive, modo oscuro |
| `01-ESPECIFICACION.md` | Plano completo (arquitecto) |
| `04-supabase-schema.sql` | SQL de la base (ya ejecutado) |
| `ESTADO.md` | Este archivo |

## Última actualización

26/11/2026 · RAUL26 — Fase 1 construida y subida a GitHub. Build pasa. Base de datos poblada y verificada.
