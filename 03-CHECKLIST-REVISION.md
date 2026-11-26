# CHECKLIST DE REVISIÓN (uso del arquitecto)

Se corre **después de cada fase** que entregue el constructor. Nada se aprueba "porque compila".

---

## A. Higiene del repo (todas las fases)

- [ ] `git log --all -- .env.local` devuelve vacío (la clave no se subió nunca).
- [ ] `.gitignore` tiene `node_modules`, `dist`, `.env`, `.env.local`.
- [ ] `cmd /c npm run build` pasa sin errores **ni warnings de TypeScript**.
- [ ] No hay dependencias fuera de la lista permitida (`package.json`).
- [ ] No hay archivos basura: `utils2`, `test`, `copia`, `backup`, `.zip`.
- [ ] Los textos de la interfaz están en español. Cero `Save`, `Cancel`, `Loading`.
- [ ] No hay `alert()`, `confirm()` ni `console.log` sueltos en producción.

## B. Base de datos

- [ ] Las 5 tablas existen con los nombres exactos (`usuarios`, `articulos`, `sustituciones`, `registros`, `fotos`).
- [ ] Existen `fn_guardar_conteo`, `fn_buscar_duplicado`, `fn_norm_codigo`.
- [ ] Existe el bucket `fotos`.
- [ ] `articulos` tiene ~128.168 filas y ninguna descripción vacía.
- [ ] `sustituciones` tiene ~16.259 filas.
- [ ] Un `insert` de prueba con sector `A` y `fila = 8` **falla** (el constraint funciona).
- [ ] Un `insert` con sector `E`, `casillero = 11` **falla**.
- [ ] Un `insert` con sector `ESCOBILLAS` y `columna = 2` **falla**.

## C. Pantalla CARGA

- [ ] Se lee sin zoom en un celular de 6". Ningún texto menor a 18 px.
- [ ] No hay scroll horizontal.
- [ ] Los 3 botones de abajo (GUARDAR / VER / SIG) quedan visibles sin scrollear.
- [ ] Sector A-D: pide Columna 0..8 y Fila 1..7.
- [ ] Sector E: el control dice **CASILLERO** y ofrece 1..10; Fila llega a 12; I/C/D no aparecen.
- [ ] Sector Escobillas: Columna y Fila en gris; con Sector + Cantidad ya deja guardar.
- [ ] I/C/D es opcional en A-D y Escobillas.
- [ ] Faltando un obligatorio: se pinta rojo, sale el cartel y no guarda.
- [ ] El código rechaza guiones y minúsculas.
- [ ] El teclado propio es más alto que ancho, con los números arriba y A-Z abajo.
- [ ] La grilla de cantidad ocupa la pantalla, va 1..50 y tiene "51 a 100".
- [ ] Las flechas de cantidad no bajan de 1.
- [ ] SIG mantiene usuario y ubicación, limpia el resto.
- [ ] VER pregunta si guardar antes de irse.
- [ ] Al tocar GUARDAR: el botón se desactiva, dice `GUARDANDO…` y la barra de progreso recorre el botón.
- [ ] Al terminar: `GUARDADO ✔` en verde claro, y tocarlo de nuevo no guarda dos veces.
- [ ] Si se agrega una foto después de guardado, el botón vuelve a `GUARDAR` y **actualiza** el mismo registro (no crea otro ni suma).

## D. Reglas de negocio

- [ ] Código vacío → `ARTICULO VACIO 001`; el siguiente `002`.
- [ ] Borrar el 001 y cargar otro vacío → sale `003` (no reutiliza).
- [ ] **Dos celulares a la vez** con código vacío → `00X` y `00Y` distintos. (Probar de verdad, no confiar.)
- [ ] `90915yzzd2` trae `FILTRO DE ACEITE`.
- [ ] `90915 yzzd2` (con espacio) también lo trae.
- [ ] Código repetido → cartel con ubicación, usuario, fecha y fotos del existente.
- [ ] Al sumar: `cantidad` sube, `cantidad_inicial` no cambia, `sumas` tiene el objeto con usuario y fecha.
- [ ] Un código de la lista de sustituciones → cartel ámbar y `tiene_sustitucion = true`.
- [ ] Los vacíos nunca disparan duplicado.
- [ ] La descripción a mano no se pisa cuando aparece la automática.
- [ ] La descripción y la sustitución se piden a Supabase. Con Google bloqueado (DevTools → Network → block `docs.google.com`) la app sigue funcionando igual.
- [ ] No existe ningún botón de vaciar, reiniciar ni "cerrar el día".
- [ ] No existe ningún botón de sincronizar catálogo en la app.
- [ ] La app recién abierta, sin tocar nada, ya resuelve descripciones y sustituciones (catálogo precargado).

## E. Fotos

- [ ] Abre la cámara del celular (no la galería) en Android.
- [ ] Cada foto pesa menos de 300 KB.
- [ ] Se pueden sacar varias y se ven con `‹ 1/3 ›`.
- [ ] Borrar una foto pendiente funciona.
- [ ] Al guardar, el archivo queda en el bucket y la fila en `fotos` con `orden` correcto.
- [ ] Si el artículo ya tenía fotos, las nuevas se **suman**.
- [ ] Al borrar un registro se borran también los archivos del bucket (verificar en Storage, no solo en la tabla).

## F. Pantalla VER

- [ ] Abre con los **últimos 50** registros.
- [ ] `Cargar más` agrega 50 más, sin perder los anteriores.
- [ ] Cuando no hay más, el botón desaparece y aparece `No hay más registros.`
- [ ] No hay botones HOY / TODO.
- [ ] Busca por código, por descripción automática y por descripción manual, mientras se escribe.
- [ ] No distingue mayúsculas ni tildes.
- [ ] La búsqueda funciona con más de 50 registros cargados (no filtra solo lo visible).
- [ ] El resumen de abajo dice `50 de N registros` y cambia con el filtro.
- [ ] El más nuevo aparece arriba.
- [ ] **En compu (≥900 px):** se ve tabla con FOTO, FECHA/HORA, USUARIO, CÓDIGO, DESCRIPCIÓN, CANT., UBICACIÓN, SUSTITUCIÓN, SUMADO, ACCIONES.
- [ ] **En compu:** encabezado de tabla fijo, filas alternadas, sin scroll horizontal, letra legible.
- [ ] **En compu:** el editor se abre como ventana centrada, no a pantalla completa.
- [ ] **En celular:** se ven tarjetas, no tabla.
- [ ] Editar cantidad y ubicación guarda bien.
- [ ] Borrar pide confirmación y desaparece de la lista.
- [ ] Si otro celular carga algo, la lista se actualiza sola (o al menos al volver a entrar).

## G. Opciones y Excel

- [ ] Modo oscuro se mantiene al recargar.
- [ ] Los 5 tamaños de letra se mantienen al recargar y no rompen el layout.
- [ ] El Excel tiene las 20 columnas en el orden pedido.
- [ ] Las fechas salen en hora Argentina, no en UTC.
- [ ] La columna DETALLE DE SUMAS muestra `+N usuario fecha`.
- [ ] Las fotos se ven dentro del Excel.
- [ ] Abre bien en Excel de escritorio y en Google Sheets.
- [ ] Se comparte por WhatsApp desde el celular.
- [ ] Si no hay fotos, el Excel igual se genera.
- [ ] El Excel trae **todos los días**, no solo el día de hoy.
- [ ] Exportar **no borra nada**: al volver a la app, VER sigue mostrando lo mismo.
- [ ] Exportar dos veces seguidas genera dos archivos y la base queda igual.

## G2. Acumulación

- [ ] El Excel ordena del más viejo al más nuevo.
- [ ] La fecha y hora de cada registro es la del momento real de carga (hora Argentina).

## G3. Responsive

- [ ] En compu la pantalla de carga queda centrada de 520 px, sin estirarse.
- [ ] En compu el teclado propio y la grilla se ven como panel centrado (380x660).
- [ ] En ningún tamaño aparece scroll horizontal.
- [ ] Con el celular en horizontal no se rompe (puede pedir girar, pero no explota).

## H. Robustez

- [ ] Con el avión activado (sin internet) al tocar GUARDAR: cartel claro y **no se borra** lo cargado.
- [ ] Recargar la página con el formulario a medio llenar: no rompe (puede perder lo escrito, pero no queda en un estado raro).
- [ ] Números grandes: cantidad 9999 no rompe el layout.
- [ ] Descripción de 200 caracteres no desborda la tarjeta.
- [ ] Código de 30 caracteres entra en el campo.
- [ ] Nombres de usuario con tilde (Martín, Nicolás) se guardan y muestran bien.
- [ ] El teléfono en horizontal no rompe (puede pedir girar, pero no explota).

## I. Seguridad mínima

- [ ] RLS activo en las 5 tablas.
- [ ] Las políticas existen (no hay tabla abierta sin política).
- [ ] El `.env.local` no está en el repo ni en el historial.
- [ ] El README explica los riesgos (sin login).

---

## Veredicto

- **Aprobado**: todo lo anterior en verde.
- **Aprobado con observaciones**: fallas cosméticas (un margen, un color) que no afectan datos.
- **Rechazado**: cualquier falla en D (reglas de negocio), E (fotos) o F (borrado). Esas se rehacen antes de seguir.
