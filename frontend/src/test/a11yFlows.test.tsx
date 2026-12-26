import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ProductCard } from '../components/product/ProductCard';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { ToastProvider } from '../context/ToastContext';
import CartPage from '../pages/CartPage';
import LoginPage from '../pages/LoginPage';
import { saveCart } from '../utils/cart';
import { jsonResponse, makeProduct, mockFetch } from './fixtures';

describe('formulários acessíveis', () => {
  it('anuncia erros de login como alerta e foca o primeiro campo inválido', async () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    await userEvent.click(screen.getByRole('button', { name: /Entrar/i }));

    const emailInput = screen.getByLabelText(/E-mail/i);
    expect(document.activeElement).toBe(emailInput);
    expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    const emailError = screen.getByText('Informe seu e-mail.');
    expect(emailError).toHaveAttribute('role', 'alert');
    expect(screen.getByText('Informe sua senha.')).toHaveAttribute('role', 'alert');
  });
});

describe('diálogos de confirmação', () => {
  it('foca o cancelar, fecha com Escape e devolve o foco ao botão que abriu o diálogo do saco', async () => {
    saveCart([{ productId: 1, name: 'Espada de Cobre', price: 45.5, quantity: 2, addedAt: 1 }]);
    const product = makeProduct({ id: 1, name: 'Espada de Cobre', price: 45.5 });
    mockFetch((url) => {
      if (url.includes('/products?')) {
        return jsonResponse([product], { headers: { 'X-Total-Count': '1' } });
      }
      return jsonResponse([]);
    });

    render(
      <MemoryRouter initialEntries={['/carrinho']}>
        <AuthProvider>
          <ToastProvider>
            <CartProvider>
              <Routes>
                <Route path="/carrinho" element={<CartPage />} />
                <Route path="/catalogo" element={<div>CATALOGO</div>} />
                <Route path="/login" element={<div>LOGIN</div>} />
                <Route path="/cadastro" element={<div>CADASTRO</div>} />
                <Route path="/checkout" element={<div>CHECKOUT</div>} />
              </Routes>
            </CartProvider>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    const trigger = await screen.findByRole('button', { name: /Esvaziar saco/i });
    await userEvent.click(trigger);
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Manter itens' }));

    await userEvent.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });
});

describe('tooltip do cartão de produto', () => {
  it('fecha o tooltip visual com Escape sem remover a descrição acessível do link', async () => {
    const product = makeProduct({ id: 1, name: 'Espada de Cobre', description: 'Lâmina antiga.' });
    render(
      <MemoryRouter>
        <ProductCard product={product} />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: /Espada de Cobre/i });
    expect(link).toHaveAccessibleDescription('Lâmina antiga.');
    const card = link.closest('article')!;
    expect(card).not.toHaveClass('item-slot--tooltip-dismissed');

    link.focus();
    await userEvent.keyboard('{Escape}');
    expect(card).toHaveClass('item-slot--tooltip-dismissed');
  });
});
