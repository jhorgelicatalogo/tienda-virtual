import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import {
  buildCartWhatsAppMessage,
  buildWhatsAppUrl,
  formatBs,
} from '../../utils/formatters';
import WhatsAppIcon from '../common/WhatsAppIcon';

export default function CartDrawer({ isOpen, onClose }) {
  const { items, totalAmount, totalCount, updateQuantity, removeItem, clearCart } = useCart();

  if (!isOpen) return null;

  const whatsappHref = buildWhatsAppUrl(buildCartWhatsAppMessage(items));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/45 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full flex-col rounded-t-3xl border border-dusty-border bg-ivory shadow-2xl sm:max-w-lg sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-dusty-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blush-header border border-dusty-border">
              <ShoppingBag className="h-4 w-4 text-rose-gold-hover" />
            </div>
            <div>
              <h2 id="cart-drawer-title" className="font-serif text-lg font-bold text-charcoal">
                Tu Pedido ({totalCount})
              </h2>
              <p className="text-xs text-taupe">Envía tu lista directa por WhatsApp</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar carrito"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-charcoal transition hover:bg-dusty-border/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Lista de items */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="py-12 text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-rose-gold/40" />
              <p className="mt-3 font-serif text-base font-semibold text-charcoal">
                Tu bolsa está vacía
              </p>
              <p className="mt-1 text-xs text-taupe">
                Agrega tus productos favoritos del catálogo para pedirlos juntos.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-2xl border border-dusty-border bg-cream/70 p-3"
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white border border-dusty-border/60">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-taupe">
                      Foto
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-charcoal">
                    {item.name}
                  </h3>
                  <p className="text-xs font-medium text-wa-green-text">
                    {formatBs(item.retail_price)} c/u
                  </p>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="inline-flex items-center rounded-full border border-dusty-border bg-ivory p-0.5">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        aria-label="Restar unidad"
                        className="flex h-7 w-7 items-center justify-center rounded-full text-charcoal hover:bg-cream"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-bold text-charcoal">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        disabled={item.quantity >= item.stock}
                        aria-label="Sumar unidad"
                        className="flex h-7 w-7 items-center justify-center rounded-full text-charcoal hover:bg-cream disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Quitar ${item.name}`}
                      className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-taupe hover:bg-soldrose-bg hover:text-soldrose-text"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-sm font-bold text-wa-green-text">
                    {formatBs(item.retail_price * item.quantity)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-dusty-border bg-cream/80 p-5 pb-safe space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-taupe">Total estimado</span>
              <span className="text-xl font-bold text-wa-green-text">
                {formatBs(totalAmount)}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={clearCart}
                className="min-h-[48px] rounded-full border border-dusty-border bg-ivory px-4 text-xs font-semibold text-taupe transition hover:text-charcoal"
              >
                Vaciar
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-[#168a47] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#106f39] active:scale-[0.98]"
              >
                <span>Pedir todo por WhatsApp</span>
                <WhatsAppIcon className="h-4 w-4" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
