import { useCallback } from 'react';
import type { Product } from '../api/types';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { cartFailureMessage } from '../utils/cartMessages';

/** Adiciona uma unidade do produto ao saco e informa o resultado por toast. */
export function useQuickAdd(): (product: Product) => void {
  const { addItem } = useCart();
  const { pushToast } = useToast();

  return useCallback(
    (product: Product) => {
      const result = addItem(product, 1);
      if (result.ok) {
        pushToast(`${product.name} adicionado ao saco.`, { tone: 'success' });
        return;
      }
      pushToast(cartFailureMessage(result.reason), { tone: 'error' });
    },
    [addItem, pushToast],
  );
}
