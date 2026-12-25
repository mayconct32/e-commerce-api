import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Product } from '../api/types';
import {
  addItem as addItemToCart,
  cartCount,
  cartSubtotalCents,
  CART_STORAGE_KEY,
  clearItems,
  loadCart,
  normalizeCart,
  removeItem as removeItemFromCart,
  saveCart,
  syncProducts,
  updateQuantity as updateQuantityInCart,
  type CartItem,
  type CartMutationResult,
} from '../utils/cart';

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotalCents: number;
  addItem: (product: Pick<Product, 'id' | 'name' | 'price'>, quantity?: number) => CartMutationResult;
  updateQuantity: (productId: number, quantity: number) => void;
  removeItem: (productId: number) => void;
  clear: () => void;
  syncItems: (products: Array<Pick<Product, 'id' | 'name' | 'price'>>) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => loadCart());

  useEffect(() => {
    saveCart(items);
  }, [items]);

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== CART_STORAGE_KEY) return;
      if (event.newValue === null) {
        setItems([]);
        return;
      }
      try {
        const parsed = JSON.parse(event.newValue) as unknown;
        setItems(normalizeCart(parsed));
      } catch {
        // Conteúdo inválido de outra aba: ignora.
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const addItem = useCallback(
    (product: Pick<Product, 'id' | 'name' | 'price'>, quantity = 1) => {
      let result: CartMutationResult = { ok: false, reason: 'invalid_product', items: [] };
      setItems((current) => {
        result = addItemToCart(current, product, quantity);
        return result.items;
      });
      return result;
    },
    [],
  );

  const updateQuantity = useCallback((productId: number, quantity: number) => {
    setItems((current) => updateQuantityInCart(current, productId, quantity));
  }, []);

  const removeItem = useCallback((productId: number) => {
    setItems((current) => removeItemFromCart(current, productId));
  }, []);

  const clear = useCallback(() => {
    setItems(clearItems());
  }, []);

  const syncItems = useCallback((products: Array<Pick<Product, 'id' | 'name' | 'price'>>) => {
    setItems((current) => syncProducts(current, products));
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: cartCount(items),
      subtotalCents: cartSubtotalCents(items),
      addItem,
      updateQuantity,
      removeItem,
      clear,
      syncItems,
    }),
    [items, addItem, updateQuantity, removeItem, clear, syncItems],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart deve ser usado dentro de CartProvider');
  }
  return context;
}
