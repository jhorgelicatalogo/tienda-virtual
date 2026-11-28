import { useEffect, useState } from 'react';
import { Minus, PackageCheck, Plus, Sparkles, X } from 'lucide-react';
import {
  buildSingleProductWhatsAppMessage,
  buildWhatsAppUrl,
  formatBs,
} from '../../utils/formatters';
import StatusBadge from '../common/StatusBadge';
import WhatsAppIcon from '../common/WhatsAppIcon';

export default function ProductDetailModal({
  product,
  initialMode = 'unidad',
  onClose,
}) {
  const [quantity, setQuantity] = useState(1);
  const [mode, setMode] = useState(initialMode);

  useEffect(() => {
    setQuantity(1);
    setMode(initialMode);
  }, [product?.id, initialMode]);

  if (!product) return null;

  const availableStock = Math.max(0, Number(product.stock || 0));
  const isSold = product.status === 'Vendido' || availableStock <= 0;
  const hasWholesale =
    product.wholesale_price !== null &&
    product.wholesale_price !== undefined &&
    Number(product.wholesale_price) > 0;

  const whatsappHref = buildWhatsAppUrl(
    buildSingleProductWhatsAppMessage(product, quantity, mode)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/45 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-dusty-border bg-white shadow-2xl sm:max-w-lg sm:rounded-3xl"
      >
        {/* Botón cerrar */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar detalle"
          className="absolute right-3.5 top-3.5 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-dusty-border bg-white/95 text-charcoal shadow-sm backdrop-blur-sm transition hover:bg-cream active:scale-95"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Imagen */}
        <div className="relative aspect-square w-full bg-canvas-bg/40 sm:aspect-[4/3]">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-taupe">
              <Sparkles className="h-10 w-10 text-rose-gold/50" />
              <span className="text-xs">Imagen no disponible</span>
            </div>
          )}

          <div className="absolute left-4 top-4">
            <StatusBadge status={isSold ? 'Agotado' : 'Disponible'} size="md" />
          </div>
        </div>

        {/* Contenido */}
        <div className="space-y-4 p-5 pb-safe sm:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-rose-gold">
              {product.categories?.name || 'Belleza & Cosmética'}
            </p>
            <h2
              id="product-modal-title"
              className="mt-1 font-serif text-2xl font-bold leading-tight text-charcoal"
            >
              {product.name}
            </h2>
          </div>

          {/* Selector de 2 opciones: Por Unidad vs Por Mayor */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMode('unidad')}
              className={`rounded-2xl border p-3 text-left transition ${
                mode === 'unidad'
                  ? 'border-champagne-gold bg-cream ring-2 ring-champagne-gold/30'
                  : 'border-dusty-border bg-white hover:bg-cream/50'
              }`}
            >
              <span className="block text-[11px] font-bold uppercase tracking-wider text-taupe">
                Por Unidad
              </span>
              <span className="mt-0.5 block text-xl font-bold text-wa-green-text">
                {formatBs(product.retail_price)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMode('mayor')}
              className={`rounded-2xl border p-3 text-left transition ${
                mode === 'mayor'
                  ? 'border-champagne-gold bg-cream ring-2 ring-champagne-gold/30'
                  : 'border-dusty-border bg-white hover:bg-cream/50'
              }`}
            >
              <span className="block text-[11px] font-bold uppercase tracking-wider text-rose-gold-hover">
                Por Mayor
              </span>
              <span className="mt-0.5 block text-xl font-bold text-wa-green-text">
                {hasWholesale ? formatBs(product.wholesale_price) : 'A consultar'}
              </span>
            </button>
          </div>

          {/* Descripción */}
          {product.description && (
            <p className="text-sm leading-relaxed text-taupe whitespace-pre-line">
              {product.description}
            </p>
          )}

          {/* Disponibilidad */}
          <div className="flex items-center justify-between rounded-2xl border border-dusty-border/70 bg-cream/60 px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-taupe">
              <PackageCheck className="h-4 w-4 text-rose-gold" />
              Disponibilidad
            </span>
            <span
              className={`font-bold ${
                availableStock > 0 ? 'text-sage-text' : 'text-soldrose-text'
              }`}
            >
              {availableStock > 0 ? 'Disponible' : 'Agotado'}
            </span>
          </div>

          {/* Selector de cantidad + Botón directo de WhatsApp */}
          {!isSold ? (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-charcoal">Cantidad</span>
                <div className="flex items-center gap-2 rounded-full border border-dusty-border bg-cream p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Disminuir cantidad"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-charcoal transition hover:bg-white disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold text-charcoal">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Aumentar cantidad"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-charcoal transition hover:bg-white"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full border border-champagne-gold bg-wa-green px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-wa-green-hover active:scale-[0.98]"
              >
                <span>
                  Pedir {mode === 'mayor' ? 'por mayor' : 'por unidad'} por WhatsApp
                </span>
                <WhatsAppIcon className="h-4 w-4" />
              </a>
            </div>
          ) : (
            <div className="rounded-2xl border border-soldrose-border bg-soldrose-bg px-4 py-3 text-center text-xs font-semibold text-soldrose-text">
              Este producto se encuentra agotado por el momento. Consúltanos por reposición en WhatsApp.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
