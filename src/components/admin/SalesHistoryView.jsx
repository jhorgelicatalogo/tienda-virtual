import { useMemo, useState } from 'react';
import { Info, Plus, Search, Trash2 } from 'lucide-react';
import {
  deleteSaleRecord,
  toggleSaleIncluded,
} from '../../services/catalogService';
import { formatBs, formatDateTime } from '../../utils/formatters';

export default function SalesHistoryView({
  sales,
  onNewSale,
  onRefresh,
  onToast,
}) {
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [busyId, setBusyId] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (q) {
        const matchProd = s.product_name?.toLowerCase().includes(q);
        const matchCust = s.customer_name?.toLowerCase().includes(q);
        const matchNotes = s.notes?.toLowerCase().includes(q);
        if (!matchProd && !matchCust && !matchNotes) return false;
      }

      if (fromDate) {
        const soldDay = new Date(s.sold_at).toISOString().slice(0, 10);
        if (soldDay < fromDate) return false;
      }
      if (toDate) {
        const soldDay = new Date(s.sold_at).toISOString().slice(0, 10);
        if (soldDay > toDate) return false;
      }
      return true;
    });
  }, [sales, search, fromDate, toDate]);

  const dashboardSales = sales.filter((s) => s.included_in_dashboard);
  const totalRevenueDashboard = dashboardSales.reduce(
    (sum, s) => sum + Number(s.sale_price || 0),
    0
  );
  const netProfitDashboard = dashboardSales.reduce(
    (sum, s) => sum + Number(s.net_profit || 0),
    0
  );

  const handleToggleIncluded = async (sale) => {
    setBusyId(sale.id);
    try {
      await toggleSaleIncluded(sale.id, !sale.included_in_dashboard);
      await onRefresh();
      onToast(
        !sale.included_in_dashboard
          ? 'Venta incluida en el Dashboard'
          : 'Venta excluida del Dashboard'
      );
    } catch (err) {
      onToast(err?.message || 'Error al actualizar inclusión');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (sale) => {
    setBusyId(sale.id);
    try {
      await deleteSaleRecord(sale.id);
      await onRefresh();
      onToast('Registro eliminado del historial');
    } catch (err) {
      onToast(err?.message || 'No se pudo eliminar el registro');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-4">
      {/* Cabecera y métricas */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-xl font-bold text-charcoal sm:text-2xl">
            Historial de Ventas &amp; Contabilidad
          </h2>
          <p className="mt-0.5 text-xs text-taupe">
            Registro generado automáticamente cada vez que registras una venta o un
            producto cambia a &ldquo;Vendido&rdquo;.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-2xl border border-dusty-border bg-white px-4 py-2 shadow-sm">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-taupe">
              Venta Total Dashboard
            </span>
            <span className="text-base font-bold text-charcoal">
              {formatBs(totalRevenueDashboard, true)}
            </span>
          </div>

          <div className="rounded-2xl border border-sage-border bg-sage-bg px-4 py-2 shadow-sm">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-sage-text">
              Ganancia Neta Dashboard
            </span>
            <span className="text-base font-bold text-sage-text">
              {netProfitDashboard >= 0 ? '+' : ''}
              {formatBs(netProfitDashboard, true)}
            </span>
          </div>

          <button
            type="button"
            onClick={onNewSale}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-wa-green px-4 text-xs font-bold text-white shadow-sm hover:bg-wa-green-hover"
          >
            <Plus className="h-4 w-4" />
            Registrar Venta
          </button>
        </div>
      </div>

      {/* Aviso de control de inclusión */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-champagne-gold/45 bg-cream px-4 py-3 text-xs text-charcoal">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-rose-gold" />
        <p className="leading-relaxed">
          <strong>Control de inclusión en Dashboard y Métricas:</strong> Puedes tocar el
          botón{' '}
          <span className="inline-block rounded-full bg-sage-bg px-2 py-0.5 text-[10px] font-bold text-sage-text">
            Incluido
          </span>{' '}
          /{' '}
          <span className="inline-block rounded-full bg-soldrose-bg px-2 py-0.5 text-[10px] font-bold text-soldrose-text">
            Excluido
          </span>{' '}
          de cualquier venta para sumar o restar inmediatamente ese monto de tus ingresos
          y utilidades.
        </p>
      </div>

      {/* Filtros de búsqueda y fecha */}
      <div className="flex flex-col gap-2.5 rounded-3xl border border-dusty-border bg-white p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto o cliente..."
            className="h-10 w-full rounded-2xl border border-dusty-border bg-cream/60 pl-10 pr-4 text-sm text-charcoal focus:border-rose-gold focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-taupe">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="Fecha desde"
            className="h-10 rounded-2xl border border-dusty-border bg-cream/60 px-3 text-xs font-medium text-charcoal"
          />
          <span>hasta</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="Fecha hasta"
            className="h-10 rounded-2xl border border-dusty-border bg-cream/60 px-3 text-xs font-medium text-charcoal"
          />
        </div>
      </div>

      {/* Tabla Desktop + Tarjetas Móvil */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dusty-border bg-white p-10 text-center text-xs text-taupe">
          Aún no hay ventas registradas con los filtros actuales.
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-3xl border border-dusty-border bg-white shadow-sm md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-dusty-border bg-cream/70 text-[11px] font-bold uppercase tracking-wider text-taupe">
                <tr>
                  <th className="px-4 py-3.5">Fecha y Hora</th>
                  <th className="px-4 py-3.5">Producto Vendido</th>
                  <th className="px-4 py-3.5">Cliente</th>
                  <th className="px-4 py-3.5">Precio Costo (Base)</th>
                  <th className="px-4 py-3.5">Precio Venta (Cobrado)</th>
                  <th className="px-4 py-3.5">Ganancia Neta</th>
                  <th className="px-4 py-3.5">En Dashboard</th>
                  <th className="px-4 py-3.5">Notas</th>
                  <th className="px-3 py-3.5 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dusty-border/60">
                {filtered.map((sale) => {
                  const isBusy = busyId === sale.id;
                  const profit = Number(sale.net_profit || 0);

                  return (
                    <tr key={sale.id} className="hover:bg-cream/40">
                      <td className="px-4 py-3 whitespace-nowrap text-taupe">
                        {formatDateTime(sale.sold_at)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-charcoal">{sale.product_name}</p>
                        {sale.quantity > 1 && (
                          <p className="text-[11px] text-taupe">Cant.: {sale.quantity}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-charcoal">{sale.customer_name}</td>
                      <td className="px-4 py-3 text-taupe">
                        {sale.cost_price !== null && sale.cost_price !== undefined ? (
                          formatBs(sale.cost_price, true)
                        ) : (
                          <span className="text-taupe/60 italic text-[11px]">Sin costo</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-charcoal">
                          {formatBs(sale.sale_price, true)}
                        </p>
                        <div className="mt-0.5 flex flex-wrap gap-1">
                          {Number(sale.discount_amount) > 0 && (
                            <span className="inline-flex rounded-md bg-sage-bg px-1.5 py-0.5 text-[10px] font-semibold text-sage-text">
                              Rebaja: -{formatBs(sale.discount_amount, true)}
                            </span>
                          )}
                          {Number(sale.deposit_amount) > 0 && (
                            <span className="inline-flex rounded-md bg-rose-gold-light px-1.5 py-0.5 text-[10px] font-semibold text-rose-gold-hover">
                              Anticipo: {formatBs(sale.deposit_amount, true)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {sale.net_profit !== null && sale.net_profit !== undefined ? (
                          <span
                            className={`font-bold ${
                              profit >= 0 ? 'text-wa-green-text' : 'text-soldrose-text'
                            }`}
                          >
                            {profit >= 0 ? '+' : ''}
                            {formatBs(profit, true)}
                          </span>
                        ) : (
                          <span className="text-taupe/60 font-semibold">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleIncluded(sale)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                            sale.included_in_dashboard
                              ? 'bg-sage-bg text-sage-text border border-sage-border'
                              : 'bg-soldrose-bg text-soldrose-text border border-soldrose-border'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              sale.included_in_dashboard
                                ? 'bg-sage-text'
                                : 'bg-soldrose-text'
                            }`}
                          />
                          {sale.included_in_dashboard ? 'Incluido' : 'Excluido'}
                        </button>
                      </td>
                      <td className="px-4 py-3 max-w-[200px] text-taupe">
                        <span className="line-clamp-2">{sale.notes || '—'}</span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(sale)}
                          aria-label="Eliminar venta"
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-taupe hover:bg-soldrose-bg hover:text-soldrose-text"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Vista Móvil */}
          <div className="space-y-3 md:hidden">
            {filtered.map((sale) => {
              const isBusy = busyId === sale.id;
              const profit = Number(sale.net_profit || 0);

              return (
                <article
                  key={sale.id}
                  className="rounded-3xl border border-dusty-border bg-white p-4 shadow-sm space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-taupe">
                        {formatDateTime(sale.sold_at)}
                      </p>
                      <h3 className="font-serif text-base font-bold text-charcoal">
                        {sale.product_name}{' '}
                        {sale.quantity > 1 ? `(x${sale.quantity})` : ''}
                      </h3>
                      <p className="text-xs text-taupe">Cliente: {sale.customer_name}</p>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleIncluded(sale)}
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        sale.included_in_dashboard
                          ? 'bg-sage-bg text-sage-text'
                          : 'bg-soldrose-bg text-soldrose-text'
                      }`}
                    >
                      {sale.included_in_dashboard ? '● Incluido' : '○ Excluido'}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-2xl bg-cream/80 p-2.5 text-[11px]">
                    <div>
                      <span className="block text-taupe">Costo</span>
                      <strong className="text-charcoal">
                        {sale.cost_price !== null && sale.cost_price !== undefined
                          ? formatBs(sale.cost_price)
                          : 'Sin costo'}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-taupe">Cobrado</span>
                      <strong className="text-charcoal">{formatBs(sale.sale_price)}</strong>
                    </div>
                    <div>
                      <span className="block text-taupe">Ganancia</span>
                      {sale.net_profit !== null && sale.net_profit !== undefined ? (
                        <strong
                          className={
                            profit >= 0 ? 'text-wa-green-text' : 'text-soldrose-text'
                          }
                        >
                          {profit >= 0 ? '+' : ''}
                          {formatBs(profit)}
                        </strong>
                      ) : (
                        <span className="text-taupe/60 font-semibold">—</span>
                      )}
                    </div>
                  </div>

                  {(Number(sale.discount_amount) > 0 ||
                    Number(sale.deposit_amount) > 0 ||
                    sale.notes) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-taupe">
                      <span className="truncate">{sale.notes}</span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(sale)}
                        aria-label="Eliminar venta"
                        className="text-soldrose-text font-semibold"
                      >
                        Eliminar
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
