import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CartProvider } from '../context/CartContext';
import { ToastProvider } from '../context/ToastContext';
import ProductDetailPage from '../pages/ProductDetailPage';
import { loadCart } from '../utils/cart';
import { errorResponse, jsonResponse, makeProduct, mockFetch } from './fixtures';

function renderProductDetail(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ToastProvider>
        <CartProvider>
          <Routes>
            <Route path="/produto/:id" element={<ProductDetailPage />} />
            <Route path="/catalogo" element={<div>CATALOGO</div>} />
            <Route path="/carrinho" element={<div>SACO</div>} />
            <Route path="/" element={<div>INICIO</div>} />
          </Routes>
        </CartProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('ProductDetailPage', () => {
  it('sinaliza item inativo e não oferece adição ao saco', async () => {
    const product = makeProduct({ id: 7, name: 'Relíquia Aposentada', is_active: false });
    const fetchSpy = mockFetch((url) => {
      if (url.endsWith('/products/7')) return jsonResponse(product);
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderProductDetail('/produto/7');

    expect(
      await screen.findByRole('heading', { level: 1, name: product.name }),
    ).toBeInTheDocument();
    expect(screen.getByText('Fora do balcão')).toBeInTheDocument();
    expect(screen.getByText('Inativo')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /adicionar ao saco/i })).not.toBeInTheDocument();
    expect(loadCart()).toEqual([]);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('permite adicionar um item ativo ao saco', async () => {
    const product = makeProduct({ id: 8, name: 'Poção de Musgo', price: 12.5 });
    mockFetch((url) => {
      if (url.endsWith('/products/8')) return jsonResponse(product);
      return errorResponse(500, `rota inesperada: ${url}`);
    });

    renderProductDetail('/produto/8');

    const addButton = await screen.findByRole('button', { name: /adicionar ao saco/i });
    await userEvent.click(addButton);

    expect(await screen.findByText(/1 × Poção de Musgo no saco/)).toBeInTheDocument();
    expect(loadCart()).toMatchObject([{ productId: 8, quantity: 1 }]);
  });

  it('mostra item não encontrado sem consultar a API quando o código é inválido', async () => {
    const fetchSpy = mockFetch(() => errorResponse(500, 'não deveria consultar'));

    renderProductDetail('/produto/abc');

    expect(
      await screen.findByRole('heading', { name: 'Item não encontrado' }),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
