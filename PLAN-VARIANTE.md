# PLAN — Variante "en vivo" de la App Conteo Stock

Fecha: 04/12/2026 · Compu: RAUL26
Estado: **aprobado para construir** (faltan 2 datos administrativos, ver el final)

---

## 1. Para qué sirve esto

Hoy el laburo es: contar en el celular → exportar un Excel → cargar el stock en el sistema.
La variante nueva hace lo mismo pero **sin Excel**: Victoria y Victoria 2 ven en una PC, en vivo, todo lo que los chicos van cargando desde el celular.

La app de hoy **no se toca**. Se hace una copia en otra carpeta y otro repo.

---

## 2. Decisiones ya tomadas (no volver a preguntar)

| Tema | Decisión |
|---|---|
| Carpeta nueva | `C:\Users\Usuario\Desktop\GENERAL\Opencode\26.12.04 App Conteo Stock (en vivo)` |
| Repo | Nuevo y privado (nombre sin espacios ni paréntesis: `26.12.04-App-Conteo-Stock-en-vivo`) |
| Base de datos | **La misma** de Supabase (por ahora) |
| Usuarios nuevos | `Victoria` y `Victoria 2` |
| Pantalla de ellos | Una sola pantalla grande de PC, con 2 pestañas: **CARGA EN VIVO** y **ARTÍCULOS SUMADOS** |
| Ubicación | Sectores **A a F**, columna **00 a 15**, fila **00 a 15**. Formato `B-03-07` |
| Escobillas / casillero | **Se sacan** de la pantalla nueva (en la base quedan por compatibilidad) |
| Botones I / C / D | **Se sacan**. En su lugar va un desplegable **LÍNEA 1 / LÍNEA 2** |
| Línea 1 | Repuesto original → Industria **IJ** |
| Línea 2 | Repuesto alternativo → Industria **AL** |
| Contraseña | Se arregla la pantalla de entrada (no se podía escribir en la PC) |

---

## 3. Orden de trabajo

### FASE 0 — Arreglar la contraseña (en la app de HOY)
Esto va primero porque es la app que se usa ahora. No es parte de la variante.

**Problema:** en la PC el cuadro de la contraseña no agarra el foco y no se puede escribir. En el celular sí funciona.

**Arreglo en `src/comp/PantallaBloqueo.tsx`:**
1. El cuadro de la contraseña se enfoca solo al abrir la pantalla (`autoFocus`).
2. La pantalla se puede desplazar (`overflow-y: auto`) y el contenido arranca arriba, así el teclado del celular no lo tapa.
3. El cuadro acepta lo que se escriba y valida después (hoy filtra letra por letra y puede comer caracteres).
4. Se agrega un **teclado numérico en pantalla** (0-9, borrar, INGRESAR) reusando el estilo del teclado que ya existe. Así en la PC se puede poner la clave con el mouse aunque el teclado no funcione.
5. Se puede tocar el cuadro en cualquier lado para que se encienda el cursor.
6. Enter sigue ingresando.

**Después:** `npm run build`, probar en la PC y en el celular, commit y push (Cloudflare publica solo).

### FASE 1 — Guardar este plan y hacer la copia
1. Copiar este archivo al repo como `PLAN-VARIANTE.md`.
2. Commit + push a `main` del repo actual. **No cambia la app**, solo agrega un archivo de texto.
3. Clonar el repo en la carpeta nueva (así el clon ya trae el plan).
4. Crear el repo nuevo en GitHub y cambiarle el `origin` al clon.
5. Actualizar el `ESTADO.md` del clon con la línea del día.

### FASE 2 — Base de datos (migración `10-variante-schema.sql`)
Todo aditivo y compatible con la app vieja:

```sql
-- 1) Columna nueva: línea (1 = original, 2 = alternativa)
alter table public.registros
  add column if not exists linea smallint default 1;

-- 2) Ubicación: se permite la grilla nueva A-F / 0-15
--    (se dejan también las formas viejas para que la app de hoy siga andando)
alter table public.registros drop constraint if exists chk_ubicacion;
alter table public.registros add constraint chk_ubicacion check (
     (sector in ('A','B','C','D','E','F')
        and columna is not null and columna between 0 and 15
        and fila    is not null and fila    between 0 and 15)
  or (sector = 'E'
        and fila is not null and fila between 1 and 12
        and casillero is not null and casillero between 1 and 10
        and columna is null)
  or (sector = 'ESCOBILLAS'
        and columna is null and fila is null and casillero is null)
);

-- 3) La función de guardar recibe la línea
--    OJO: hay que BORRAR la vieja primero, si no Postgres crea dos versiones
--    y Supabase no sabe cuál usar.
drop function if exists public.fn_guardar_conteo(
  text,text,integer,text,integer,integer,integer,text,text,text,boolean,uuid);

create or replace function public.fn_guardar_conteo(
  p_usuario text, p_codigo text, p_cantidad integer,
  p_sector text, p_columna integer, p_fila integer, p_casillero integer,
  p_posicion text, p_descripcion_auto text, p_descripcion_manual text,
  p_tiene_sustitucion boolean, p_sumar_a uuid default null,
  p_linea integer default null
) returns public.registros language plpgsql security definer
set search_path = public as $$
declare v_reg public.registros; v_norm text; v_key text; v_vacio boolean; v_n bigint;
begin
  -- (mismo cuerpo de hoy, con estos dos cambios)
  -- camino A (sumar): no toca la línea del registro
  -- camino B (nuevo): inserta  coalesce(p_linea, 1)  en la columna linea
end; $$;

-- 4) Los dos usuarios nuevos
insert into public.usuarios (nombre)
select x from (values ('Victoria'), ('Victoria 2')) as t(x)
where not exists (select 1 from public.usuarios u where u.nombre = t.x);
```

**No hace falta tabla nueva para las sumas:** la tabla `registros` ya guarda en la columna `sumas` (jsonb) quién sumó, cuánto y cuándo. De ahí sale la pestaña ARTÍCULOS SUMADOS.

### FASE 3 — Pantalla de carga (celular)
Archivo: `src/pantallas/Carga.tsx`

1. Sacar los botones `I / C / D` y el estado `posicion`.
2. Poner un `Selector` con **LÍNEA 1 (original) / LÍNEA 2 (alternativa)**.
   - Arranca en LÍNEA 1.
   - Si el código cargado es TOYAKO o tiene sustitución, se sugiere **LÍNEA 2** (se puede cambiar a mano).
3. Sectores: `A, B, C, D, E, F` (se van Escobillas y el casillero).
4. Columna y fila: `0` a `15`, mostrados con dos dígitos (`03`, `07`).
5. Mandar `p_linea` al guardar (y también al editar / sumar).
6. La vista de "mismo lugar" y el aviso de duplicado siguen igual, pero comparando también la línea.
7. En el Excel (`src/lib/exportar.ts`) agregar las columnas **Línea** e **Industria**, para que coincida con la pantalla.

### FASE 4 — Pantalla "en vivo" (PC)
Archivos nuevos: `src/pantallas/EnVivo.tsx` y `src/lib/envivo.ts`.
Se muestra **solo** si el usuario logueado es `Victoria` o `Victoria 2` (sin importar mayúsculas ni tildes). Esas dos cuentas no ven el resto de la app.

**Arriba:** título, fecha/hora, botón CERRAR SESIÓN y un indicador verde "EN VIVO" (gris si no hay internet).

**Pestaña 1 — CARGA EN VIVO**
Tabla ancha, letra grande, filas alternadas. Columnas exactas:

| Usuario | Línea | Artículo | Industria | Descripción | Stock Total | Ubicación |
|---|---|---|---|---|---|---|

- **Usuario**: quién cargó ese renglón.
- **Línea**: `1` o `2`.
- **Artículo**: código.
- **Industria**: `IJ` si línea 1, `AL` si línea 2.
- **Descripción**: la que haya (manual, alternativa o TOYAKO).
- **Stock Total**: suma de todas las cantidades de ese artículo en todo el conteo (se repite en cada renglón del mismo artículo).
- **Ubicación**: `B-03-07`.

- Se ven los últimos 200 renglones, el más nuevo arriba. Con buscador por código o descripción.
- Arriba de la tabla, una franja con las **últimas sumas**, destacada:
  `⚡ Nicolás sumó 3 — 90915YZZD2 FILTRO ACEITE (B-03-07)`
  Quedan las últimas 20, la más nueva primero. Se puede cerrar la franja.

**Pestaña 2 — ARTÍCULOS SUMADOS**
Solo los artículos a los que alguien les sumó cantidad. Una fila por artículo:

| Artículo | Descripción | Total sumado | Veces | Quiénes sumaron |
|---|---|---|---|---|

- **Quiénes sumaron**: `Nicolás +3 · Dani +1`.
- Se puede filtrar por usuario y por fecha (hoy / últimos 7 días / todo).
- Botón para bajar todo a Excel (opcional, si sobra tiempo).

**Cómo se actualiza:** cada 3 segundos pide a Supabase solo lo que cambió (por `actualizado_en`), y cada 60 segundos hace una carga completa para detectar borrados. No hace falta configurar nada extra en Supabase.

### FASE 5 — Entrada y permisos
Archivo: `src/App.tsx`

1. Después del login, si el usuario es Victoria o Victoria 2 → mostrar `EnVivo` y nada más.
2. Si no, la app de siempre.
3. `Victoria` y `Victoria 2` entran con la contraseña común (2026).
4. En la lista de usuarios del login ya aparecen solas (salen de la tabla `usuarios`).

---

## 4. Cómo probar (sin romper nada)

1. **Contraseña:** en la PC abrir la app, entrar con Raúl/1123 y con un usuario común/2026. Probar también con el teclado en pantalla.
2. **Línea y ubicación:** cargar un artículo en `F-15-15` con LÍNEA 2 → ver que en la base quede `linea = 2`, `sector = F`, `columna = 15`, `fila = 15` y que la Industria sea `AL`.
3. **Suma:** cargar el mismo artículo dos veces y usar SUMAR → revisar que en `registros.sumas` aparezca el usuario y la cantidad.
4. **En vivo:** entrar como Victoria en la PC, cargar desde el celular y ver que el renglón aparezca solo en 3 segundos.
5. **Aviso de suma:** sumar desde el celular y ver la franja `⚡ ... sumó ...` en la PC.
6. **App vieja:** entrar a la app de hoy y cargar normal (tiene que seguir andando).
7. **Excel:** bajar el Excel y ver las columnas Línea e Industria.
8. **Cerrar sesión** desde Victoria y volver a entrar.

---

## 5. Riesgos y cuidados

- **La base es compartida.** Los cambios de la Fase 2 los ve la app vieja también. Por eso la migración es aditiva y deja las formas viejas válidas.
- **La función `fn_guardar_conteo` hay que borrarla antes de recrearla.** Si no, quedan dos versiones y la app deja de guardar con un error raro.
- **No volver a importar `exceljs` como paquete.** ExcelJS se carga por CDN (`window.ExcelJS`). Ya rompió el build de Cloudflare una vez (ver ESTADO.md, incidente 04/12/2026).
- **Deploy:** la variante necesita su propio Worker de Cloudflare (o se publica después). No tocar el Worker de la app de hoy.
- **Datos de prueba:** borrar los registros de prueba de Supabase antes de dar por terminado.

---

## 6. Lo que falta definir (administrativo)

1. **Repo nuevo en GitHub.** DECIDIDO (04/12/2026): lo crea el usuario desde github.com.
   - Nombre: `26.12.04-App-Conteo-Stock-en-vivo`
   - Vacío y **privado** (sin README, sin .gitignore, sin licencia).
   - El usuario pasa la URL y ahí se le cambia el `origin` al clon.
   - `gh` no está logueado en esta PC, así que no se puede crear solo.
2. **Deploy de la variante.** ¿Worker nuevo de Cloudflare ahora, o primero probamos en la PC con `npm run dev`? (sin definir todavía)

---

## 7. Para seguir en otra PC

1. Instalar Git, Node y OpenCode.
2. Clonar el repo nuevo.
3. `npm install`
4. `npm run dev` → http://localhost:5173
5. Leer este plan y el `ESTADO.md`.
6. Seguir desde la fase que diga el `ESTADO.md`.
