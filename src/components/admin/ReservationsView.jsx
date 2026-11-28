import { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Search, Trash2, XCircle } from 'lucide-react';
import {
  cancelReservation,
  completeReservation,
  deleteReservation,
} from '../../services/catalogService';
import { formatBs, formatDateOnly } from '../../utils/formatters';

const RES_STATUS_BADGE = {
  Activa: 'bg-ambercream-bg text-ambercream-text border-ambercream-border',
  Completada: 'bg-sage-bg text-sage-text border-sage-border',
  Cancelada: 'bg-soldrose-bg text-soldrose-text border-soldrose-border',
};

export default function ReservationsView({
  reservations,
  onNewReservation,
  onRefresh,
  onToast,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [closingRes, setClosingRes] = useState(null);
  const [finalPrice, setFinalPrice] = useState('');
  const [closingNotes, setClosingNotes] = useState('');
  const [busyId, setBusyId] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reservations.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.customer_name?.toLowerCase().includes(q) ||
        r.product_name?.toLowerCase().includes(q) ||
        r.customer_phone?.toLowerCase().includes(q)
      );
    });
  }, [reservations, search, statusFilter]);

  const handleOpenCloseModal = (res) => {
    setClosingRes(res);
    setFinalPrice(String(res.agreed_price ?? 0));
    setClosingNotes(res.notes || 'Venta cerrada desde reserva');
  };

  const handleCompleteReservation = async (e) => {
    e.preventDefault();
    if (!closingRes) return;
    setBusyId(closingRes.id);
    try {
      await completeReservation(closingRes, {
        final_sale_price: Number(finalPrice || 0),
        notes: closingNotes,
      });
      setClosingRes(null);
      await onRefresh();
      onToast('Reserva cerrada y registrada en Historial de Ventas');
    } catch (err) {
      onToast(err?.message || 'Error al cerrar la reserva');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (res) => {
    setBusyId(res.id);
    try {
      await cancelReservation(res);
      await onRefresh();
      onToast('Reserva cancelada y producto liberado');
    } catch (err) {
      onToast(err?.message || 'Error al cancelar la reserva');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (res) => {
    setBusyId(res.id);
    try {
      await deleteReservation(res.id);
      await onRefresh();
      onToast('Registro de reserva eliminado');
    } catch (err) {
      onToast(err?.message || 'No se pudo eliminar');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-4">
      {/* Cabecera */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-xl font-bold text-charcoal sm:text-2xl">
            Gestión de Reservas &amp; Anticipos
          </h2>
          <p className="mt-0.5 text-xs text-taupe">
            Control de productos apartados con adelanto en Bolivianos (Bs.), saldo
            pendiente y cierre de venta con rebajas.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewReservation}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl bg-rose-gold px-4 text-xs font-bold text-white shadow-sm hover:bg-rose-gold-hover active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Nueva Reserva Manual
        </button>
      </div>

      {/* Buscador y filtro */}
      <div className="flex flex-col gap-2.5 rounded-3xl border border-dusty-border bg-white p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente o producto..."
            className="h-10 w-full rounded-2xl border border-dusty-border bg-cream/60 pl-10 pr-4 text-sm text-charcoal focus:border-rose-gold focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-2xl border border-dusty-border bg-cream/60 px-3.5 text-xs font-semibold text-charcoal focus:border-rose-gold focus:outline-none"
        >
          <option value="all">Todas las Reservas</option>
          <option value="Activa">Activas</option>
          <option value="Completada">Completadas</option>
          <option value="Cancelada">Canceladas</option>
        </select>
      </div>

      {/* Tabla desktop + Tarjetas móvil */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dusty-border bg-white p-10 text-center text-xs text-taupe">
          No se encontraron registros de reservas.
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-3xl border border-dusty-border bg-white shadow-sm md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-dusty-border bg-cream/70 text-[11px] font-bold uppercase tracking-wider text-taupe">
                <tr>
                  <th className="px-4 py-3.5">Cliente</th>
                  <th className="px-4 py-3.5">Producto Apartado</th>
                  <th className="px-4 py-3.5">Precio Acordado</th>
                  <th className="px-4 py-3.5">Adelanto</th>
                  <th className="px-4 py-3.5">Saldo Pendiente</th>
                  <th className="px-4 py-3.5">Fecha Registro</th>
                  <th className="px-4 py-3.5">Estado</th>
                  <th className="px-4 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dusty-border/60">
                {filtered.map((res) => {
                  const balance = Math.max(
                    0,
                    Number(res.agreed_price || 0) - Number(res.deposit_amount || 0)
                  );
                  const canManage = res.status === 'Activa';
                  const isBusy = busyId === res.id;

                  return (
                    <tr key={res.id} className="hover:bg-cream/40">
                      <td className="px-4 py-3">
                        <p className="font-bold text-charcoal">{res.customer_name}</p>
                        {res.customer_phone && (
                          <p className="text-[11px] text-taupe">{res.customer_phone}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-charcoal">{res.product_name}</p>
                        <p className="text-[11px] text-taupe">Cant.: {res.quantity}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-charcoal">
                        {formatBs(res.agreed_price, true)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-wa-green-text">
                        {formatBs(res.deposit_amount, true)}
                      </td>
                      <td className="px-4 py-3 font-bold text-charcoal">
                        {formatBs(balance, true)}
                      </td>
                      <td className="px-4 py-3 text-taupe">
                        {formatDateOnly(res.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            RES_STATUS_BADGE[res.status] || RES_STATUS_BADGE.Activa
                          }`}
                        >
                          {res.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {canManage && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleOpenCloseModal(res)}
                                title="Cerrar venta"
                                className="inline-flex items-center gap-1 rounded-xl bg-wa-green px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-wa-green-hover"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Vender
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleCancel(res)}
                                title="Cancelar reserva"
                                className="inline-flex items-center gap-1 rounded-xl border border-dusty-border bg-cream px-2.5 py-1.5 text-[11px] font-semibold text-taupe hover:text-charcoal"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Cancelar
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(res)}
                            aria-label="Eliminar reserva"
                            className="flex h-8 w-8 items-center justify-center rounded-xl bg-soldrose-bg text-soldrose-text"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {filtered.map((res) => {
              const balance = Math.max(
                0,
                Number(res.agreed_price || 0) - Number(res.deposit_amount || 0)
              );
              const canManage = res.status === 'Activa';
              const isBusy = busyId === res.id;

              return (
                <article
                  key={res.id}
                  className="rounded-3xl border border-dusty-border bg-white p-4 shadow-sm space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-serif text-base font-bold text-charcoal">
                        {res.customer_name}
                      </p>
                      <p className="text-xs font-semibold text-rose-gold-hover">
                        {res.product_name} (x{res.quantity})
                      </p>
                    </div>
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        RES_STATUS_BADGE[res.status] || RES_STATUS_BADGE.Activa
                      }`}
                    >
                      {res.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-2xl bg-cream/80 p-2.5 text-[11px]">
                    <div>
                      <span className="block text-taupe">Acordado</span>
                      <strong className="text-charcoal">{formatBs(res.agreed_price)}</strong>
                    </div>
                    <div>
                      <span className="block text-taupe">Adelanto</span>
                      <strong className="text-wa-green-text">
                        {formatBs(res.deposit_amount)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-taupe">Saldo</span>
                      <strong className="text-charcoal">{formatBs(balance)}</strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-taupe">
                    <span>Fecha: {formatDateOnly(res.created_at)}</span>
                    {res.customer_phone && <span>Tel: {res.customer_phone}</span>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {canManage && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleOpenCloseModal(res)}
                          className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-wa-green px-3 text-xs font-bold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Cerrar Venta
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleCancel(res)}
                          className="flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-dusty-border bg-cream px-3 text-xs font-semibold text-taupe"
                        >
                          Cancelar
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(res)}
                      aria-label="Eliminar"
                      className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-soldrose-bg text-soldrose-text"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Modal para cerrar reserva con posible rebaja */}
      {closingRes && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/45 p-4 backdrop-blur-sm"
          onClick={() => setClosingRes(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCompleteReservation}
            className="w-full max-w-md rounded-3xl border border-dusty-border bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-serif text-lg font-bold text-charcoal">
              Cerrar Venta de Reserva
            </h3>
            <p className="text-xs text-taupe">
              Cliente: <strong className="text-charcoal">{closingRes.customer_name}</strong> ·{' '}
              Producto: <strong className="text-charcoal">{closingRes.product_name}</strong>
            </p>

            <div>
              <label className="mb-1 block text-xs font-semibold text-charcoal">
                Precio final cobrado (Bs.) — ajústalo si hubo rebaja
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={finalPrice}
                onChange={(e) => setFinalPrice(e.target.value)}
                className="h-11 w-full rounded-2xl border border-dusty-border bg-cream/60 px-3.5 text-sm font-bold text-wa-green-text focus:border-rose-gold focus:outline-none"
              />
              {Number(finalPrice || 0) < Number(closingRes.agreed_price || 0) && (
                <p className="mt-1 text-[11px] font-semibold text-ambercream-text">
                  Rebaja aplicada: -
                  {formatBs(
                    Number(closingRes.agreed_price || 0) - Number(finalPrice || 0),
                    true
                  )}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-charcoal">
                Notas de cierre
              </label>
              <input
                type="text"
                value={closingNotes}
                onChange={(e) => setClosingNotes(e.target.value)}
                className="h-11 w-full rounded-2xl border border-dusty-border bg-cream/60 px-3.5 text-sm text-charcoal focus:border-rose-gold focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setClosingRes(null)}
                className="min-h-[44px] rounded-2xl border border-dusty-border bg-cream text-xs font-bold text-charcoal"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={busyId === closingRes.id}
                className="min-h-[44px] rounded-2xl bg-wa-green text-xs font-bold text-white hover:bg-wa-green-hover"
              >
                Confirmar Venta
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
