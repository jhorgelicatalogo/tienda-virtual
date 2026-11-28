import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { createManualSale, quickSaleProduct } from '../../services/catalogService';
import { formatBs } from '../../utils/formatters';

export default function SaleModal({
  isOpen,
  onClose,
  product,
  products = [],
  markAsSoldDefault = false,
  onSaved,
}) {
  const [selectedProductId, setSelectedProductId] = useState('');
  const [manualName, setManualName] = useState('');
  const [customerName, setCustomerName] = useState('Venta directa');
  const [quantity, setQuantity] = useState('1');
  const [salePrice, setSalePrice] = useState('');
  const [markProductAsSold, setMarkProductAsSold] = useState(false);
  const [notes, setNotes] = useState('Venta acordada por WhatsApp');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const activeProduct =
    product || products.find((p) => p.id === selectedProductId) || null;

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    const target = product || products.find((p) => Number(p.stock) > 0) || null;
    if (target) {
      setSelectedProductId(target.id);
      setManualName(target.name);
      setSalePrice(String(target.retail_price ?? 0));
    } else {
      setSelectedProductId('');
      setManualName('');
      setSalePrice('');
    }
    setCustomerName('Venta directa');
    setQuantity('1');
    setMarkProductAsSold(markAsSoldDefault);
    setNotes('Venta acordada por WhatsApp');
  }, [isOpen, product, products, markAsSoldDefault]);

  if (!isOpen) return null;

  const qtyNum = Math.max(1, parseInt(quantity || '1', 10));
  const listTotal = activeProduct
    ? Number(activeProduct.retail_price || 0) * qtyNum
    : Number(salePrice || 0);
  const hasCost =
    activeProduct &&
    activeProduct.cost_price !== null &&
    activeProduct.cost_price !== undefined;
  const costTotal = hasCost ? Number(activeProduct.cost_price) * qtyNum : null;
  const chargedNum = Math.max(0, Number(salePrice || 0));
  const discountNum = Math.max(0, listTotal - chargedNum);
  const netProfit = costTotal !== null ? chargedNum - costTotal : null;

  const handleSelectProduct = (id) => {
    setSelectedProductId(id);
    const found = products.find((p) => p.id === id);
    if (found) {
      setManualName(found.name);
      setSalePrice(String(Number(found.retail_price || 0) * qtyNum));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');

    try {
      if (activeProduct) {
        await quickSaleProduct(activeProduct, {
          quantity: qtyNum,
          customer_name: customerName.trim() || 'Venta directa',
          sale_price: chargedNum,
          notes: notes.trim(),
          markAsSold: markProductAsSold,
        });
      } else {
        if (!manualName.trim()) {
          setErrorMsg('Indica el nombre del producto vendido.');
          setSubmitting(false);
          return;
        }
        await createManualSale({
          product_name: manualName.trim(),
          customer_name: customerName.trim() || 'Venta directa',
          quantity: qtyNum,
          sale_price: chargedNum,
          notes: notes.trim(),
        });
      }

      await onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(err?.message || 'No se pudo registrar la venta.');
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
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sage-bg text-sage-text">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-charcoal">
                Registrar Venta
              </h2>
              <p className="text-xs text-taupe">
                Cierra el acuerdo de WhatsApp y registra en contabilidad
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
          {!product && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-charcoal">
                Producto
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => handleSelectProduct(e.target.value)}
                className="h-11 w-full rounded-2xl border border-dusty-border bg-cream/60 px-3.5 text-sm text-charcoal focus:border-rose-gold focus:outline-none"
              >
                <option value="">-- Venta manual --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stock: {p.stock} · {formatBs(p.retail_price)})
                  </option>
                ))}
              </select>
              {!selectedProductId && (
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Nombre del producto vendido"
                  className="mt-2 h-11 w-full rounded-2xl border border-dusty-border bg-cream/60 px-3.5 text-sm text-charcoal"
                />
              )}
            </div>
          )}

          {product && (
            <div className="rounded-2xl border border-dusty-border bg-cream px-4 py-3">
              <p className="font-serif text-base font-bold text-charcoal">{product.name}</p>
              <p className="mt-0.5 text-xs text-taupe">
                Stock actual: <strong>{product.stock}</strong> · Precio lista:{' '}
                <strong>{formatBs(product.retail_price)}</strong>
                {product.wholesale_price ? (
                  <> · Mayor: <strong>{formatBs(product.wholesale_price)}</strong></>
                ) : null}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-charcoal">
                Cliente
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Venta directa o nombre"
                className="h-11 w-full rounded-2xl border border-dusty-border bg-cream/60 px-3.5 text-sm text-charcoal focus:border-rose-gold focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-charcoal">
                  Cantidad
                </label>
                <input
                  type="number"
                  min="1"
                  max={activeProduct ? Math.max(1, activeProduct.stock) : 999}
                  value={quantity}
                  onChange={(e) => {
                    const nextQ = e.target.value;
                    setQuantity(nextQ);
                    if (activeProduct) {
                      const n = Math.max(1, parseInt(nextQ || '1', 10));
                      setSalePrice(String(Number(activeProduct.retail_price || 0) * n));
                    }
                  }}
                  className="h-11 w-full rounded-xl border border-dusty-border bg-cream/60 px-3 text-sm font-bold text-charcoal focus:border-rose-gold focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-charcoal">
                  Total Cobrado (Bs.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  className="h-11 w-full rounded-xl border border-dusty-border bg-cream/60 px-3 text-sm font-bold text-wa-green-text focus:border-rose-gold focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-dusty-border bg-cream/70 p-3.5 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-taupe">Costo base ({qtyNum} u):</span>
              <span className="font-semibold text-charcoal">
                {hasCost ? formatBs(costTotal, true) : 'Sin costo registrado'}
              </span>
            </div>
            {discountNum > 0 && (
              <div className="flex justify-between">
                <span className="text-taupe">Rebaja acordada:</span>
                <span className="font-bold text-ambercream-text">
                  -{formatBs(discountNum, true)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-dusty-border/70 pt-1.5">
              <span className="font-semibold text-charcoal">Ganancia neta:</span>
              {netProfit !== null ? (
                <span
                  className={`font-bold ${
                    netProfit >= 0 ? 'text-wa-green-text' : 'text-soldrose-text'
                  }`}
                >
                  {netProfit >= 0 ? '+' : ''}
                  {formatBs(netProfit, true)}
                </span>
              ) : (
                <span className="font-semibold text-taupe">—</span>
              )}
            </div>
          </div>

          {activeProduct && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-dusty-border bg-cream/40 px-3.5 py-2.5 text-xs font-medium text-charcoal">
              <input
                type="checkbox"
                checked={markProductAsSold}
                onChange={(e) => setMarkProductAsSold(e.target.checked)}
                className="h-4 w-4 rounded accent-wa-green"
              />
              Marcar producto como &ldquo;Vendido&rdquo; aunque quede stock restante
            </label>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-charcoal">
              Notas
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Cerrado por WhatsApp con envío"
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
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-wa-green px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-wa-green-hover disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirmar Venta ({formatBs(chargedNum, true)})
          </button>
        </form>
      </div>
    </div>
  );
}
