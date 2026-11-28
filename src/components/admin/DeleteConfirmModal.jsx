import { AlertTriangle } from 'lucide-react';

export default function DeleteConfirmModal({ product, deleting, onCancel, onConfirm }) {
  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/45 p-4 backdrop-blur-sm"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl border border-dusty-border bg-ivory p-6 shadow-2xl"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-soldrose-bg text-soldrose-text">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-center font-serif text-lg font-bold text-charcoal">
          ¿Eliminar producto?
        </h3>
        <p className="mt-1.5 text-center text-xs leading-relaxed text-taupe">
          Se eliminará <strong className="text-charcoal">{product.name}</strong> y su fotografía
          del almacenamiento. Esta acción no se puede deshacer.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="min-h-[46px] rounded-2xl border border-dusty-border bg-cream text-xs font-bold text-charcoal"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="min-h-[46px] rounded-2xl bg-rose-gold text-xs font-bold text-white hover:bg-rose-gold-hover disabled:opacity-60"
          >
            {deleting ? 'Eliminando...' : 'Sí, eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
}
