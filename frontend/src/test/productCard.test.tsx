import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ProductCard } from '../components/product/ProductCard';
import { makeProduct } from './fixtures';

describe('adição rápida no cartão de produto', () => {
  it('chama onAdd com o produto sem tirar o link de detalhe do cartão', async () => {
    const product = makeProduct({ id: 7, name: 'Poção de Cura' });
    const onAdd = vi.fn();
    render(
      <MemoryRouter>
        <ProductCard product={product} onAdd={onAdd} />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: /Poção de Cura/i });
    expect(link).toHaveAttribute('href', '/produto/7');

    await userEvent.click(screen.getByRole('button', { name: /Adicionar Poção de Cura ao saco/i }));
    expect(onAdd).toHaveBeenCalledWith(product);
    expect(document.querySelector('.item-slot__burst-gain')).toHaveTextContent('+1');
    expect(document.querySelectorAll('.item-slot__burst-coin')).toHaveLength(5);
  });

  it('não renderiza o botão quando onAdd não é informado', () => {
    render(
      <MemoryRouter>
        <ProductCard product={makeProduct({ id: 8, name: 'Escudo' })} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('button', { name: /Adicionar/i })).not.toBeInTheDocument();
  });
});
