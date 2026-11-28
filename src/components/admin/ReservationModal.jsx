import { useEffect, useState } from 'react';
import { CalendarClock, Loader2, X } from 'lucide-react';
import { createReservation } from '../../services/catalogService';
import { formatBs } from '../../utils/formatters';

export default function ReservationModal({
  isOpen,
  onClose,
  products,
  initialProduct,
  onSaved,
}) {
  const [productId, setProductId] = useState('');
  const [productName, setProductName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [agreedPrice, setAgreedPrice] = useState('');
  const [depositAmount, setDepositAmount] = useState('0');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    const target = initialProduct || products.find((p) => Number(p.stock) > 0) || null;
    if (target) {
      setProductId(target.id);
      setProductName(target.name);
      setAgreedPrice(String(target.retail_price ?? 0));
    } else {
      setProductId('');
      setProductName('');
      setAgreedPrice('');
    }
    setCustomerName('');
    setCustomerPhone('');
    setQuantity('1');
    setDepositAmount('0');
    setNotes('Reserva acordada por WhatsApp');
  }, [isOpen, initialProduct, products]);

  if (!isOpen) return null;

  const handleProductChange = (selectedId) => {
    setProductId(selectedId);
    const found = products.find((p) => p.id === selectedId);
    if (found) {
      setProductName(found.name);
      const qty = Math.max(1, parseInt(quantity || '1', 10));
      setAgreedPrice(String(Number(found.retail_price || 0) * qty));
    }
  };

  const agreedNum = Math.max(0, Number(agreedPrice || 0));
  const depositNum = Math.max(0, Number(depositAmount || 0));
  const pendingBalance = Math.max(0, agreedNum - depositNum);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setErrorMsg('Ingresa el nombre del cliente.');
      return;
    }
    if (!productName.trim()) {
      setErrorMsg('Selecciona o escribe el producto apartado.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      await createReservation({
        product_id: productId || null,
        product_name: productName.trim(),
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        quantity: Math.max(1, parseInt(quantity || '1', 10)),
        agreed_price: agreedNum,
        deposit_amount: depositNum,
        notes: notes.trim(),
      });
      await onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo registrar la reserva.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/45 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full flex-col rounded-t-3xl border border-dusty-border bg-white shadow-2xl sm:max-w-lg sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-dusty-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ambercream-bg text-ambercream-text">
              <CalendarClock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-charcoal">
                Registrar Reserva
              </h2>
              <p className="text-xs text-taupe">
                Control de producto apartado y adelanto en Bs.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-cream text-charcoal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-3.5 overflow-y-auto p-5 pb-safe">
          <div>
            <label className="mb-1 block text-xs font-semibold text-charcoal">
              Producto apartado
            </label>
            <select
              value={productId}
              onChange={(e) => handleProductChange(e.target.value)}
              className="h-11 w-full rounded-2xl border border-dusty-border bg-cream/60 px-3.5 text-sm text-charcoal focus:border-rose-gold focus:bg-white focus:outline-none"
            >
              <option value="">-- Producto manual --</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Stock: {p.stock} · {formatBs(p.retail_price)})
                </option>
              ))}
            </select>
            {!productId && (
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Nombre del producto apartado"
                className="mt-2 h-11 w-full rounded-2xl border border-dusty-border bg-cream/60 px-3.5 text-sm text-charcoal focus:border-rose-gold focus:outline-none"
              />
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-charcoal">
                Cliente *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ej. María López"
                className="h-11 w-full rounded-2xl border border-dusty-border bg-cream/60 px-3.5 text-sm text-charcoal focus:border-rose-gold focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-charcoal">
                WhatsApp / Teléfono
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Ej. 73474354"
                className="h-11 w-full rounded-2xl border border-dusty-border bg-cream/60 px-3.5 text-sm text-charcoal focus:border-rose-gold focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-charcoal">
                Cantidad
              </label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="h-11 w-full rounded-xl border border-dusty-border bg-cream/60 px-3 text-sm font-bold text-charcoal focus:border-rose-gold focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-charcoal">
                Precio Acordado (Bs.)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={agreedPrice}
                onChange={(e) => setAgreedPrice(e.target.value)}
                className="h-11 w-full rounded-xl border border-dusty-border bg-cream/60 px-3 text-sm font-bold text-charcoal focus:border-rose-gold focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-charcoal">
                Adelanto (Bs.)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="h-11 w-full rounded-xl border border-dusty-border bg-cream/60 px-3 text-sm font-bold text-charcoal focus:border-rose-gold focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-dusty-border bg-cream px-4 py-3 text-xs">
            <span className="font-semibold text-taupe">Saldo pendiente por cobrar:</span>
            <span className="text-base font-bold text-wa-green-text">
              {formatBs(pendingBalance, true)}
            </span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-charcoal">
              Notas de la reserva
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalles de entrega o acuerdo por WhatsApp"
              className="h-11 w-full rounded-2xl border border-dusty-border bg-cream/60 px-3.5 text-sm text-charcoal focus:border-rose-gold focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p className="rounded-2xl bg-soldrose-bg px-3.5 py-2.5 text-xs font-medium text-soldrose-text">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-rose-gold px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-rose-gold-hover disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Guardar Reserva
          </button>
        </form>
      </div>
    </div>
  );
}
