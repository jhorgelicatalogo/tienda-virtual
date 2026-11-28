import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Lock, MapPin, Menu, Search, Sparkles, Truck, X } from 'lucide-react';
import { STORE_CONFIG } from '../../config/store';
import { buildWhatsAppUrl } from '../../utils/formatters';
import TikTokIcon from '../common/TikTokIcon';
import WhatsAppIcon from '../common/WhatsAppIcon';
import CategoryCarousel from './CategoryCarousel';
import wordmarkLogo from '../../../assets/Jhorgeli_Beauty_wordmark_transparente.png';

export default function CatalogHeader({
  searchQuery,
  onSearchChange,
  categories,
  products,
  selectedCategoryId,
  onSelectCategory,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const generalWhatsappHref = buildWhatsAppUrl(
    `Hola ${STORE_CONFIG.name}! ✨ Quisiera consultar por productos de su catálogo.`
  );

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#ead2d7] bg-[#f8e9eb] shadow-sm">
        {/* Banner de bienvenida solicitado */}
        <div className="border-b border-[#ead2d7]/70 bg-gradient-to-r from-[#f8e9eb] via-cream to-[#f8e9eb] py-1 text-center px-3">
          <p className="text-[11px] font-bold text-charcoal tracking-wide sm:text-xs">
            🌸 bienvenido a mi tienda online caserito 🌸
          </p>
        </div>

        <div className="mx-auto max-w-6xl px-3.5 pt-2.5 pb-2.5 sm:px-4">
          {/* Fila superior: Menú hamburguesa + Nombre JHORGELI + Acceso directo WhatsApp */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menú"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#52634d] transition hover:bg-white/70 active:scale-95"
            >
              <Menu className="h-6 w-6 stroke-[1.8]" />
            </button>

            <div className="min-w-0 text-center flex-1">
              <h1 className="flex justify-center">
                <img src={wordmarkLogo} alt={`${STORE_CONFIG.name} Beauty`} className="h-11 w-36 object-cover object-center sm:h-14 sm:w-48" />
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-medium text-charcoal/80 sm:text-[11px]">
                <span>{STORE_CONFIG.city}</span>
                <span>·</span>
                <span>{STORE_CONFIG.shippingBanner}</span>
                <span>·</span>
                <a
                  href={STORE_CONFIG.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-bold text-rose-gold-hover hover:underline"
                  title="Abrir ubicación de la tienda en Google Maps"
                >
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span>Ver GPS Maps</span>
                </a>
              </div>
            </div>

            <a
              href={generalWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Escribir por WhatsApp"
              title="Pedir por WhatsApp"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#25D366] transition hover:bg-white/70 active:scale-95"
            >
              <WhatsAppIcon className="h-5 w-5" />
            </a>
          </div>

          {/* Barra de búsqueda blanca tipo píldora */}
          <div className="relative mt-2.5">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar productos..."
              aria-label="Buscar productos"
              className="h-11 w-full rounded-full border border-[#d8b2b9] bg-white pl-10 pr-10 text-sm text-charcoal shadow-sm placeholder:text-taupe/80 transition focus:border-[#ad6d7e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#ad6d7e]/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-taupe hover:bg-blush-header/50 hover:text-charcoal"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Carrusel circular de categorías con aros dorados */}
        <CategoryCarousel
          categories={categories}
          products={products}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={onSelectCategory}
        />
      </header>

      {/* Menú lateral desplegable */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-charcoal/45 backdrop-blur-sm"
          onClick={() => setMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Menú principal"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-[82%] max-w-xs flex-col justify-between bg-white p-5 shadow-2xl"
          >
            <div className="space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-dusty-border pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-champagne-gold/60 bg-cream text-rose-gold-hover">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-serif text-lg font-bold tracking-[0.12em] text-charcoal">
                      {STORE_CONFIG.name} 🌸
                    </p>
                    <p className="text-[11px] text-taupe">{STORE_CONFIG.subtitle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Cerrar menú"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-charcoal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Botón de ubicación GPS en Google Maps */}
              <a
                href={STORE_CONFIG.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-2xl border border-champagne-gold bg-cream/70 p-3 text-xs font-semibold text-charcoal transition hover:bg-cream active:scale-95 shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-gold-light text-rose-gold-hover">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-bold text-charcoal">Ubicación de la Tienda</p>
                    <p className="text-[10px] text-taupe">Cochabamba · Abrir en Google Maps</p>
                  </div>
                </div>
                <ExternalLink className="h-3.5 w-3.5 text-taupe" />
              </a>

              <div className="rounded-2xl border border-dusty-border bg-cream p-3 text-xs text-taupe space-y-1">
                <p className="flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-rose-gold" />
                  {STORE_CONFIG.shippingBanner}
                </p>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-taupe">
                  Categorías
                </p>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory('all');
                      setMenuOpen(false);
                    }}
                    className={`w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                      selectedCategoryId === 'all'
                        ? 'bg-blush-header/70 text-charcoal'
                        : 'text-charcoal hover:bg-cream'
                    }`}
                  >
                    Todos los productos
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        onSelectCategory(cat.id);
                        setMenuOpen(false);
                      }}
                      className={`w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
                        selectedCategoryId === cat.id
                          ? 'bg-blush-header/70 text-charcoal'
                          : 'text-charcoal hover:bg-cream'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-dusty-border pt-4 pb-safe">
              <a
                href={generalWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#11783d] bg-[#168a47] px-4 text-xs font-bold text-white transition hover:bg-[#106f39]"
              >
                <WhatsAppIcon className="h-4 w-4" />
                Pedir por WhatsApp ({STORE_CONFIG.whatsappNumber})
              </a>

              <a
                href={STORE_CONFIG.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-dusty-border bg-cream px-4 text-xs font-semibold text-charcoal"
              >
                <TikTokIcon className="h-4 w-4 text-rose-gold" />
                TikTok {STORE_CONFIG.tiktokHandle}
              </a>

              <Link
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-dusty-border bg-white px-4 text-xs font-semibold text-taupe hover:text-charcoal"
              >
                <Lock className="h-3.5 w-3.5" />
                Panel Administrador
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
