import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

const EMPTY = { id: null, items: [], subtotal: '0', item_count: 0 };

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();

  const [cart, setCart] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  // Per-item ids currently mid-request, so each row can show its own spinner
  // instead of blanking the whole cart.
  const [pending, setPending] = useState(() => new Set());

  const refresh = useCallback(async () => {
    try {
      setCart(await api.cart());
    } catch {
      setCart(EMPTY);
    } finally {
      setLoading(false);
    }
  }, []);

  // Re-read after the session settles and whenever the signed-in user
  // changes, since the server merges the guest cart on login.
  useEffect(() => {
    if (authLoading) return;
    refresh();
  }, [authLoading, user?.id, refresh]);

  const withPending = useCallback(async (key, work) => {
    setPending((current) => new Set(current).add(key));
    try {
      return await work();
    } finally {
      setPending((current) => {
        const next = new Set(current);
        next.delete(key);
        return next;
      });
    }
  }, []);

  // `silent` suppresses the per-item toast when a caller adds several items
  // at once (reorder) and wants to report the batch result itself.
  const addItem = useCallback(
    async (product, quantity = 1, { silent = false } = {}) => {
      try {
        const data = await withPending(`product:${product.id}`, () =>
          api.addToCart(product.id, quantity),
        );
        setCart(data);
        if (!silent) toast.success(`${product.name} added to cart`);
        return true;
      } catch (err) {
        if (!silent) toast.error(err.message);
        return false;
      }
    },
    [toast, withPending],
  );

  const setQuantity = useCallback(
    async (itemId, quantity) => {
      try {
        setCart(
          await withPending(`item:${itemId}`, () =>
            api.setCartQuantity(itemId, quantity),
          ),
        );
      } catch (err) {
        toast.error(err.message);
      }
    },
    [toast, withPending],
  );

  const removeItem = useCallback(
    async (itemId) => {
      try {
        setCart(
          await withPending(`item:${itemId}`, () => api.removeCartItem(itemId)),
        );
        toast.info('Removed from cart');
      } catch (err) {
        toast.error(err.message);
      }
    },
    [toast, withPending],
  );

  const clear = useCallback(() => setCart(EMPTY), []);

  const quantityOf = useCallback(
    (productId) =>
      cart.items.find((item) => item.product.id === productId)?.quantity ?? 0,
    [cart.items],
  );

  const value = useMemo(
    () => ({
      cart,
      loading,
      count: cart.item_count,
      subtotal: Number(cart.subtotal || 0),
      isPending: (key) => pending.has(key),
      addItem,
      setQuantity,
      removeItem,
      quantityOf,
      refresh,
      clear,
    }),
    [cart, loading, pending, addItem, setQuantity, removeItem, quantityOf, refresh, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
