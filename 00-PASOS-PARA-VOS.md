# PASOS PARA VOS (sin palabras raras)

Esto es lo que tenés que hacer **una sola vez**, cuando el otro modelo empiece a construir. Son 4 cosas.

---

## Paso 1 · Crear las tablas en Supabase (5 minutos)

1. Entrá a **https://supabase.com** y abrí tu proyecto (`uwsrekhbcpccutipuwiz`).
2. En el menú de la izquierda, buscá **SQL Editor**.
3. Abrí el archivo **`04-supabase-schema.sql`** con el Bloc de notas.
4. Copiá **todo** y pegalo en la ventanita del SQL Editor.
5. Apretá el botón **Run** (o `Ctrl + Enter`).
6. Esperá unos segundos. Abajo tiene que decir `Success`.

**Cómo saber que salió bien:** en el menú de la izquierda, entrá a **Table Editor**. Tienen que aparecer 5 tablas: `usuarios`, `articulos`, `sustituciones`, `registros`, `fotos`. Y en **Storage** tiene que aparecer un balde (bucket) llamado `fotos`.

Si algo da error: no borres nada, sacale una foto a la pantalla y pasámela.

**Inmediatamente después me avisás.** Yo cargo los 128.168 artículos y las 16.259 sustituciones dentro de Supabase con un programa que ya está escrito. Eso tarda unos 5 minutos y **no lo tenés que hacer vos**. Cuando termino, la app ya sabe todas las descripciones desde el primer día.

---

## Paso 2 · Tener el repo en GitHub (2 minutos)

Ya está creado: `https://github.com/garciajesusraul/26.11.24-APP-CONTEO-STOCK`

Fijate que diga **Private** arriba, al lado del nombre. Si dice Public, entrá a **Settings → General → abajo de todo → Change visibility → Make private**.

---

## Paso 3 · Conectar Cloudflare (10 minutos)

Esto es lo que hace que la app se pueda abrir desde el celular con un link.

1. Entrá a **https://dash.cloudflare.com** y creá una cuenta gratis (si no tenés).
2. En el menú, **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Autorizá a GitHub y elegí el repo `26.11.24-APP-CONTEO-STOCK`.
4. En la pantalla de configuración poné:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
5. Antes de apretar "Save", abrí **Environment variables** y cargá estas dos (nombre y valor, cada una en su renglón):
   - `VITE_SUPABASE_URL` = `https://uwsrekhbcpccutipuwiz.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `sb_publishable_g7X-YgQ5ft30MqJwM5MK8w_sIzwlsU2`
6. **Save and Deploy**. Esperá 2 o 3 minutos.

Te va a dar un link tipo `https://26-11-app-conteo-stock.pages.dev`. **Ese es el link de la app.** Ese link lo abrís desde cualquier celular.

---

## Paso 4 · Instalarla en el celular de cada uno (1 minuto por celular)

1. Abrí el link en **Chrome** (Android) o **Safari** (iPhone).
2. Android: menú de los tres puntitos → **Agregar a la pantalla principal**.
3. iPhone: botón compartir → **Agregar a pantalla de inicio**.
4. Listo, queda el ícono como una app.

---

## Cosas que tenés que saber

- **La app necesita internet para guardar.** Si se corta, avisa y no borra lo que cargaste.
- **Nada se borra nunca.** Se acumula todo. Si contás el lunes y el martes, el Excel del martes trae las dos cosas. Exportar **no** borra: es solo una foto del momento.
- **El catálogo de descripciones y las sustituciones ya vienen cargados.** No hay que apretar ningún botón. La app arranca sabiendo todos los artículos desde el primer día.
- **La pantalla VER también se abre en la compu.** Entrás con el mismo link desde la PC y ves una tabla con todos los registros, para revisar cómodo. Se puede editar igual que en el celular.
- **El Excel con fotos** se baja desde **⚙ → Exportar a Excel**. Ojo: si hay muchas fotos puede pesar bastante y tardar un poco. Es normal.
- **Nunca** compartas el link de la app con gente de afuera: cualquiera que lo tenga puede cargar y borrar.

---

## Si algo falla

Anotá estas tres cosas y pasámelas:
1. Qué estabas haciendo.
2. Qué cartel o error apareció (foto de pantalla).
3. En qué celular y con qué navegador.
