import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'jhorgeli_cart_v1';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignorar errores de almacenamiento privado
    }
  }, [items]);

  const addItem = (product, quantity = 1) => {
    if (!product || product.status === 'Vendido' || Number(product.stock) <= 0) {
      return;
    }

    setItems((prev) => {
      const maxStock = Math.max(1, Number(product.stock || 1));
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: Math.min(maxStock, item.quantity + quantity) }
            : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          retail_price: Number(product.retail_price || 0),
          wholesale_price: product.wholesale_price ? Number(product.wholesale_price) : null,
          image_url: product.image_url,
          stock: maxStock,
          categoryName: product.categories?.name || '',
          quantity: Math.min(maxStock, Math.max(1, quantity)),
        },
      ];
    });
  };

  const updateQuantity = (productId, newQty) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.id !== productId) return item;
          const clamped = Math.min(item.stock, Math.max(0, newQty));
          return { ...item, quantity: clamped };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (productId) => {
    setItems((prev) => prev.filter((item) => item.id !== productId));
  };

  const clearCart = () => setItems([]);

  const value = useMemo(() => {
    const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = items.reduce(
      (sum, item) => sum + Number(item.retail_price || 0) * item.quantity,
      0
    );
    return {
      items,
      totalCount,
      totalAmount,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart debe usarse dentro de CartProvider');
  }
  return ctx;
}
