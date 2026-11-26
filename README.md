# 26.11 APP CONTEO STOCK

App web para celular (y PC) que sirve para contar stock en un depósito. Cada operario carga usuario, ubicación, código del artículo, cantidad y fotos. Todo se guarda online en Supabase y se ve al instante entre varios celulares. Al final se baja un Excel con las fotos adentro y se comparte por WhatsApp.

## Documentos del proyecto

| Archivo | Para qué |
|---|---|
| `01-ESPECIFICACION.md` | El plano completo. Fuente de verdad para construir. |
| `02-PROMPT-CONSTRUCTOR.md` | Mensaje que se le pega a la IA que construye la app. |
| `03-CHECKLIST-REVISION.md` | Lista de control para revisar cada fase. |
| `04-supabase-schema.sql` | Esquema de la base de datos. Ya ejecutado en Supabase. |
| `05-importar-catalogos.mjs` | Importa el catálogo y las sustituciones a Supabase. Ya ejecutado. |
| `00-PASOS-PARA-VOS.md` | Manual simple para poner la app en los celulares. |
| `ESTADO.md` | Memoria del proyecto. Se actualiza en cada sesión. |

## Estado actual

- Base de datos en Supabase: tablas, usuarios (Marco, Martín, Nicolás, Raúl), catálogo (128.168 artículos) y sustituciones (15.204) ya creadas y verificadas.
- La app todavía no existe. Falta construirla (7 fases).

## Cómo correr localmente (solo desarrolladores)

```powershell
# Instalar dependencias (en Windows usar cmd /c npm ...)
npm install

# Servidor de desarrollo
npm run dev

# Build para producción
npm run build
```

> Nota: en esta computadora los scripts de npm están bloqueados por la política de PowerShell. Usá `cmd /c npm install` y `cmd /c npm run dev`.

## Variables de entorno necesarias

Archivo `.env.local` (no se sube al repo):

```
VITE_SUPABASE_URL=https://uwsrekhbcpccutipuwiz.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_g7X-YgQ5ft30MqJwM5MK8w_sIzwlsU2
```

## Repositorio

GitHub privado: `https://github.com/garciajesusraul/26.11.24-APP-CONTEO-STOCK.git`
