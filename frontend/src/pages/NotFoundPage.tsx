import { Link } from 'react-router-dom';
import { CreatureSprite } from '../components/art/CreatureSprite';
import { Icon } from '../components/ui/Icon';
import { usePageTitle } from '../hooks/usePageTitle';

export default function NotFoundPage() {
  usePageTitle('Página não encontrada');

  return (
    <div className="page-shell not-found-page">
      <div className="container container--narrow">
        <div className="panel state-panel not-found">
          <div className="not-found__scene" aria-hidden="true">
            <span className="not-found__code">404</span>
            <span className="not-found__creature">
              <CreatureSprite creature="moonLord" />
            </span>
          </div>
          <h1 className="state-panel__title">Página não encontrada</h1>
          <p className="state-panel__text">
            Esse caminho não leva a lugar nenhum — ou o item saiu do catálogo.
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
