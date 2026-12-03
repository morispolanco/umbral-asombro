# Colección «El Umbral del Asombro» — Sitio Full Stack (Editorial Arjé)

Aplicación web full stack lista para desplegar en **Vercel** con base de datos **PostgreSQL** (Neon, Vercel Postgres o Supabase), registro persistente de lectores fundadores y panel administrativo (`/admin`) con analítica propia de visitas e interacciones.

## Estructura del proyecto

- `public/index.html` — Sitio promocional e interactivo de la colección (9 volúmenes, anatomía del capítulo, brújula del asombro y formulario de registro).
- `public/admin.html` — Panel administrativo protegido con contraseña (analítica diaria con gráficos, volúmenes más vistos, países, dispositivos, gestión CRM de lectores y exportación a CSV).
- `public/data/catalog.js` — Catálogo completo de las 3 trilogías, 9 volúmenes y sus 113 capítulos.
- `api/readers.js` — Endpoint `POST /api/readers` para registrar o actualizar lectores interesados.
- `api/analytics/track.js` — Endpoint `POST /api/analytics/track` para registrar visitas e interacciones (con detección automática de país/ciudad mediante cabeceras nativas de Vercel).
- `api/admin/*` — Endpoints protegidos por cookie de sesión firmada (`HMAC-SHA256`) para login, analítica (`overview`), gestión de lectores (`readers`) y exportación CSV (`export`).
- `lib/db.js` — Conexión a PostgreSQL con creación automática de tablas (`readers` y `analytics_events`).
- `schema.sql` — Esquema SQL de referencia.
- `vercel.json` — Configuración de rutas limpias (`/admin`) y cabeceras sin caché para la API.

## Despliegue en Vercel (paso a paso)

1. **Subir a GitHub**: Cree un repositorio nuevo y suba el contenido de esta carpeta.
2. **Importar en Vercel**: En [vercel.com](https://vercel.com), haga clic en **Add New → Project** e importe el repositorio. (No requiere configurar comando de compilación; Vercel detecta automáticamente `public/` y `api/`).
3. **Conectar PostgreSQL**:
   - En el proyecto de Vercel, vaya a la pestaña **Storage** → **Create Database** y elija **Neon (Serverless Postgres)** o **Supabase**.
   - Al vincular la base de datos, Vercel inyectará automáticamente la variable `DATABASE_URL` (o `POSTGRES_URL`).
4. **Configurar variables de entorno** (en *Settings → Environment Variables*):
   - `ADMIN_PASSWORD`: La contraseña que usará para entrar a `/admin`.
   - `SESSION_SECRET`: Una cadena larga y aleatoria (mínimo 32 caracteres) para firmar las cookies de sesión.
5. **Redesplegar**: Haga clic en **Redeploy**. Las tablas `readers` y `analytics_events` se crearán automáticamente en la primera visita.

## Prueba local

```bash
npm install
cp .env.example .env.local
# Edite .env.local con su DATABASE_URL y ADMIN_PASSWORD
npx vercel dev
```

Luego abra:
- Sitio público: `http://localhost:3000`
- Panel administrativo: `http://localhost:3000/admin`
