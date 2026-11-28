import {
  Boxes,
  CheckCircle2,
  Coins,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { formatBs } from '../../utils/formatters';

export default function DashboardSummary({
  products = [],
  sales = [],
}) {
  const activeCount = products.filter((p) => p.status === 'Disponible').length;
  const totalStock = products.reduce(
    (sum, p) => sum + Math.max(0, Number(p.stock || 0)),
    0
  );

  const inventoryRetailValue = products.reduce(
    (sum, p) =>
      sum + Math.max(0, Number(p.stock || 0)) * Number(p.retail_price || 0),
    0
  );

  const includedSales = sales.filter((s) => s.included_in_dashboard);

  // 1. Total Ventas Cobradas (Suma total del precio de venta de todos los productos vendidos)
  const salesRevenue = includedSales.reduce(
    (sum, s) => sum + Number(s.sale_price || 0),
    0
  );

  // Desglose de ventas con costo vs sin costo registrado
  const salesWithCost = includedSales.filter(
    (s) => s.cost_price !== null && s.cost_price !== undefined
  );
  const salesWithoutCost = includedSales.filter(
    (s) => s.cost_price === null || s.cost_price === undefined
  );

  // 2. Costo Total de lo vendido
  const totalCostSold = salesWithCost.reduce(
    (sum, s) => sum + Number(s.cost_price || 0),
    0
  );

  // 3. Ganancia Neta Calculada (sobre productos con costo registrado)
  const totalNetProfit = salesWithCost.reduce(
    (sum, s) => sum + Number(s.net_profit || 0),
    0
  );

  // 4. Ingresos por ventas sin costo registrado (venta directa)
  const revenueWithoutCost = salesWithoutCost.reduce(
    (sum, s) => sum + Number(s.sale_price || 0),
    0
  );

  const totalSoldUnits = products.reduce(
    (sum, p) => sum + Math.max(0, Number(p.sold_count || 0)),
    0
  );

  const cards = [
    {
      label: 'Total Ventas Cobradas',
      value: formatBs(salesRevenue, true),
      sub: `${includedSales.length} ventas registradas`,
      icon: TrendingUp,
      accent: 'text-wa-green-text bg-sage-bg',
    },
    {
      label: 'Costo Total de lo Vendido',
      value: formatBs(totalCostSold, true),
      sub: `${salesWithCost.length} ventas con costo registrado`,
      icon: Receipt,
      accent: 'text-ambercream-text bg-ambercream-bg',
    },
    {
      label: 'Ganancia Neta Real',
      value: `${totalNetProfit >= 0 ? '+' : ''}${formatBs(totalNetProfit, true)}`,
      sub: 'Utilidad neta sobre productos con costo',
      icon: Coins,
      accent: 'text-wa-green-text bg-sage-bg',
    },
    {
      label: 'Ventas sin Costo Base',
      value: formatBs(revenueWithoutCost, true),
      sub: `${salesWithoutCost.length} ventas sin costo asignado`,
      icon: ShoppingBag,
      accent: 'text-rose-gold-hover bg-rose-gold-light',
    },
    {
      label: 'Stock en Almacén',
      value: `${totalStock} u.`,
      sub: `Valor venta: ${formatBs(inventoryRetailValue)}`,
      icon: Boxes,
      accent: 'text-charcoal bg-cream',
    },
    {
      label: 'Productos Disponibles',
      value: `${activeCount}`,
      sub: `de ${products.length} productos (${totalSoldUnits} u. vendidas)`,
      icon: CheckCircle2,
      accent: 'text-sage-text bg-sage-bg',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Cuadrícula de tarjetas principales */}
      <section
        aria-label="Resumen de inventario y contabilidad"
        className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-3"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-3xl border border-dusty-border bg-white p-3.5 sm:p-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-taupe sm:text-xs">
                  {card.label}
                </span>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${card.accent}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 truncate font-serif text-lg font-bold text-charcoal sm:text-2xl">
                {card.value}
              </p>
              <p className="mt-0.5 truncate text-[11px] font-medium text-taupe">
                {card.sub}
              </p>
            </div>
          );
        })}
      </section>

      {/* Balance y Desglose Financiero */}
      <div className="rounded-3xl border border-dusty-border bg-white p-4 shadow-sm">
        <h3 className="font-serif text-sm font-bold text-charcoal sm:text-base mb-3 flex items-center gap-2">
          <Wallet className="h-4 w-4 text-rose-gold" />
          Balance de Ventas &amp; Costos
        </h3>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-2xl border border-dusty-border/80 bg-cream/50 p-3">
            <span className="block text-[11px] font-bold text-taupe uppercase tracking-wider">
              1. Total Cobrado (Venta Bruta)
            </span>
            <span className="mt-1 block text-lg font-bold text-charcoal">
              {formatBs(salesRevenue, true)}
            </span>
            <span className="text-[10px] text-taupe">
              Suma de todas las ventas del catálogo
            </span>
          </div>

          <div className="rounded-2xl border border-dusty-border/80 bg-cream/50 p-3">
            <span className="block text-[11px] font-bold text-taupe uppercase tracking-wider">
              2. Costo Total Registrado
            </span>
            <span className="mt-1 block text-lg font-bold text-ambercream-text">
              {formatBs(totalCostSold, true)}
            </span>
            <span className="text-[10px] text-taupe">
              Inversión en productos con costo
            </span>
          </div>

          <div className="rounded-2xl border border-dusty-border/80 bg-cream/50 p-3">
            <span className="block text-[11px] font-bold text-taupe uppercase tracking-wider">
              3. Ganancia Neta Calculada
            </span>
            <span className="mt-1 block text-lg font-bold text-wa-green-text">
              {totalNetProfit >= 0 ? '+' : ''}{formatBs(totalNetProfit, true)}
            </span>
            <span className="text-[10px] text-taupe">
              Margen de ventas con costo registrado
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
