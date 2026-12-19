# Seguimiento de reparaciones de celulares

Dos páginas:

- **admin.html** – Panel del taller: registras el equipo, se genera un folio y un ticket con QR, cambias el estado (Recibido → En revisión → Esperando refacción → En reparación → Listo → Entregado), dejas notas y avisas por WhatsApp.
- **index.html** – Página del cliente: escanea el QR del ticket, o escribe su folio + los últimos 4 dígitos de su celular, y ve cómo va su equipo.

Sin configurar nada funciona en **modo demo** (los datos se quedan en el navegador). Para usarlo de verdad:

## 1. Base de datos (Supabase, gratis)
1. Crea un proyecto en https://supabase.com
2. Ve a **SQL Editor → New query**, pega todo `supabase.sql` y dale **Run**.
3. Ve a **Authentication → Users → Add user** y crea el usuario del taller (correo y contraseña, marca *Auto Confirm User*).
   Luego en **SQL Editor** corre: `insert into public.personal (email) values ('ese@correo.com');` — solo los correos de esa tabla pueden ver y editar órdenes.
4. En **Authentication → Sign In / Providers** desactiva "Allow new users to sign up" para que nadie más pueda registrarse.
5. En **Project Settings → API** copia la *Project URL* y la *anon / publishable key*.

## 2. Configuración
Abre `config.js` y llena: nombre del negocio, dirección, WhatsApp, `SUPABASE_URL` y `SUPABASE_ANON_KEY`.

## 3. Publicarla (GitHub Pages, gratis)
1. Sube la carpeta a un repositorio de GitHub.
2. **Settings → Pages → Deploy from branch → main / root**.
3. Pon la dirección que te da (ej. `https://tuusuario.github.io/reparaciones/`) en `URL_PUBLICA` de `config.js` para que los QR apunten bien.

Panel del taller: `.../admin.html` · Clientes: `.../` (index.html)

## Seguridad
- La tabla solo la puede leer/editar quien inicie sesión en el panel.
- El cliente solo ve SU orden y solo si da el folio + últimos 4 del celular (o escanea el QR, que trae un código secreto). Nunca ve el teléfono ni el nombre completo de nadie.
- La anon key de Supabase sí va en la página; es normal y segura con estas reglas.
