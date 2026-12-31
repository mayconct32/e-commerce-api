import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Icon } from './Icon';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Isola falhas de renderização de uma rota sem derrubar o cabeçalho e o rodapé. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Erro de renderização isolado pelo ErrorBoundary:', error, info);
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="container route-error">
        <section className="panel state-panel" role="alert" aria-labelledby="route-error-title">
          <span className="state-panel__art" aria-hidden="true">
            <Icon name="alert" size={44} />
          </span>
          <h1 id="route-error-title" className="state-panel__title">
            Algo saiu dos trilhos
          </h1>
          <p className="state-panel__text">
            Esta tela encontrou um erro inesperado. Recarregue a página ou volte ao início para
            continuar navegando.
          </p>
          <div className="state-panel__actions">
            <button type="button" className="btn btn--gold" onClick={() => window.location.reload()}>
              Recarregar página
            </button>
            <a href="/" className="btn btn--wood">
              Ir para o início
            </a>
          </div>
        </section>
      </div>
    );
  }
}
