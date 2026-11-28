# JHORGELI — Catálogo Boutique de Maquillaje y Panel Móvil

Aplicación web e-commerce **100% mobile-first** diseñada para **JHORGELI** (*Cochabamba, Bolivia — Realizamos envíos a todo el país*), con catálogo público conectado a WhatsApp (`+591 73474354`), carrito flotante y panel de administración optimizado para gestionar inventario, precios en Bolivianos (Bs.), ventas rápidas y fotografías directamente desde el celular.

Incluye **modo dual**:
1. **Pruebas locales con XAMPP (MySQL + phpMyAdmin)** mediante servidor Express local incluido en `server/index.js`.
2. **Producción gratuita en la nube con Supabase** (Auth, PostgreSQL y Storage).

---

## Opción 1: Pruebas Locales con XAMPP (MySQL)

### 1. Importar la base de datos en phpMyAdmin
1. Abre **XAMPP Control Panel** e inicia **Apache** y **MySQL**.
2. Ingresa en tu navegador a `http://localhost/phpmyadmin`.
3. Ve a la pestaña **Importar** (o **SQL**), selecciona el archivo [`mysql_setup.sql`](./mysql_setup.sql) y ejecútalo.
   - Esto crea la base de datos `jhorgeli_db`, las tablas `admin_users`, `categories`, `products`, los triggers de stock, categorías iniciales, 3 productos de prueba y el usuario administrador local.

### 2. Iniciar la aplicación y probar desde tu PC o celular
1. Asegúrate de tener el archivo `.env` con `VITE_BACKEND_MODE=mysql` (ya incluido por defecto).
2. Ejecuta un solo comando para levantar la API de MySQL (`:4000`) y la web (`:5173`):
   ```bash
   npm run dev:xampp
   ```
3. Abre:
   - **En tu PC:** `http://localhost:5173` (catálogo) y `http://localhost:5173/admin` (panel).
   - **En tu celular (misma red Wi-Fi):** usa la IP `Network` que aparece en la terminal (por ejemplo `http://192.168.1.15:5173`). Las fotos comprimidas desde la cámara del celular se guardarán en `server/uploads/products/`.
4. **Credenciales de prueba local en `/admin`:**
   - **Correo:** `admin@jhorgeli.com`
   - **Contraseña:** `jhorgeli2026`

---

## Opción 2: Pasar a Supabase (Producción Gratuita)

Cuando termines tus pruebas en XAMPP y quieras subir la tienda gratis a internet:

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com).
2. En **SQL Editor > New query**, pega y ejecuta [`supabase_setup.sql`](./supabase_setup.sql).
3. En **Authentication > Users > Add user**, crea tu usuario administrador (marca **Auto Confirm User**).
4. En `.env` (y en las variables de entorno de Vercel/Netlify), cambia el modo a `supabase` y coloca tus credenciales de **Project Settings > API**:
   ```env
   VITE_BACKEND_MODE=supabase
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-clave-anon-publica
   ```

---

## Despliegue Gratis en Vercel o Netlify (con Supabase)

- **Vercel:** Importa el repositorio de GitHub, configura `VITE_BACKEND_MODE=supabase`, `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en *Environment Variables* y despliega. El archivo `vercel.json` ya resuelve las rutas SPA (`/admin`).
- **Netlify:** Conecta el repositorio con `npm run build` y directorio `dist`, agrega las mismas variables de entorno y despliega. El archivo `public/_redirects` ya resuelve las rutas SPA.

---

## Estructura del Proyecto

```text
├── server/
│   ├── index.js                    # API Express para pruebas con XAMPP MySQL + uploads
│   └── uploads/                    # Imágenes subidas localmente en modo MySQL
├── src/
│   ├── components/
│   │   ├── admin/                  # Login, Dashboard 2x2, Formulario, Categorías, Barra móvil
│   │   ├── catalog/                # Header, Categorías, Tarjetas, Modal, Carrito flotante
│   │   └── common/                 # StatusBadge, TikTokIcon
│   ├── config/store.js             # Datos de JHORGELI (WhatsApp 73474354, Cochabamba, TikTok)
│   ├── context/CartContext.jsx     # Carrito persistido en localStorage
│   ├── lib/supabase.js             # Selector de modo (mysql / supabase) y cliente Supabase
│   ├── pages/                      # CatalogPage (/) y AdminPage (/admin)
│   ├── services/                   # authService.js y catalogService.js (modo dual)
│   └── utils/                      # formatters.js y imageCompressor.js (WebP/JPEG max 800px)
├── mysql_setup.sql                 # Esquema completo para XAMPP phpMyAdmin
├── supabase_setup.sql              # Esquema completo con RLS y Storage para Supabase
└── .env.example                    # Plantilla de configuración
```
