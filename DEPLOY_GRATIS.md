# Guía de Despliegue en Producción 100% GRATUITO
## JHORGELI BEAUTY — Tienda Virtual & Panel de Administración

Esta guía explica paso a paso cómo publicar la tienda en internet de forma **100% gratuita y permanente**, utilizando **Vercel** o **Netlify** para el frontend y **Supabase** para la base de datos PostgreSQL y el almacenamiento de fotos de productos.

---

### Arquitectura de Costo Cero ($0.00 / mes)
- **Frontend & Catálogo:** Vercel o Netlify (Plan Hobby Gratuito con ancho de banda y SSL HTTPS ilimitado).
- **Base de Datos & Auth:** Supabase Free Tier (500 MB de base de datos PostgreSQL, respaldos automáticos).
- **Almacenamiento de Fotos:** Supabase Storage (1 GB gratuito para fotos de productos comprimidas a ~150 KB cada una, permitiendo más de 6,000 productos con foto).
- **Autenticación Admin:** Sin Gmail ni dependencias de terceros, validado con hash criptográfico `pgcrypto` por nombre de usuario.

---

## PASO 1: Configurar Supabase (Base de Datos & Storage)

1. Ingresa a [https://supabase.com](https://supabase.com) e inicia sesión o crea una cuenta gratuita.
2. Haz clic en **"New Project"** (Nuevo Proyecto):
   - **Name:** `jhorgeli-boutique` (o el nombre que prefieras).
   - **Database Password:** Elige una contraseña segura y guárdala.
   - **Region:** Selecciona `South America (São Paulo)` o `US East` para menor latencia en Bolivia.
   - **Plan:** Free Plan ($0/month).
   - Haz clic en **"Create new project"** y espera 1 minuto a que termine de aprovisionarse.

3. Ejecutar el script SQL de migración:
   - En el menú lateral izquierdo de Supabase, entra a **"SQL Editor"**.
   - Haz clic en **"New Query"**.
   - Abre el archivo `supabase_migration.sql` ubicado en este proyecto, copia todo su contenido y pégalo en el editor de Supabase.
   - Haz clic en el botón verde **"Run"** (o presiona `Ctrl + Enter`).
   - Verás el mensaje *"Success. No rows returned"*. Las tablas, funciones de login, categorías iniciales, usuario admin y el bucket de fotos `product-images` ya están creados y listos.

4. Obtener las Claves de Conexión:
   - En el menú lateral izquierdo de Supabase, ve a **"Project Settings"** (icono de engranaje) -> **"API"**.
   - Copia los siguientes dos valores:
     - **Project URL:** Ejemplo `https://abcdefghijklm.supabase.co`
     - **Project API keys (anon / public):** Una cadena larga que empieza por `eyJh...`

---

## PASO 2: Subir los Cambios a GitHub

Tu repositorio ya está preparado en GitHub:
**`https://github.com/jhorgelicatalogo/tienda-virtual`**

Desde la terminal en tu computadora (en la carpeta del proyecto), ejecuta:
```bash
git add .
git commit -m "feat: migracion completa a supabase y preparacion para despliegue vercel"
git push origin main
```

---

## PASO 3: Desplegar en Vercel (Recomendado)

1. Ingresa a [https://vercel.com](https://vercel.com) e inicia sesión con tu cuenta de GitHub.
2. Haz clic en **"Add New..."** -> **"Project"**.
3. En la lista de repositorios de GitHub, busca **`tienda-virtual`** y haz clic en **"Import"**.
4. En la pantalla de configuración:
   - **Framework Preset:** Vite (lo detectará automáticamente).
   - **Root Directory:** `./`
   - Despliega la sección **"Environment Variables"** y agrega estas dos variables:
     - `VITE_SUPABASE_URL`: (Pega tu URL de Supabase del Paso 1)
     - `VITE_SUPABASE_ANON_KEY`: (Pega tu clave anon de Supabase del Paso 1)
5. Haz clic en **"Deploy"**.
6. En menos de 1 minuto tendrás tu enlace público oficial:
   - Ejemplo: `https://tienda-virtual-jhorgeli.vercel.app`

*(Opcional: Si prefieres Netlify, el archivo `public/_redirects` ya está incluido para que funcione idéntico).*

---

## PASO 4: Ingreso al Panel de Administración

1. Abre en tu navegador la URL de tu proyecto desplegado agregando `/admin`:
   - Ejemplo: `https://tu-proyecto.vercel.app/admin`
2. Ingresa con las credenciales maestras:
   - **Usuario:** `georgielli123`
   - **Contraseña:** `georgielli246`
3. Verás el indicador superior verde **"Supabase Conectado"** y el usuario **georgielli123**.
4. ¡Listo! Puedes agregar productos, tomar fotos directamente desde tu celular, registrar ventas y compartir el enlace de tu catálogo por WhatsApp y redes sociales.
