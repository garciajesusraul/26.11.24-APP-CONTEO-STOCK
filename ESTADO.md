# ESTADO — 26.11 APP CONTEO STOCK

## Para qué sirve

App web para celular (y PC) para contar stock en un depósito. Cada operario carga usuario, ubicación, código del artículo, cantidad y fotos. Todo se guarda online en Supabase y se ve al instante entre varios celulares. Al final se baja un Excel con las fotos adentro y se comparte por WhatsApp.

Dos pantallas:
1. **CARGA** — se registra el conteo.
2. **VER** — se revisa, se busca, se edita y se borra. En compu se ve como tabla.

## Cómo está armado

- **Frontend:** Vite 6 + React 18 + TypeScript + CSS propio.
- **Datos:** Supabase (proyecto `uwsrekhbcpccutipuwiz`).
- **Claves:** puestas DIRECTO en `src/lib/supabase.ts` (el Worker de Cloudflare no acepta variables de entorno para sitios estáticos). La clave es pública por diseño; la protección la da Supabase RLS.
- **Hosting:** Cloudflare Worker (NO Pages):
  - Producción: `https://26-11-24-app-conteo-stock.garciajesusraul.workers.dev`
  - Local para pruebas: `http://localhost:5173` (o `http://192.168.9.12:5173` desde el celular en el mismo WiFi)
- **Excel:** ExcelJS por CDN en `index.html`.

## Qué funciona hoy (verificado)

- App desplegada y andando en Cloudflare.
- Usuarios cargan desde Supabase (Marco, Martín, Nicolás, Raúl).
- Catálogo: 128.168 artículos. Verificado `90915YZZD2` → `FILTRO ACEITE`.
- Sustituciones: 15.204 códigos.
- Teclado alfanumérico propio mejorado: ahora ocupa la pantalla completa en grilla (números arriba, letras abajo, BORRAR/ESPACIO/LIMPIAR/LISTO) y **acepta el teclado físico de la PC**. El usuario lo aprobó.
- Teclado numérico propio igual.
- Selectores de sector/columna/fila, posición I/C/D, botones GUARDAR/VER/SIG.
- Pantalla VER con buscador, últimos 50 + Cargar más, tarjetas en celular y tabla en PC.

## PENDIENTE PARA MAÑANA (en orden)

1. **Achicar la pantalla 1 centímetro de alto** (lo pidió al final).
2. **El botón de Opciones (⚙) no funciona.** En `Carga.tsx` quedó `onClick={() => {}}` porque el estado del panel vive en `App.tsx`. Hay que pasar un callback de `App.tsx` a `Carga.tsx` para abrir el `PanelOpciones`.
3. **Foto en su lugar del dibujo:** el cuadro de la foto debe ir arriba a la derecha, al lado de SECTOR/COLUMNA/FILA (hoy quedó abajo). Sacar FOTO va justo debajo del cuadro de foto.
4. **Sector Escobillas: ocultar FILA** (hoy se muestra desactivada, debe no aparecer).
5. **Botón SACAR FOTO debe abrir la cámara** del celular (hoy no hace nada). Usar un `ref` al `<input type="file" capture="environment">` y hacerle `.click()`.
6. **Cantidad arranca en 1** (hoy arranca vacía y el `+` lleva a 2).
7. **La pantalla más angosta:** pidió "7 milímetros menos ancha". `max-w-[520px]` → bajar a unos `490px`.

## Cómo probarlo

```powershell
cmd /c npm run dev     # abre en http://localhost:5173
cmd /c npm run build   # compilar (debe pasar sin errores)
```

## Repo

GitHub privado: `https://github.com/garciajesusraul/26.11.24-APP-CONTEO-STOCK.git`
Rama `main`. Commits recientes:
- `fe6c527` claves Supabase directo en el código
- `0324cde` Vite 6 para Cloudflare
- `f954adf` Fase 1: esqueleto completo

## Última actualización

26/11/2026 · RAUL26 — App desplegada y funcionando. Teclado propio reescrito y aprobado por el usuario. Quedan 7 ajustes de la pantalla CARGA anotados arriba para la próxima sesión.