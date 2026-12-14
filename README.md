# Felicitación de cumpleaños con QR ♥

Una persona escanea un código QR y abre una felicitación con portada, galería de fotos, carta y mensaje final, con música de fondo opcional.
Todo el contenido se gestiona desde un panel privado (`/admin`) pensado para usarse desde el móvil.

- **Página pública:** `https://TU-PROYECTO.vercel.app`
- **Panel:** `https://TU-PROYECTO.vercel.app/admin`

> `TU-PROYECTO` es un ejemplo. La URL real te la da Vercel al desplegar (paso 4).

Tecnología: Next.js 15.5 (App Router), React 19, TypeScript, Tailwind CSS v4, Supabase (base de datos, login y fotos) y Vercel (alojamiento).

---

## Índice

1. [Estructura del proyecto](#1-estructura-del-proyecto)
2. [Configurar Supabase](#2-configurar-supabase)
3. [GitHub](#3-github)
4. [Desplegar en Vercel](#4-desplegar-en-vercel)
5. [Probar en tu ordenador (opcional)](#5-probar-en-tu-ordenador-opcional)
6. [Lista de pruebas manuales](#6-lista-de-pruebas-manuales)
7. [Guía para el administrador (sin tecnicismos)](#7-guía-para-el-administrador-sin-tecnicismos)
8. [Seguridad](#8-seguridad)
9. [Problemas frecuentes](#9-problemas-frecuentes)

---

## 1. Estructura del proyecto

```
felicitacion-cumpleanos/
├── supabase/
│   ├── config.jsonc               ← configuración de la CLI de Supabase (sin claves)
│   └── migrations/
│       ├── 0001_init.sql          ← tablas, permisos, bucket de fotos
│       └── 0002_music.sql         ← música: columna music_path y bucket "audio"
├── src/
│   ├── middleware.ts              ← refresca la sesión y protege /admin
│   ├── app/
│   │   ├── layout.tsx             ← fuentes, metadatos, favicon
│   │   ├── globals.css            ← colores, papel, polaroids, animaciones
│   │   ├── page.tsx               ← página pública "/"
│   │   ├── loading.tsx            ← pantalla de carga
│   │   ├── icon.svg               ← favicon de corazón
│   │   └── admin/
│   │       ├── page.tsx           ← panel (solo administradores)
│   │       └── login/page.tsx     ← inicio de sesión
│   ├── components/
│   │   ├── greeting/              ← portada, galería, carta, final, corazones, música
│   │   └── admin/                 ← panel, fotos, música, QR, formulario de login
│   └── lib/
│       ├── supabase/              ← clientes de navegador, servidor y middleware
│       ├── data.ts                ← carga de la felicitación para "/"
│       ├── image.ts               ← compresión y subida de archivos con progreso
│       ├── audio.ts               ← validación de canciones (MP3/M4A/AAC)
│       ├── env.ts                 ← lectura segura de variables de entorno
│       └── types.ts
├── .env.example                   ← plantilla de variables (sin valores)
└── package.json
```

---

## 2. Configurar Supabase

### 2.1 Crear el proyecto
1. Entra en <https://supabase.com> → **New project**.
2. Pon un nombre, una contraseña de base de datos (guárdala) y la región más cercana (p. ej. *West EU*).
3. Espera a que termine de crearse (1-2 minutos).

### 2.2 Crear las tablas y permisos
Hay dos migraciones y se aplican **en orden**: `0001_init.sql` y después `0002_music.sql`.

**Con la CLI** (lo que se usa en este proyecto, ya vinculado):

```bash
npx supabase login                     # una vez, en una terminal normal
npx supabase link --project-ref TU_REF # una vez
npx supabase db push --remote          # aplica las migraciones pendientes
```

**O a mano:** en **SQL Editor** → **New query**, pega el contenido completo de
[`0001_init.sql`](supabase/migrations/0001_init.sql), pulsa **Run**, y repite con
[`0002_music.sql`](supabase/migrations/0002_music.sql).

Las dos se pueden volver a ejecutar sin problema: no borran datos ni duplican nada.

### 2.3 Cerrar el registro público
**Authentication → Sign In / Providers** (en versiones antiguas: *Authentication → Settings*):
desactiva **Allow new users to sign up** y guarda.
Así nadie puede crearse una cuenta por su cuenta.

### 2.4 Crear el usuario del administrador
1. **Authentication → Users → Add user → Create new user**.
2. Escribe su correo y una contraseña.
3. Marca **Auto Confirm User** y pulsa **Create user**.

### 2.5 Darle permisos de administrador
En **SQL Editor**, ejecuta esta línea cambiando el correo:

```sql
insert into public.admins (user_id) select id from auth.users where email = 'CORREO_DE_MI_HERMANO';
```

Debe decir *Success. 1 row affected*. Si dice *0 rows*, el correo no coincide con el usuario creado en 2.4.

### 2.6 Copiar las claves
**Project Settings → API** (o **Data API / API Keys**):
- **Project URL** → será `NEXT_PUBLIC_SUPABASE_URL`
- **anon public** (o la *publishable key*, que empieza por `sb_publishable_`) → será `NEXT_PUBLIC_SUPABASE_ANON_KEY`

> ⚠️ **Nunca** copies la clave `service_role` (ni la `sb_secret_…`). Este proyecto no la necesita.

---

## 3. GitHub

El código ya está en <https://github.com/ErwinGonzalezBonilla/felicitacion-cumpleanos> (rama `main`).

> El repositorio está **público**. No contiene claves ni contenido personal (eso vive en Supabase), pero si lo prefieres privado:
> GitHub → **Settings → General → Danger Zone → Change visibility → Private**. Vercel funciona igual con repos privados.

Para subir cambios futuros desde la carpeta del proyecto:

```bash
git add -A
git commit -m "Describe el cambio"
git push
```

Si algún día hubiera que subirlo a un repositorio nuevo y vacío:

```bash
git remote set-url origin https://github.com/USUARIO/felicitacion-cumpleanos.git
git push -u origin main
```

---

## 4. Desplegar en Vercel

1. Entra en <https://vercel.com> con tu cuenta de GitHub → **Add New… → Project**.
2. Importa el repositorio `felicitacion-cumpleanos`. Vercel detecta Next.js solo; no cambies nada del *build*.
3. Despliega **Environment Variables** y añade:

   | Nombre | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL de Supabase (paso 2.6) |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | clave anon / publishable (paso 2.6) |
   | `NEXT_PUBLIC_SITE_URL` | déjala vacía de momento |

4. Pulsa **Deploy** y espera a que termine.
5. Copia la URL que te da Vercel (p. ej. `https://felicitacion-cumpleanos-xxxx.vercel.app`).
6. **Settings → Environment Variables** → edita `NEXT_PUBLIC_SITE_URL` con esa URL, **sin barra al final**.
7. **Deployments** → en el último, menú `⋯` → **Redeploy** (las variables `NEXT_PUBLIC_…` solo se aplican al volver a desplegar).
8. En Supabase: **Authentication → URL Configuration**:
   - **Site URL**: tu URL de Vercel.
   - **Redirect URLs**: añade `https://TU-URL.vercel.app/**`.

Listo:
- Pública: `https://TU-URL.vercel.app`
- Panel: `https://TU-URL.vercel.app/admin`

> Si cambias de dominio más adelante, actualiza `NEXT_PUBLIC_SITE_URL`, vuelve a desplegar y **genera de nuevo el QR**.

---

## 5. Probar en tu ordenador (opcional)

Requisitos: Node.js 20.9 o superior.

```bash
npm install
cp .env.example .env.local     # en Windows: copy .env.example .env.local
# rellena .env.local con la URL y la clave anon de Supabase
npm run dev
```

Abre <http://localhost:3000> y <http://localhost:3000/admin>.

Comprobaciones de calidad (deben pasar sin errores, también sin `.env.local`):

```bash
npm run lint
npx tsc --noEmit
npm run build
```

> Un QR generado en local apunta a `localhost` y **no funciona en otros móviles**. El panel lo avisa.

---

## 6. Lista de pruebas manuales

Hazla una vez desplegado en Vercel, con un móvil y, a ser posible, un segundo móvil.

### Antes de configurar nada
- [ ] Abrir la URL pública → se ve **«La sorpresa se está preparando ♥»** (nunca una pantalla de error).

### Acceso al panel
- [ ] Abrir `/admin` sin sesión → redirige a `/admin/login`.
- [ ] Contraseña incorrecta → mensaje «Correo o contraseña incorrectos».
- [ ] Entrar con el usuario administrador → se ve el panel con el aviso **OCULTA**.
- [ ] (Opcional) Entrar con un usuario que **no** esté en la tabla `admins` → «Esta cuenta no tiene permisos» y botón de cerrar sesión.

### Datos y carta
- [ ] Rellenar nombre, título, mensaje de portada, mensaje final y firma → el aviso inferior dice «Tienes cambios sin guardar».
- [ ] Intentar cerrar la pestaña o recargar → el navegador avisa de cambios sin guardar.
- [ ] Escribir la carta con varios saltos de línea → la vista previa los respeta.
- [ ] Pulsar **Guardar cambios** → «Guardando…» y luego «Todo guardado ✓».
- [ ] Recargar el panel → los textos siguen ahí.

### Fotos
- [ ] **Añadir fotos** desde la galería eligiendo varias a la vez → miniatura y barra de progreso en cada una.
- [ ] Hacer una foto con la cámara desde el mismo botón → se sube bien y **no sale girada**.
- [ ] Intentar subir algo que no sea imagen (p. ej. un PDF) → mensaje claro de error.
- [ ] Mover fotos con **Subir / Bajar** → el orden se mantiene tras recargar.
- [ ] Marcar una foto con la **estrella** → queda resaltada.
- [ ] Escribir un pie de foto → **Guardar cambios** → se mantiene tras recargar.
- [ ] **Eliminar** una foto → pide confirmación y desaparece. En Supabase → *Storage → photos* el archivo ya no está.

### Música
- [ ] Pestaña **Música** → **Subir canción** con un MP3 o M4A → barra de progreso → aparece un reproductor y suena.
- [ ] Intentar subir algo que no sea audio, o de más de 15 MB → mensaje claro de error.
- [ ] **Reemplazar** con otra canción → suena la nueva. En Supabase → *Storage → audio* solo queda un archivo.
- [ ] **Eliminar** → pide confirmación, desaparece el reproductor y el archivo ya no está en *Storage → audio*.
- [ ] En la página pública: al abrirla **no suena nada**; al pulsar **Comenzar** empieza suave (fundido) y se repite.
- [ ] El botón redondo de abajo a la derecha silencia y vuelve a activar la música.
- [ ] En iPhone: probar con el interruptor de silencio activado y desactivado.
- [ ] Bloquear el móvil o cambiar de app → la música se pausa; al volver, sigue.
- [ ] Sin música subida → la felicitación funciona igual que antes y no aparece el botón.

### Vista previa y publicación
- [ ] Con la felicitación **OCULTA**, pulsar **Ver felicitación** → se ve con la etiqueta «Vista previa · OCULTA».
- [ ] En otro móvil (o en una ventana de incógnito) → se ve «La sorpresa se está preparando».
- [ ] Activar el interruptor → el aviso pasa a **PUBLICADA**.
- [ ] En el otro móvil, recargar → ya se ve la felicitación completa.

### Página pública (en iPhone y en Android)
- [ ] Portada: «Feliz cumpleaños», nombre, mensaje y corazón latiendo; botón **Comenzar**.
- [ ] Galería: deslizar con el dedo y con las flechas; el contador cambia (p. ej. 2 / 5); se ven los pies de foto.
- [ ] Carta: letra manuscrita, saltos de línea respetados y firma.
- [ ] Final: foto destacada, mensaje final, lluvia de corazones; **Ver de nuevo** vuelve a la portada.
- [ ] Nada queda tapado por la muesca ni por la barra inferior del iPhone; no hay scroll lateral.

### QR
- [ ] Pestaña **QR**: la dirección mostrada es la de Vercel (no `localhost`) y no aparece el aviso amarillo.
- [ ] **Descargar PNG** → se guarda la imagen.
- [ ] Escanear el QR con **otro móvil** → abre la felicitación publicada.
- [ ] Solo después de esto, imprimir el QR.

---

## 7. Guía para el administrador (sin tecnicismos)

### Entrar
1. Abre en el móvil la dirección del panel (termina en **/admin**).
2. Escribe tu correo y tu contraseña y pulsa **Entrar**.
3. Arriba verás un recuadro de color:
   - **Amarillo, «OCULTA»:** nadie más puede verla todavía. Puedes trabajar tranquilo.
   - **Verde, «PUBLICADA»:** quien escanee el QR la ve.

### Escribir los textos (pestaña «Datos»)
- Escribe el nombre de quien cumple años, un título si quieres, un saludo para la portada, el mensaje final y tu nombre para la firma.
- Cuando termines, pulsa el botón rosa de abajo: **Guardar cambios**.

### Subir fotos (pestaña «Fotos»)
1. Pulsa **Añadir fotos**. Puedes elegir **varias a la vez** de la galería o hacer una foto en ese momento.
2. Espera a que cada foto termine (verás una barrita que se llena).
3. Para cambiar el orden, usa **Subir** y **Bajar**. La foto número 1 es la primera que se verá.
4. Pulsa la **estrella** (**Destacar**) en la foto que quieras que salga al final, junto al último mensaje. Si no eliges ninguna, saldrá la primera.
5. Si quieres, escribe debajo de cada foto un pequeño texto (pie de foto). Para que se guarde, pulsa **Guardar cambios**.
6. Para quitar una foto, pulsa **Eliminar** y confirma.

Las fotos, el orden y la estrella se guardan solos al momento. Los textos y los pies de foto se guardan con el botón **Guardar cambios**.

### Escribir la carta (pestaña «Carta»)
- Escribe la carta como quieras. Los saltos de línea (los «Intro») se respetan.
- Debajo verás cómo queda de verdad, sobre el papel.
- Pulsa **Guardar cambios**.

### Poner música (pestaña «Música», opcional)
1. Pulsa **Subir canción** y elige el archivo (MP3 o M4A, máximo 15 MB).
   - En iPhone, la canción tiene que estar en la app **Archivos** (las canciones de Apple Music no se pueden elegir).
2. Espera a que termine la barrita. Aparece un reproductor para escucharla.
3. Para cambiarla, pulsa **Reemplazar**. Para quitarla, **Eliminar**.

La música se guarda sola al momento. En la felicitación empieza a sonar cuando se pulsa **Comenzar**
(los móviles no dejan que suene sola al abrir la página) y se puede silenciar con el botón redondo de abajo.

### Ver cómo queda
- Pulsa **Ver felicitación**. Se abre en otra pestaña. Aunque esté oculta, tú la puedes ver porque has entrado con tu cuenta.

### Publicar
- Cuando esté todo listo, toca el interruptor del recuadro de arriba. Pasará a verde: **PUBLICADA**.
- Si quieres esconderla otra vez, vuelve a tocarlo.

### El código QR (pestaña «QR»)
1. Pulsa **Descargar PNG**.
2. En iPhone, si se abre la imagen en vez de descargarse, mantén el dedo encima y elige **«Guardar en Fotos»**.
3. **Muy importante:** antes de imprimirlo, publica la felicitación y escanea el QR con **otro móvil** para comprobar que se abre bien.

### Si algo sale mal
- Si aparece un mensaje en rojo, léelo: suele decir qué pasa (por ejemplo, sin conexión). Vuelve a intentarlo.
- Si dice que la sesión ha caducado, pulsa **Cerrar sesión** y vuelve a entrar.

---

## 8. Seguridad

- Solo se usa la clave **anon/publishable**. La seguridad la aplica Supabase con **Row Level Security**:
  - Los visitantes solo pueden leer la felicitación y sus fotos **si está publicada**.
  - Solo los usuarios de la tabla `admins` pueden leer siempre y modificar.
  - Nadie puede añadirse a `admins` desde la web: solo desde el SQL Editor.
- Fotos: el bucket `photos` es público **solo para abrir una foto por su enlace**. Los nombres son UUID aleatorios (imposibles de adivinar) y nadie puede **listar** el bucket. Solo los administradores pueden subir, cambiar o borrar fotos. Máximo 10 MB y solo JPG, PNG y WebP. El panel comprime las fotos antes de subirlas (máx. 2000 px, JPEG).
- Al borrar una foto desde el panel, se borra también el archivo del almacenamiento.
- Música: bucket `audio` con las mismas reglas (lectura por URL, sin listado, escritura solo admins), máximo 15 MB y solo MP3/M4A/AAC. Al reemplazar o eliminar la canción se borra el archivo anterior.
- La web tiene `noindex`: no aparecerá en Google.
- Los archivos `.env*` (salvo `.env.example`) están en `.gitignore` y nunca se suben a GitHub.

---

## 9. Problemas frecuentes

| Síntoma | Causa probable y solución |
|---|---|
| La web pública siempre dice «La sorpresa se está preparando» | No está **publicada**, faltan variables en Vercel o no se volvió a desplegar después de añadirlas. |
| `/admin` dice «Falta configurar Supabase» | Faltan `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` en Vercel → añadirlas y **Redeploy**. |
| «Esta cuenta no tiene permisos» | Falta ejecutar la línea `insert into public.admins …` (paso 2.5) con el correo exacto. |
| «Falta la felicitación en la base de datos» | No se ejecutó la migración SQL. Vuelve a ejecutar `0001_init.sql`. |
| Error al subir fotos | Comprueba que la migración creó el bucket `photos` (Storage) y que el usuario está en `admins`. |
| El QR muestra la dirección equivocada | Revisa `NEXT_PUBLIC_SITE_URL` en Vercel, haz **Redeploy** y descarga el QR otra vez. |
| No suena la música | Comprueba que hay canción en la pestaña **Música** y que se ha pulsado **Comenzar**. En iPhone, revisa el volumen y el interruptor de silencio. |
| Error al subir la música | Comprueba que se aplicó `0002_music.sql` (debe existir el bucket `audio` en Storage) y que el archivo es MP3/M4A/AAC de menos de 15 MB. |
| «Esta cuenta aún no está confirmada» | En Supabase → Authentication → Users, confirma el usuario (o vuelve a crearlo con *Auto Confirm User*). |
