import { ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatBs } from '../../utils/formatters';

export default function FloatingCartButton({ onOpen }) {
  const { totalCount, totalAmount } = useCart();

  if (totalCount === 0) return null;

  return (
    <div className="fixed bottom-5 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none pb-safe">
      <button
        type="button"
        onClick={onOpen}
        className="pointer-events-auto flex min-h-[54px] w-full max-w-md items-center justify-between gap-3 rounded-full bg-[#a86679] px-5 py-3 text-white shadow-lg transition hover:bg-[#925568] active:scale-[0.98]"
      >
        <div className="flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/20">
            <ShoppingBag className="h-4 w-4" />
            <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-ivory px-1 text-[11px] font-bold text-rose-gold-hover">
              {totalCount}
            </span>
          </div>
          <span className="text-sm font-bold">Ver mi pedido</span>
        </div>

        <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-bold">
          {formatBs(totalAmount)}
        </span>
      </button>
    </div>
  );
}
