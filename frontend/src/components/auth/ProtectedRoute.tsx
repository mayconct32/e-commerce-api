import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { buildLoginUrl } from '../../utils/redirect';
import { Icon } from '../ui/Icon';
import { LoadingBlock } from '../ui/PixelLoader';

interface ProtectedRouteProps {
  requireAdmin?: boolean;
}

export function ProtectedRoute({ requireAdmin = false }: ProtectedRouteProps) {
  const { status, user, isAdmin, bootstrapError, retryBootstrap, logout } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="page-shell">
        <div className="container">
          <LoadingBlock label="Conferindo sua credencial…" />
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="page-shell">
        <div className="container container--narrow">
          <div className="panel panel--parchment state-panel">
            <span className="state-panel__art" aria-hidden="true">
              <Icon name="alert" size={44} />
            </span>
            <h1 className="state-panel__title">Não foi possível conferir sua sessão</h1>
            <p className="state-panel__text">
              {bootstrapError ??
                'O servidor não respondeu como esperado. Verifique sua conexão e tente novamente.'}
            </p>
            <div className="state-panel__actions">
              <button
                type="button"
                className="btn btn--wood"
                onClick={() => void retryBootstrap()}
              >
                Tentar novamente
              </button>
              <button type="button" className="btn btn--ghost" onClick={logout}>
                Sair da conta
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status !== 'authenticated' || !user) {
    const redirect = `${location.pathname}${location.search}`;
    return <Navigate to={buildLoginUrl(redirect)} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="page-shell">
        <div className="container container--narrow">
          <div className="panel panel--parchment state-panel">
            <span className="state-panel__art" aria-hidden="true">
              <Icon name="lock" size={44} />
            </span>
            <h1 className="state-panel__title">Sala restrita do mercador</h1>
            <p className="state-panel__text">
              Sua conta não tem o papel de administrador. Se o papel tiver mudado no servidor,
              saia e entre novamente para atualizar a sessão.
            </p>
            <div className="state-panel__actions">
              <Link to="/" className="btn btn--wood">
                Voltar ao início
              </Link>
              <Link to="/catalogo" className="btn btn--ghost">
                Ver catálogo
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
