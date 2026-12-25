import { Link } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { usePageTitle } from '../hooks/usePageTitle';

export default function NotFoundPage() {
  usePageTitle('Página não encontrada');

  return (
    <div className="page-shell">
      <div className="container container--narrow">
        <div className="panel state-panel">
          <p className="not-found__code" aria-hidden="true">
            404
          </p>
          <span className="state-panel__art" aria-hidden="true">
            <Icon name="search" size={46} />
          </span>
          <h1 className="state-panel__title">Essa trilha não está no mapa</h1>
          <p className="state-panel__text">
            O caminho que você tentou seguir não existe neste empório. Talvez o item tenha
            saído do balcão ou o link esteja incompleto.
          </p>
          <div className="state-panel__actions">
            <Link to="/" className="btn btn--gold">
              Voltar ao início
            </Link>
            <Link to="/catalogo" className="btn btn--wood">
              <Icon name="package" size={18} />
              Ver catálogo
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
