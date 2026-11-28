import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tags,
  Trash2,
} from 'lucide-react';
import AdminBottomNav from '../components/admin/AdminBottomNav';
import AdminLogin from '../components/admin/AdminLogin';
import CategoryManagerModal from '../components/admin/CategoryManagerModal';
import DashboardSummary from '../components/admin/DashboardSummary';
import DeleteConfirmModal from '../components/admin/DeleteConfirmModal';
import ProductFormModal from '../components/admin/ProductFormModal';
import QuickProductCard from '../components/admin/QuickProductCard';
import SaleModal from '../components/admin/SaleModal';
import SalesHistoryView from '../components/admin/SalesHistoryView';
import { PRODUCT_STATUSES, STORE_CONFIG } from '../config/store';
import { isMysqlMode } from '../lib/supabase';
import {
  getAdminSession,
  signOutAdmin,
  subscribeAuthChanges,
} from '../services/authService';
import {
  deleteProduct,
  fetchAdminProducts,
  fetchCategories,
  fetchSalesHistory,
  quickUpdateStatus,
} from '../services/catalogService';
import { formatBs } from '../utils/formatters';

const STATUS_SELECT_STYLES = {
  Disponible: 'border-sage-border bg-sage-bg text-sage-text',
  Vendido: 'border-soldrose-border bg-soldrose-bg text-soldrose-text',
};

export default function AdminPage() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('products'); // 'dashboard' | 'products' | 'sales'
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productToDelete, setProductToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyProductId, setBusyProductId] = useState(null);

  const [saleModalState, setSaleModalState] = useState({
    open: false,
    product: null,
    markAsSold: false,
  });

  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    let mounted = true;

    getAdminSession().then((activeSession) => {
      if (!mounted) return;
      setSession(activeSession);
      setAuthLoading(false);
    });

    const unsubscribe = subscribeAuthChanges((nextSession) => {
      setSession(nextSession);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 2800);
  };

  const loadAdminData = useCallback(async () => {
    if (!session) return;
    setDataLoading(true);
    setErrorMsg('');

    try {
      const [cats, prods, salesList] = await Promise.all([
        fetchCategories(),
        fetchAdminProducts(),
        fetchSalesHistory(),
      ]);
      setCategories(cats);
      setProducts(prods);
      setSales(salesList);
    } catch (err) {
      console.error('Error cargando panel admin:', err);
      setErrorMsg(err?.message || 'Error al cargar la información.');
    } finally {
      setDataLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (session) {
      loadAdminData();
    }
  }, [session, loadAdminData]);

  const handleSignOut = async () => {
    await signOutAdmin();
    setSession(null);
  };

  // Cuando el vendedor cambia estado desde Productos tras negociar por WhatsApp:
  // - Si elige 'Vendido', abre modal para confirmar precio final (con posible rebaja) y registrar venta.
  // - Si elige 'Disponible', actualiza directamente en BD.
  const handleStatusSelect = async (product, nextStatus) => {
    if (product.status === nextStatus) return;

    if (nextStatus === 'Vendido') {
      setSaleModalState({ open: true, product, markAsSold: true });
      return;
    }

    setBusyProductId(product.id);
    try {
      const updated = await quickUpdateStatus(product.id, nextStatus);
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast(`Estado actualizado a ${updated.status}`);
    } catch (err) {
      showToast(err?.message || 'No se pudo cambiar el estado');
    } finally {
      setBusyProductId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;
    setDeleting(true);
    try {
      await deleteProduct(productToDelete);
      setProducts((prev) => prev.filter((p) => p.id !== productToDelete.id));
      showToast('Producto eliminado');
      setProductToDelete(null);
    } catch (err) {
      showToast(err?.message || 'Error al eliminar el producto');
    } finally {
      setDeleting(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        item.name?.toLowerCase().includes(q) ||
        item.categories?.name?.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, statusFilter]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-canvas-bg flex items-center justify-center">
        <div className="text-center">
          <Sparkles className="mx-auto h-8 w-8 animate-pulse text-rose-gold" />
          <p className="mt-2 text-xs font-semibold text-taupe">Verificando sesión...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return <AdminLogin onLoginSuccess={setSession} />;
  }

  const navTabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'products', label: 'Productos (CRUD)' },
    { id: 'sales', label: 'Historial de Ventas' },
  ];

  return (
    <div className="min-h-screen bg-canvas-bg text-charcoal pb-24 md:pb-12">
      {/* Barra superior oscura elegante tipo sistema */}
      <header className="sticky top-0 z-30 bg-[#1F1A1C] text-white shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5">
          {/* Marca y estado de BD */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-champagne-gold text-charcoal font-serif font-bold text-sm">
              JH
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-sm font-bold tracking-wider sm:text-base">
                  {STORE_CONFIG.name}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-wa-green/25 border border-wa-green/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Supabase Conectado
                </span>
              </div>
              <p className="text-[10px] text-white/70 sm:hidden truncate max-w-[190px]">
                {session.user?.username || 'georgielli123'}
              </p>
            </div>
          </div>

          {/* Tabs Desktop */}
          <nav
            aria-label="Secciones de administración"
            className="hidden items-center gap-1 md:flex"
          >
            {navTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  activeTab === t.id
                    ? 'bg-white/15 text-white'
                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          {/* Acciones derecha */}
          <div className="flex items-center gap-2">
            <span className="hidden xl:inline-block rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-white/90">
              {session.user?.username || 'georgielli123'}
            </span>

            <button
              type="button"
              onClick={loadAdminData}
              disabled={dataLoading}
              aria-label="Actualizar datos"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
            >
              <RefreshCw className={`h-4 w-4 ${dataLoading ? 'animate-spin' : ''}`} />
            </button>

            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ver Catálogo</span>
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Cerrar sesión"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-3 text-xs font-bold text-white transition hover:bg-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 pt-5">
        {errorMsg && (
          <div className="rounded-2xl border border-soldrose-border bg-soldrose-bg p-4 text-xs font-medium text-soldrose-text">
            {errorMsg}
          </div>
        )}

        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-serif text-xl font-bold text-charcoal sm:text-2xl">
                  Dashboard General
                </h1>
                <p className="text-xs text-taupe">
                  Métricas en tiempo real de inventario, ventas y ganancias calculadas.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('sales')}
                  className="inline-flex h-10 items-center gap-1.5 rounded-2xl bg-wa-green px-3.5 text-xs font-bold text-white shadow-sm hover:bg-wa-green-hover"
                >
                  Ver Historial de Ventas
                </button>
              </div>
            </div>

            <DashboardSummary
              products={products}
              sales={sales}
            />
          </div>
        )}

        {/* TAB 2: PRODUCTOS (CRUD) */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="font-serif text-xl font-bold text-charcoal sm:text-2xl">
                  Gestión de Productos
                </h1>
                <p className="mt-0.5 text-xs text-taupe">
                  Administra el catálogo, costos confidenciales, precios en Bolivianos
                  (Bs.) y fotos desde tu PC o celular.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(true)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border border-dusty-border bg-white px-4 text-xs font-bold text-charcoal shadow-sm hover:border-rose-gold"
                >
                  <Tags className="h-4 w-4 text-rose-gold" />
                  Gestionar Categorías
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setIsProductModalOpen(true);
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl bg-rose-gold px-4 text-xs font-bold text-white shadow-sm hover:bg-rose-gold-hover"
                >
                  <Plus className="h-4 w-4" />
                  Añadir Producto
                </button>
              </div>
            </div>

            {/* Buscador + Filtro de estados */}
            <div className="flex flex-col gap-2.5 rounded-3xl border border-dusty-border bg-white p-3.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nombre..."
                  className="h-10 w-full rounded-2xl border border-dusty-border bg-cream/60 pl-10 pr-4 text-sm text-charcoal placeholder:text-taupe/70 focus:border-rose-gold focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrar por estado"
                className="h-10 rounded-2xl border border-dusty-border bg-cream/60 px-3.5 text-xs font-semibold text-charcoal focus:border-rose-gold focus:outline-none"
              >
                <option value="all">Todos los Estados</option>
                {PRODUCT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Lista / Tabla de productos */}
            {dataLoading && products.length === 0 ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-28 rounded-3xl border border-dusty-border bg-white animate-pulse"
                  />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-3xl border border-dusty-border bg-white p-10 text-center">
                <Sparkles className="mx-auto h-8 w-8 text-rose-gold/60" />
                <p className="mt-2 font-serif text-base font-bold text-charcoal">
                  No hay productos para mostrar
                </p>
                <p className="mt-1 text-xs text-taupe">
                  Haz clic en &ldquo;Añadir Producto&rdquo; para publicar tu primer artículo.
                </p>
              </div>
            ) : (
              <>
                {/* Tabla Desktop (estilo captura) */}
                <div className="hidden overflow-x-auto rounded-3xl border border-dusty-border bg-white shadow-sm md:block">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-dusty-border bg-cream/70 text-[11px] font-bold uppercase tracking-wider text-taupe">
                      <tr>
                        <th className="px-4 py-3.5">Producto</th>
                        <th className="px-4 py-3.5">Categoría</th>
                        <th className="px-4 py-3.5">Precio Costo (Base)</th>
                        <th className="px-4 py-3.5">Precio Venta</th>
                        <th className="px-4 py-3.5">Margen Unitario</th>
                        <th className="px-4 py-3.5">Stock</th>
                        <th className="px-4 py-3.5">Estado</th>
                        <th className="px-4 py-3.5 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dusty-border/60">
                      {filteredProducts.map((product) => {
                        const hasCost =
                          product.cost_price !== null &&
                          product.cost_price !== undefined;
                        const unitMargin = hasCost
                          ? Number(product.retail_price || 0) -
                            Number(product.cost_price)
                          : null;
                        const isBusy = busyProductId === product.id;

                        return (
                          <tr key={product.id} className="hover:bg-cream/40">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-dusty-border bg-cream">
                                  {product.image_url ? (
                                    <img
                                      src={product.image_url}
                                      alt={product.name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center text-rose-gold/50">
                                      <Sparkles className="h-4 w-4" />
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-charcoal truncate max-w-[200px]">
                                    {product.name}
                                  </p>
                                  <p className="text-[10px] font-mono text-taupe">
                                    ID: #{String(product.id).slice(0, 8)}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="inline-flex rounded-lg border border-dusty-border bg-cream px-2.5 py-1 text-[11px] font-semibold text-charcoal">
                                {product.categories?.name || 'General'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-taupe font-medium">
                              {hasCost ? (
                                formatBs(product.cost_price, true)
                              ) : (
                                <span className="text-taupe/60 italic text-[11px]">
                                  Sin costo
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-bold text-charcoal">
                                {formatBs(product.retail_price, true)}
                              </p>
                              {product.wholesale_price ? (
                                <p className="text-[10px] font-semibold text-rose-gold-hover">
                                  Mayor: {formatBs(product.wholesale_price, true)}
                                </p>
                              ) : null}
                            </td>
                            <td className="px-4 py-3">
                              {hasCost ? (
                                <span
                                  className={`font-bold ${
                                    unitMargin >= 0
                                      ? 'text-wa-green-text'
                                      : 'text-soldrose-text'
                                  }`}
                                >
                                  {unitMargin >= 0 ? '+' : ''}
                                  {formatBs(unitMargin, true)}
                                </span>
                              ) : (
                                <span className="text-taupe/60 font-semibold">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3 font-bold text-charcoal">
                              {product.stock} u.
                            </td>
                            <td className="px-4 py-3">
                              <select
                                aria-label={`Estado de ${product.name}`}
                                value={product.status}
                                disabled={isBusy}
                                onChange={(e) =>
                                  handleStatusSelect(product, e.target.value)
                                }
                                className={`h-8 rounded-full border px-3 text-[11px] font-bold focus:outline-none ${
                                  STATUS_SELECT_STYLES[product.status] ||
                                  STATUS_SELECT_STYLES.Disponible
                                }`}
                              >
                                {PRODUCT_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy || Number(product.stock) <= 0}
                                  onClick={() =>
                                    setSaleModalState({
                                      open: true,
                                      product,
                                      markAsSold: false,
                                    })
                                  }
                                  title="Registrar venta"
                                  className="inline-flex h-8 items-center gap-1 rounded-xl bg-wa-green px-2.5 text-[11px] font-bold text-white hover:bg-wa-green-hover disabled:opacity-40"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Vender
                                </button>

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setEditingProduct(product);
                                    setIsProductModalOpen(true);
                                  }}
                                  aria-label={`Editar ${product.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-dusty-border bg-cream/60 text-charcoal hover:border-rose-gold"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setProductToDelete(product)}
                                  aria-label={`Eliminar ${product.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-soldrose-bg text-soldrose-text hover:opacity-85"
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

                {/* Tarjetas Móvil */}
                <div className="grid grid-cols-1 gap-3 md:hidden">
                  {filteredProducts.map((product) => (
                    <QuickProductCard
                      key={product.id}
                      product={product}
                      busy={busyProductId === product.id}
                      onStatusSelect={handleStatusSelect}
                      onRegisterSale={(prod) =>
                        setSaleModalState({
                          open: true,
                          product: prod,
                          markAsSold: false,
                        })
                      }
                      onEdit={(prod) => {
                        setEditingProduct(prod);
                        setIsProductModalOpen(true);
                      }}
                      onRequestDelete={setProductToDelete}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: HISTORIAL DE VENTAS */}
        {activeTab === 'sales' && (
          <SalesHistoryView
            sales={sales}
            onNewSale={() =>
              setSaleModalState({ open: true, product: null, markAsSold: false })
            }
            onRefresh={loadAdminData}
            onToast={showToast}
          />
        )}
      </main>

      {/* Toast */}
      {toastMsg && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-charcoal px-4 py-2 text-xs font-semibold text-white shadow-lg">
          {toastMsg}
        </div>
      )}

      {/* Barra inferior móvil (3 pestañas) */}
      <AdminBottomNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Modales */}
      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={categories}
        onCategoriesChanged={loadAdminData}
      />

      <ProductFormModal
        isOpen={isProductModalOpen}
        onClose={() => {
          setIsProductModalOpen(false);
          setEditingProduct(null);
        }}
        productToEdit={editingProduct}
        categories={categories}
        onSaved={loadAdminData}
        onCategoriesChanged={loadAdminData}
      />

      <SaleModal
        isOpen={saleModalState.open}
        onClose={() =>
          setSaleModalState({ open: false, product: null, markAsSold: false })
        }
        product={saleModalState.product}
        products={products}
        markAsSoldDefault={saleModalState.markAsSold}
        onSaved={async () => {
          await loadAdminData();
          showToast('Venta registrada en el Historial');
        }}
      />

      <DeleteConfirmModal
        product={productToDelete}
        deleting={deleting}
        onCancel={() => setProductToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
