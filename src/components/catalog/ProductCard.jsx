import { Sparkles } from 'lucide-react';
import {
  buildSingleProductWhatsAppMessage,
  buildWhatsAppUrl,
  formatBs,
} from '../../utils/formatters';
import StatusBadge from '../common/StatusBadge';
import WhatsAppIcon from '../common/WhatsAppIcon';

export default function ProductCard({
  product,
  purchaseMode = 'unidad',
  onOpenDetail,
}) {
  const isSold = product.status === 'Vendido' || Number(product.stock) <= 0;
  const hasWholesale =
    product.wholesale_price !== null &&
    product.wholesale_price !== undefined &&
    Number(product.wholesale_price) > 0;

  const isWholesaleMode = purchaseMode === 'mayor';
  const whatsappHref = buildWhatsAppUrl(
    buildSingleProductWhatsAppMessage(product, 1, purchaseMode)
  );

  return (
    <article
      onClick={() => onOpenDetail(product)}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-dusty-border/50 bg-white p-2.5 shadow-boutique transition duration-200 hover:-translate-y-0.5 sm:p-3"
    >
      {/* Imagen cuadrada con esquinas redondeadas */}
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-canvas-bg/50">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
              isSold ? 'opacity-65 grayscale-[25%]' : ''
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-taupe/60">
            <Sparkles className="h-7 w-7 text-rose-gold/50" />
            <span className="text-[11px] font-medium">Sin foto</span>
          </div>
        )}

        {/* Badge de estado arriba a la izquierda */}
        <div className="absolute left-2 top-2">
          <StatusBadge status={isSold ? 'Agotado' : 'Disponible'} />
        </div>
      </div>

      {/* Datos y vínculo directo a WhatsApp */}
      <div className="mt-2.5 flex flex-1 flex-col justify-between gap-2">
        <div>
          <h2 className="line-clamp-2 text-[13px] font-semibold leading-snug text-charcoal sm:text-sm">
            {product.name}
          </h2>

          {isWholesaleMode ? (
            <div className="mt-1 space-y-0.5">
              {hasWholesale ? (
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="text-base font-bold text-wa-green-text sm:text-lg">
                    {formatBs(product.wholesale_price)}
                  </span>
                  <span className="text-[10px] font-semibold text-rose-gold-hover">
                    c/u por mayor
                  </span>
                </div>
              ) : (
                <p className="text-xs font-bold text-rose-gold-hover">
                  Por mayor: A consultar
                </p>
              )}
              <p className="text-[11px] text-taupe">
                Por unidad: {formatBs(product.retail_price)}
              </p>
            </div>
          ) : (
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="text-base font-bold text-wa-green-text sm:text-lg">
                {formatBs(product.retail_price)}
              </span>

              {hasWholesale && (
                <span className="inline-flex items-center rounded-full bg-rose-gold-light px-2 py-0.5 text-[10px] font-semibold text-rose-gold-hover">
                  Mayor: {formatBs(product.wholesale_price)}
                </span>
              )}
            </div>
          )}
        </div>

        {!isSold ? (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full border border-champagne-gold/85 bg-wa-green px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-wa-green-hover active:scale-95 sm:text-xs"
          >
            <span>Pedir por WhatsApp</span>
            <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
          </a>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetail(product);
            }}
            className="flex min-h-[38px] w-full items-center justify-center rounded-full border border-soldrose-border bg-soldrose-bg px-3 py-1.5 text-[11px] font-bold text-soldrose-text sm:text-xs"
          >
            Agotado
          </button>
        )}
      </div>
    </article>
  );
}
