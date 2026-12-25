import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CartProvider, useCart } from '../context/CartContext';
import { ToastProvider, useToast } from '../context/ToastContext';
import {
  CART_STORAGE_KEY,
  saveCart,
  type CartItem,
} from '../utils/cart';

function CartProbe() {
  const cart = useCart();
  return (
    <div>
      <p data-testid="count">{cart.count}</p>
      <p data-testid="subtotal">{cart.subtotalCents}</p>
      <ul data-testid="items">
        {cart.items.map((item) => (
          <li key={item.productId}>
            {item.name}|{item.price}|{item.quantity}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => cart.addItem({ id: 3, name: 'Poção', price: 5.5 }, 2)}
      >
        adicionar
      </button>
      <button type="button" onClick={() => cart.updateQuantity(1, 500)}>
        atualizar
      </button>
      <button type="button" onClick={() => cart.removeItem(1)}>
        remover
      </button>
      <button
        type="button"
        onClick={() => cart.syncItems([{ id: 1, name: 'Espada Nova', price: 30 }])}
      >
        sincronizar
      </button>
      <button type="button" onClick={cart.clear}>
        limpar
      </button>
    </div>
  );
}

function ToastProbe() {
  const { pushToast } = useToast();
  return (
    <button
      type="button"
      onClick={() => pushToast('Produto guardado no saco.', { tone: 'success' })}
    >
      avisar
    </button>
  );
}

describe('CartProvider', () => {
  it('carrega o saco salvo e persiste mutações', async () => {
    const seeded: CartItem[] = [
      { productId: 1, name: 'Espada', price: 20, quantity: 2, addedAt: 10 },
    ];
    saveCart(seeded);

    render(
      <CartProvider>
        <CartProbe />
      </CartProvider>,
    );

    expect(screen.getByTestId('count')).toHaveTextContent('2');
    expect(screen.getByTestId('subtotal')).toHaveTextContent('4000');
    expect(screen.getByTestId('items')).toHaveTextContent('Espada|20|2');

    await userEvent.click(screen.getByRole('button', { name: 'adicionar' }));
    expect(screen.getByTestId('count')).toHaveTextContent('4');
    expect(screen.getByTestId('subtotal')).toHaveTextContent('5100');
    expect(screen.getByTestId('items')).toHaveTextContent('Poção|5.5|2');

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? '{}') as {
        items?: CartItem[];
      };
      expect(stored.items).toHaveLength(2);
    });

    await userEvent.click(screen.getByRole('button', { name: 'atualizar' }));
    expect(screen.getByTestId('items')).toHaveTextContent('Espada|20|100');

    await userEvent.click(screen.getByRole('button', { name: 'sincronizar' }));
    expect(screen.getByTestId('items')).toHaveTextContent('Espada Nova|30|100');
    expect(screen.getByTestId('subtotal')).toHaveTextContent('301100');

    await userEvent.click(screen.getByRole('button', { name: 'remover' }));
    expect(screen.getByTestId('items')).not.toHaveTextContent('Espada Nova');
    expect(screen.getByTestId('count')).toHaveTextContent('2');

    await userEvent.click(screen.getByRole('button', { name: 'limpar' }));
    expect(screen.getByTestId('count')).toHaveTextContent('0');
    expect(screen.getByTestId('items')).toBeEmptyDOMElement();
  });

  it('sincroniza alterações do saco feitas em outra aba', async () => {
    render(
      <CartProvider>
        <CartProbe />
      </CartProvider>,
    );
    expect(screen.getByTestId('count')).toHaveTextContent('0');

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: CART_STORAGE_KEY,
          newValue: JSON.stringify({
            version: 1,
            items: [
              { productId: 8, name: 'Corda', price: 4.25, quantity: 3, addedAt: 1 },
            ],
          }),
        }),
      );
    });

    expect(screen.getByTestId('count')).toHaveTextContent('3');
    expect(screen.getByTestId('items')).toHaveTextContent('Corda|4.25|3');

    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: CART_STORAGE_KEY, newValue: null }));
    });
    expect(screen.getByTestId('count')).toHaveTextContent('0');
  });
});

describe('ToastProvider', () => {
  it('anuncia avisos em região viva e permite fechá-los', async () => {
    render(
      <ToastProvider>
        <ToastProbe />
      </ToastProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'avisar' }));
    const toast = await screen.findByText('Produto guardado no saco.');
    expect(toast.closest('[role="status"]')).toHaveTextContent('Sucesso: Produto guardado no saco.');
    expect(screen.getByLabelText('Avisos do empório')).toHaveAttribute('aria-live', 'polite');

    await userEvent.click(screen.getByRole('button', { name: 'Fechar aviso' }));
    expect(screen.queryByText('Produto guardado no saco.')).not.toBeInTheDocument();
  });
});
