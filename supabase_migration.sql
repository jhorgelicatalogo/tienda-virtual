-- ============================================================================
-- MIGRACIÓN COMPLETA PARA JHORGELI BEAUTY EN SUPABASE (PLAN 100% GRATUITO)
-- Ejecuta este script completo en el SQL Editor de tu proyecto Supabase
-- ============================================================================

-- 1. Habilitar extensión pgcrypto para encriptación segura de contraseñas
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Tabla de Usuarios Administradores (Login por Usuario, sin Gmail)
CREATE TABLE IF NOT EXISTS admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT DEFAULT 'Jhorgeli Admin',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Función RPC segura para autenticación de Administrador
CREATE OR REPLACE FUNCTION login_admin(p_username TEXT, p_password TEXT)
RETURNS TABLE (
    id UUID,
    username TEXT,
    full_name TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT u.id, u.username, u.full_name
    FROM admin_users u
    WHERE LOWER(u.username) = LOWER(TRIM(p_username))
      AND u.password_hash = crypt(p_password, u.password_hash)
    LIMIT 1;
END;
$$;

-- Otorgar permiso de ejecución a los roles anon y authenticated
GRANT EXECUTE ON FUNCTION login_admin(TEXT, TEXT) TO anon, authenticated;

-- 4. Insertar Usuario Administrador Inicial (georgielli123 / georgielli246)
INSERT INTO admin_users (username, password_hash, full_name)
VALUES (
    'georgielli123',
    crypt('georgielli246', gen_salt('bf', 10)),
    'Jhorgeli Admin'
)
ON CONFLICT (username) DO NOTHING;

-- 5. Tabla de Categorías (en español con soporte para orden y slug)
CREATE TABLE IF NOT EXISTS categorias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Tabla de Productos (con costo base opcional y precios en Bolivianos)
CREATE TABLE IF NOT EXISTS productos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID REFERENCES categorias(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    cost_price NUMERIC(10, 2) DEFAULT NULL,
    retail_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    wholesale_price NUMERIC(10, 2) DEFAULT NULL,
    stock INT NOT NULL DEFAULT 1,
    sold_count INT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Disponible',
    image_url TEXT DEFAULT NULL,
    image_path TEXT DEFAULT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Tabla de Historial de Ventas & Contabilidad
CREATE TABLE IF NOT EXISTS historial_ventas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES productos(id) ON DELETE SET NULL,
    reservation_id UUID DEFAULT NULL,
    product_name TEXT NOT NULL,
    customer_name TEXT DEFAULT 'Venta directa',
    quantity INT NOT NULL DEFAULT 1,
    cost_price NUMERIC(10, 2) DEFAULT 0,
    list_price NUMERIC(10, 2) DEFAULT 0,
    sale_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    discount_amount NUMERIC(10, 2) DEFAULT 0,
    deposit_amount NUMERIC(10, 2) DEFAULT 0,
    net_profit NUMERIC(10, 2) NOT NULL DEFAULT 0,
    included_in_dashboard BOOLEAN NOT NULL DEFAULT true,
    notes TEXT DEFAULT '',
    sold_at TIMESTAMPTZ DEFAULT now()
);

-- 8. Tabla auxiliar de Reservas (opcional / histórico)
CREATE TABLE IF NOT EXISTS reservas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES productos(id) ON DELETE SET NULL,
    product_name TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT DEFAULT '',
    quantity INT NOT NULL DEFAULT 1,
    agreed_price NUMERIC(10, 2) DEFAULT 0,
    deposit_amount NUMERIC(10, 2) DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Activa',
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 9. Vistas en inglés para compatibilidad total con consultas API
CREATE OR REPLACE VIEW categories AS SELECT * FROM categorias;
CREATE OR REPLACE VIEW products AS SELECT * FROM productos;
CREATE OR REPLACE VIEW sales AS SELECT * FROM historial_ventas;

-- 10. Insertar Categorías Iniciales
INSERT INTO categorias (name, slug, sort_order)
VALUES
    ('Labiales', 'labiales', 1),
    ('Rostro', 'rostro', 2),
    ('Ojos', 'ojos', 3),
    ('Skincare', 'skincare', 4),
    ('Accesorios', 'accesorios', 5),
    ('General', 'general', 6)
ON CONFLICT (slug) DO NOTHING;

-- 11. Habilitar Row Level Security (RLS) en todas las tablas
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos ENABLE ROW LEVEL SECURITY;
ALTER TABLE historial_ventas ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservas ENABLE ROW LEVEL SECURITY;

-- Políticas para tablas públicas del catálogo y administración (acceso con clave anónima)
CREATE POLICY "Permitir todo en categorias" ON categorias FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permitir todo en productos" ON productos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permitir todo en historial_ventas" ON historial_ventas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Permitir todo en reservas" ON reservas FOR ALL USING (true) WITH CHECK (true);

-- Política restrictiva para admin_users (solo autenticable vía login_admin)
CREATE POLICY "Denegar acceso directo anon a admin_users" ON admin_users FOR SELECT USING (false);

-- 12. Configuración del Bucket de Supabase Storage para Imágenes (Plan Gratuito 1 GB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'product-images',
    'product-images',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Políticas de Storage para product-images
DROP POLICY IF EXISTS "Acceso publico imagenes de productos" ON storage.objects;
CREATE POLICY "Acceso publico imagenes de productos"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Subida de imagenes de productos" ON storage.objects;
CREATE POLICY "Subida de imagenes de productos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Actualizacion de imagenes de productos" ON storage.objects;
CREATE POLICY "Actualizacion de imagenes de productos"
ON storage.objects FOR UPDATE
USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Eliminacion de imagenes de productos" ON storage.objects;
CREATE POLICY "Eliminacion de imagenes de productos"
ON storage.objects FOR DELETE
USING (bucket_id = 'product-images');
