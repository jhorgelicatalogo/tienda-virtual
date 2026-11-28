-- ============================================================================
-- JHORGELI - Boutique de Maquillaje y Belleza
-- Script de configuración completa para Supabase (SQL Editor)
-- Tablas en español: categorias, productos, reservas, historial_ventas
-- ============================================================================

create extension if not exists "pgcrypto";

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Tabla de categorías
create table if not exists public.categorias (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_categorias_updated_at on public.categorias;
create trigger trg_categorias_updated_at
  before update on public.categorias
  for each row
  execute function public.handle_updated_at();

-- 2. Tabla de productos
create table if not exists public.productos (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  category_id uuid references public.categorias(id) on delete set null,
  image_url text,
  image_path text,
  cost_price numeric(10, 2) check (cost_price is null or cost_price >= 0),
  retail_price numeric(10, 2) not null default 0 check (retail_price >= 0),
  wholesale_price numeric(10, 2) check (wholesale_price is null or wholesale_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  sold_count integer not null default 0 check (sold_count >= 0),
  status text not null default 'Disponible' check (status in ('Disponible', 'Reservado', 'Vendido')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_productos_category_id on public.productos(category_id);
create index if not exists idx_productos_status on public.productos(status);
create index if not exists idx_productos_created_at on public.productos(created_at desc);

drop trigger if exists trg_productos_updated_at on public.productos;
create trigger trg_productos_updated_at
  before update on public.productos
  for each row
  execute function public.handle_updated_at();

-- 3. Tabla de reservas (sin límite de días)
create table if not exists public.reservas (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.productos(id) on delete set null,
  product_name text not null,
  customer_name text not null,
  customer_phone text not null default '',
  quantity integer not null default 1 check (quantity >= 1),
  agreed_price numeric(10, 2) not null default 0 check (agreed_price >= 0),
  deposit_amount numeric(10, 2) not null default 0 check (deposit_amount >= 0),
  status text not null default 'Activa' check (status in ('Activa', 'Completada', 'Cancelada')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reservas_status on public.reservas(status);

drop trigger if exists trg_reservas_updated_at on public.reservas;
create trigger trg_reservas_updated_at
  before update on public.reservas
  for each row
  execute function public.handle_updated_at();

-- 4. Tabla de historial de ventas y contabilidad
create table if not exists public.historial_ventas (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.productos(id) on delete set null,
  reservation_id uuid references public.reservas(id) on delete set null,
  product_name text not null,
  customer_name text not null default 'Venta directa',
  quantity integer not null default 1 check (quantity >= 1),
  cost_price numeric(10, 2) check (cost_price is null or cost_price >= 0),
  list_price numeric(10, 2) not null default 0 check (list_price >= 0),
  sale_price numeric(10, 2) not null default 0 check (sale_price >= 0),
  discount_amount numeric(10, 2) not null default 0 check (discount_amount >= 0),
  deposit_amount numeric(10, 2) not null default 0 check (deposit_amount >= 0),
  net_profit numeric(10, 2),
  included_in_dashboard boolean not null default true,
  notes text not null default '',
  sold_at timestamptz not null default now()
);

create index if not exists idx_historial_ventas_sold_at on public.historial_ventas(sold_at desc);
create index if not exists idx_historial_ventas_included on public.historial_ventas(included_in_dashboard);

-- 5. Trigger inteligente de stock y estado
create or replace function public.sync_producto_status_on_stock()
returns trigger
language plpgsql
as $$
begin
  if new.stock = 0 and (tg_op = 'INSERT' or old.stock > 0) then
    new.status = 'Vendido';
  elsif tg_op = 'UPDATE' and old.stock = 0 and new.stock > 0 and new.status = 'Vendido' then
    new.status = 'Disponible';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_productos_sync_status on public.productos;
create trigger trg_productos_sync_status
  before insert or update on public.productos
  for each row
  execute function public.sync_producto_status_on_stock();

-- 6. Seguridad Row Level Security (RLS)
alter table public.categorias enable row level security;
alter table public.productos enable row level security;
alter table public.reservas enable row level security;
alter table public.historial_ventas enable row level security;

drop policy if exists "Lectura pública de categorías" on public.categorias;
create policy "Lectura pública de categorías"
  on public.categorias for select using (true);

drop policy if exists "Admin inserta categorías" on public.categorias;
create policy "Admin inserta categorías"
  on public.categorias for insert to authenticated with check (true);

drop policy if exists "Admin actualiza categorías" on public.categorias;
create policy "Admin actualiza categorías"
  on public.categorias for update to authenticated using (true) with check (true);

drop policy if exists "Admin elimina categorías" on public.categorias;
create policy "Admin elimina categorías"
  on public.categorias for delete to authenticated using (true);

drop policy if exists "Lectura pública de productos" on public.productos;
create policy "Lectura pública de productos"
  on public.productos for select using (true);

drop policy if exists "Admin inserta productos" on public.productos;
create policy "Admin inserta productos"
  on public.productos for insert to authenticated with check (true);

drop policy if exists "Admin actualiza productos" on public.productos;
create policy "Admin actualiza productos"
  on public.productos for update to authenticated using (true) with check (true);

drop policy if exists "Admin elimina productos" on public.productos;
create policy "Admin elimina productos"
  on public.productos for delete to authenticated using (true);

drop policy if exists "Admin gestiona reservas" on public.reservas;
create policy "Admin gestiona reservas"
  on public.reservas for all to authenticated using (true) with check (true);

drop policy if exists "Admin gestiona historial de ventas" on public.historial_ventas;
create policy "Admin gestiona historial de ventas"
  on public.historial_ventas for all to authenticated using (true) with check (true);

-- 7. Supabase Storage (Bucket público: product-images)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Imágenes públicas en product-images" on storage.objects;
create policy "Imágenes públicas en product-images"
  on storage.objects for select using (bucket_id = 'product-images');

drop policy if exists "Admin sube imágenes en product-images" on storage.objects;
create policy "Admin sube imágenes en product-images"
  on storage.objects for insert to authenticated with check (bucket_id = 'product-images');

drop policy if exists "Admin actualiza imágenes en product-images" on storage.objects;
create policy "Admin actualiza imágenes en product-images"
  on storage.objects for update to authenticated using (bucket_id = 'product-images') with check (bucket_id = 'product-images');

drop policy if exists "Admin elimina imágenes en product-images" on storage.objects;
create policy "Admin elimina imágenes en product-images"
  on storage.objects for delete to authenticated using (bucket_id = 'product-images');

-- 8. Categorías iniciales sugeridas
insert into public.categorias (name, slug, sort_order) values
  ('Labiales', 'labiales', 1),
  ('Rostro', 'rostro', 2),
  ('Ojos', 'ojos', 3),
  ('Skincare', 'skincare', 4),
  ('Accesorios', 'accesorios', 5)
on conflict (slug) do nothing;
