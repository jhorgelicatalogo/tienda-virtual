import { CheckCircle2, Pencil, Sparkles, Trash2 } from 'lucide-react';
import { PRODUCT_STATUSES } from '../../config/store';
import { formatBs } from '../../utils/formatters';
import StatusBadge from '../common/StatusBadge';

export default function QuickProductCard({
  product,
  busy,
  onStatusSelect,
  onRegisterSale,
  onEdit,
  onRequestDelete,
}) {
  const stock = Math.max(0, Number(product.stock || 0));
  const sold = Math.max(0, Number(product.sold_count || 0));
  const hasCost = product.cost_price !== null && product.cost_price !== undefined;
  const profit = hasCost
    ? Number(product.retail_price || 0) - Number(product.cost_price)
    : null;

  return (
    <article className="rounded-3xl border border-dusty-border bg-white p-3.5 shadow-sm transition">
      <div className="flex gap-3">
        {/* Miniatura */}
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-dusty-border bg-cream">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-rose-gold/50">
              <Sparkles className="h-6 w-6" />
            </div>
          )}
        </div>

        {/* Info principal */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-taupe">
                {product.categories?.name || 'General'}
              </p>
              <h3 className="truncate font-serif text-base font-bold text-charcoal">
                {product.name}
              </h3>
            </div>
            <StatusBadge status={product.status} />
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="font-bold text-charcoal">{formatBs(product.retail_price)}</span>
            <span className="text-taupe">
              Costo: <strong className="text-charcoal">{hasCost ? formatBs(product.cost_price) : 'Sin costo'}</strong>
            </span>
            {profit !== null ? (
              <span className="font-semibold text-wa-green-text">
                +{formatBs(profit)}/u
              </span>
            ) : (
              <span className="text-taupe/60 font-semibold">—</span>
            )}
          </div>

          <div className="mt-1.5 flex items-center gap-3 text-[11px] font-medium text-taupe">
            <span>
              Stock: <strong className="text-charcoal">{stock}</strong>
            </span>
            <span>
              Vendidos: <strong className="text-charcoal">{sold}</strong>
            </span>
            {product.wholesale_price ? (
              <span className="text-rose-gold-hover">
                Mayor: {formatBs(product.wholesale_price)}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Barra de acciones táctiles rápidas */}
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-dusty-border/70 pt-3">
        <select
          aria-label={`Estado de ${product.name}`}
          value={product.status}
          disabled={busy}
          onChange={(e) => onStatusSelect(product, e.target.value)}
          className="h-10 min-w-[115px] flex-1 rounded-xl border border-dusty-border bg-cream/60 px-3 text-xs font-semibold text-charcoal focus:border-rose-gold focus:outline-none disabled:opacity-60"
        >
          {PRODUCT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={busy || stock <= 0}
          onClick={() => onRegisterSale(product)}
          className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-wa-green px-3 text-xs font-bold text-white shadow-sm transition hover:bg-wa-green-hover active:scale-95 disabled:bg-soldrose-bg disabled:text-soldrose-text"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Vender
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => onEdit(product)}
          aria-label={`Editar ${product.name}`}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-dusty-border bg-cream/60 text-charcoal transition hover:border-rose-gold active:scale-95"
        >
          <Pencil className="h-4 w-4" />
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => onRequestDelete(product)}
          aria-label={`Eliminar ${product.name}`}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-soldrose-border bg-soldrose-bg text-soldrose-text transition hover:opacity-85 active:scale-95"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}
