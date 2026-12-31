import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';

function Boom(): never {
  throw new Error('falha simulada');
}

describe('ErrorBoundary', () => {
  it('exibe o estado de erro com ações seguras quando a tela quebra', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Algo saiu dos trilhos/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Recarregar página/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ir para o início/i })).toHaveAttribute('href', '/');
    spy.mockRestore();
  });
});
