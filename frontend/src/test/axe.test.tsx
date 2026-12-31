import { render, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { MusicPlayer } from '../components/music/MusicPlayer';
import { ProductCard } from '../components/product/ProductCard';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { MusicProvider } from '../music/MusicContext';
import LoginPage from '../pages/LoginPage';
import NotFoundPage from '../pages/NotFoundPage';
import { makeProduct } from './fixtures';

async function expectNoViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      // Jsdom não calcula contraste real de cores.
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
}

describe('auditoria automatizada de acessibilidade (axe-core)', () => {
  it('não encontra violações no cartão de produto', async () => {
    const { container } = render(
      <MemoryRouter>
        <main>
          <ProductCard
            product={makeProduct({ id: 1, name: 'Poção de Cura', description: 'Recupera vida.' })}
          />
        </main>
      </MemoryRouter>,
    );
    await expectNoViolations(container);
  });

  it('não encontra violações na tela de login', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/login']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );
    await waitFor(() => expect(container.querySelector('h1')).toBeInTheDocument());
    await expectNoViolations(container);
  });

  it('não encontra violações na página 404', async () => {
    const { container } = render(
      <MemoryRouter>
        <main>
          <NotFoundPage />
        </main>
      </MemoryRouter>,
    );
    await expectNoViolations(container);
  });

  it('não encontra violações no player de música', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const { container } = render(
      <MusicProvider>
        <main>
          <MusicPlayer />
        </main>
      </MusicProvider>,
    );
    await expectNoViolations(container);
  });
});
