import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, MapPin, Package, RefreshCw, Sparkles, Truck, Users } from 'lucide-react';
import CatalogHeader from '../components/catalog/CatalogHeader';
import ProductCard from '../components/catalog/ProductCard';
import ProductDetailModal from '../components/catalog/ProductDetailModal';
import TikTokIcon from '../components/common/TikTokIcon';
import WhatsAppIcon from '../components/common/WhatsAppIcon';
import { STORE_CONFIG } from '../config/store';
import { DEMO_CATEGORIES, DEMO_PRODUCTS } from '../data/demoData';
import { isMysqlMode, isSupabaseConfigured } from '../lib/supabase';
import { fetchCategories, fetchPublicProducts } from '../services/catalogService';
import { buildWhatsAppUrl } from '../utils/formatters';

export default function CatalogPage() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isDemoPreview, setIsDemoPreview] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [purchaseMode, setPurchaseMode] = useState('unidad'); // 'unidad' | 'mayor'
  const [activeProduct, setActiveProduct] = useState(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    setIsDemoPreview(false);

    if (!isMysqlMode && !isSupabaseConfigured) {
      setCategories(DEMO_CATEGORIES);
      setProducts(DEMO_PRODUCTS);
      setIsDemoPreview(true);
      setLoading(false);
      return;
    }

    try {
      const [cats, prods] = await Promise.all([
        fetchCategories(),
        fetchPublicProducts(),
      ]);
      setCategories(cats);
      setProducts(prods);
    } catch (err) {
      console.error('Error cargando catálogo:', err);
      setErrorMsg(
        err?.message ||
          'No pudimos cargar el catálogo en este momento. Intenta actualizar.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCategory =
        selectedCategoryId === 'all' || item.category_id === selectedCategoryId;

      if (!matchesCategory) return false;
      if (!q) return true;

      const nameMatch = item.name?.toLowerCase().includes(q);
      const descMatch = item.description?.toLowerCase().includes(q);
      const catMatch = item.categories?.name?.toLowerCase().includes(q);
      return nameMatch || descMatch || catMatch;
    });
  }, [products, selectedCategoryId, searchQuery]);

  const generalWhatsappHref = buildWhatsAppUrl(
    `Hola *${STORE_CONFIG.name}*! ✨ Quisiera consultar por productos ${
      purchaseMode === 'mayor' ? 'por mayor' : 'por unidad'
    } de su catálogo.`
  );

  return (
    <div className="min-h-screen bg-canvas-bg text-charcoal flex flex-col">
      <CatalogHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        categories={categories}
        products={products}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={setSelectedCategoryId}
      />

      {isDemoPreview && (
        <div className="mx-auto mt-3 w-full max-w-6xl px-3.5 sm:px-4">
          <div className="rounded-2xl border border-ambercream-border bg-ambercream-bg px-4 py-2.5 text-xs text-ambercream-text flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Modo vista previa:</strong> Configura XAMPP MySQL o Supabase en{' '}
              <code className="font-mono font-semibold">.env</code>.
            </span>
            <Link
              to="/admin"
              className="font-bold underline underline-offset-2 hover:opacity-80"
            >
              Ir a /admin
            </Link>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-3 pt-3.5 pb-12 sm:px-4">
        {/* Selector de 2 opciones para clientes: Por Unidad | Por Mayor */}
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <div
            role="tablist"
            aria-label="Modalidad de precio"
            className="grid w-full grid-cols-2 rounded-full border border-champagne-gold/55 bg-white p-1 shadow-sm sm:w-auto sm:min-w-[290px]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={purchaseMode === 'unidad'}
              onClick={() => setPurchaseMode('unidad')}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold transition ${
                purchaseMode === 'unidad'
                  ? 'bg-wa-green text-white shadow-sm'
                  : 'text-taupe hover:text-charcoal'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              Por Unidad
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={purchaseMode === 'mayor'}
              onClick={() => setPurchaseMode('mayor')}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold transition ${
                purchaseMode === 'mayor'
                  ? 'bg-wa-green text-white shadow-sm'
                  : 'text-taupe hover:text-charcoal'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Por Mayor
            </button>
          </div>

          {(searchQuery || selectedCategoryId !== 'all') && (
            <div className="flex items-center gap-3 text-xs text-taupe ml-auto">
              <span>
                {loading
                  ? 'Buscando...'
                  : `${filteredProducts.length} ${
                      filteredProducts.length === 1 ? 'resultado' : 'resultados'
                    }`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategoryId('all');
                }}
                className="font-semibold text-rose-gold hover:text-rose-gold-hover"
              >
                Ver todos
              </button>
            </div>
          )}
        </div>

        {/* Estado de error */}
        {errorMsg && (
          <div className="rounded-3xl border border-soldrose-border bg-soldrose-bg p-6 text-center space-y-3">
            <p className="text-sm font-medium text-soldrose-text">{errorMsg}</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={loadCatalog}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-rose-gold px-5 py-2 text-xs font-bold text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reintentar
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setCategories(DEMO_CATEGORIES);
                  setProducts(DEMO_PRODUCTS);
                  setIsDemoPreview(true);
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-dusty-border bg-white px-4 py-2 text-xs font-semibold text-charcoal"
              >
                Ver demo visual
              </button>
            </div>
          </div>
        )}

        {/* Skeleton de carga */}
        {loading && !errorMsg && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl bg-white p-2.5 shadow-sm animate-pulse"
              >
                <div className="aspect-square w-full rounded-xl bg-blush-header/40" />
                <div className="mt-2.5 space-y-2">
                  <div className="h-3.5 w-4/5 rounded-full bg-dusty-border/50" />
                  <div className="h-4 w-16 rounded-full bg-dusty-border/60" />
                  <div className="h-9 w-full rounded-full bg-dusty-border/40" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Lista vacía */}
        {!loading && !errorMsg && filteredProducts.length === 0 && (
          <div className="rounded-3xl border border-dusty-border bg-white px-6 py-14 text-center">
            <Sparkles className="mx-auto h-9 w-9 text-rose-gold/60" />
            <h2 className="mt-3 font-serif text-lg font-semibold text-charcoal">
              No encontramos productos
            </h2>
            <p className="mt-1 text-xs text-taupe">
              Prueba con otra palabra clave o explora otra categoría del catálogo.
            </p>
          </div>
        )}

        {/* Cuadrícula de productos: 2 en móvil, 3 en tablet, 4 en escritorio */}
        {!loading && !errorMsg && filteredProducts.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                purchaseMode={purchaseMode}
                onOpenDetail={setActiveProduct}
              />
            ))}
          </div>
        )}
      </main>

      {/* Pie de página boutique */}
      <footer className="border-t border-dusty-border bg-gradient-to-b from-[#EAD5C7]/60 to-[#DFC4B2]/75 px-4 py-7">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <div>
            <p className="font-serif text-lg font-bold tracking-[0.14em] text-charcoal">
              {STORE_CONFIG.name} 🌸
            </p>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-xs text-taupe sm:justify-start">
              <MapPin className="h-3.5 w-3.5 text-rose-gold" />
              {STORE_CONFIG.city} · <Truck className="h-3.5 w-3.5 text-rose-gold" />{' '}
              {STORE_CONFIG.shippingBanner}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={STORE_CONFIG.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-champagne-gold bg-cream px-4 py-2 text-xs font-bold text-charcoal transition hover:bg-white shadow-sm"
              title="Ver ubicación de la tienda en Google Maps"
            >
              <MapPin className="h-3.5 w-3.5 text-rose-gold" />
              Ubicación GPS
            </a>

            <a
              href={generalWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-champagne-gold bg-wa-green px-4 py-2 text-xs font-bold text-white transition hover:bg-wa-green-hover"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" />
              WhatsApp {STORE_CONFIG.whatsappNumber}
            </a>

            <a
              href={STORE_CONFIG.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-dusty-border bg-white px-4 py-2 text-xs font-semibold text-charcoal transition hover:border-rose-gold"
            >
              <TikTokIcon className="h-3.5 w-3.5 text-rose-gold" />
              TikTok
            </a>

            <Link
              to="/admin"
              aria-label="Acceso administrador"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-dusty-border bg-white px-3.5 py-2 text-xs font-medium text-taupe transition hover:border-rose-gold hover:text-charcoal"
            >
              <Lock className="h-3.5 w-3.5" />
              Admin
            </Link>
          </div>
        </div>
      </footer>

      {/* Modal de detalle del producto */}
      <ProductDetailModal
        product={activeProduct}
        initialMode={purchaseMode}
        onClose={() => setActiveProduct(null)}
      />
    </div>
  );
}
