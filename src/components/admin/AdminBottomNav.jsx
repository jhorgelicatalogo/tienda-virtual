import { LayoutDashboard, Package, ReceiptText } from 'lucide-react';

export default function AdminBottomNav({
  activeTab,
  onSelectTab,
}) {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Productos', icon: Package },
    { id: 'sales', label: 'Ventas', icon: ReceiptText },
  ];

  return (
    <nav
      aria-label="Navegación rápida de administrador"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-dusty-border bg-white/95 backdrop-blur-md pb-safe md:hidden"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-3 gap-1 px-2 pt-1.5 pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl transition active:scale-95 ${
                isActive
                  ? 'bg-blush-header/70 text-charcoal font-bold'
                  : 'text-taupe hover:bg-cream'
              }`}
            >
              <Icon
                className={`h-5 w-5 ${
                  isActive ? 'text-charcoal' : 'text-rose-gold'
                }`}
              />
              <span className="text-[11px]">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
