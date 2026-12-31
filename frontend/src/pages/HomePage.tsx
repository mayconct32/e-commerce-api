import { Link } from 'react-router-dom';
import { ProductCard, ProductCardSkeleton } from '../components/product/ProductCard';
import { BiomeExplorer } from '../components/world/BiomeExplorer';
import { CreatureRoster } from '../components/world/CreatureRoster';
import { HeroWorld } from '../components/world/HeroWorld';
import { NpcRoster } from '../components/world/NpcRoster';
import { ReferenceInventory } from '../components/world/ReferenceInventory';
import { Icon } from '../components/ui/Icon';
import { LoadingBlock } from '../components/ui/PixelLoader';
import { useCart } from '../context/CartContext';
import { useActiveCatalog } from '../hooks/useActiveCatalog';
import { usePageTitle } from '../hooks/usePageTitle';
import { useQuickAdd } from '../hooks/useQuickAdd';
import '../styles/home.css';

const STEPS = [
  {
    icon: 'package' as const,
    title: 'Encha o saco',
    text: 'Pegue o que quiser no balcão ou no catálogo.',
  },
  {
    icon: 'coin' as const,
    title: 'Feche o pedido',
    text: 'Entre na conta e confira o total.',
  },
  {
    icon: 'shield' as const,
    title: 'Pague no Stripe',
    text: 'Abra o link, pague e volte para confirmar.',
  },
];

export default function HomePage() {
  usePageTitle('Início');
  const { count } = useCart();
  const quickAdd = useQuickAdd();
  const { status, catalog, error, reload } = useActiveCatalog();

  const products = catalog?.items ?? [];
  const featured = products.slice(0, 4);
  const hasProducts = status === 'ready' && products.length > 0;
  const showFewClass = featured.length < 4 ? ' product-grid--few' : '';

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <HeroWorld />
        <div className="hero__inner container">
          <div className="hero__sign">
            <p className="eyebrow eyebrow--gold">Catálogo de Terraria</p>
            <h1 id="hero-title">
              O balcão abriu.{' '}
              <span className="hero__accent">Monte seu saco.</span>
            </h1>
            <p className="hero__lead">
              Do cobre ao lendário: o baú do Mercador está aberto. Encha o saco e pague pelo
              Stripe.
            </p>
            <div className="hero__actions">
              <Link to="/catalogo" className="btn btn--gold btn--lg">
                Abrir catálogo
                <Icon name="arrowRight" size={18} />
              </Link>
              {count > 0 ? (
                <Link to="/carrinho" className="btn btn--wood btn--lg">
                  <Icon name="cart" size={18} />
                  Ver saco ({count})
                </Link>
              ) : (
                <a href="#bau" className="btn btn--wood btn--lg">
                  <Icon name="package" size={18} />
                  Abrir o baú
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {status === 'loading' && (
        <section className="section" aria-label="Carregando catálogo" aria-busy="true">
          <div className="container">
            <LoadingBlock label="Carregando catálogo…" />
            <div className="product-grid" aria-hidden="true">
              <ProductCardSkeleton />
              <ProductCardSkeleton />
              <ProductCardSkeleton />
              <ProductCardSkeleton />
            </div>
          </div>
        </section>
      )}

      {status === 'error' && (
        <section className="section" aria-label="Erro ao carregar o catálogo">
          <div className="container container--narrow">
            <div className="panel state-panel" role="alert">
              <span className="state-panel__art" aria-hidden="true">
                <Icon name="alert" size={44} />
              </span>
              <h2 className="state-panel__title">Não foi possível carregar o catálogo</h2>
              <p className="state-panel__text">{error ?? 'Tente novamente.'}</p>
              <div className="state-panel__actions">
                <button type="button" className="btn btn--gold" onClick={reload}>
                  Tentar novamente
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {status === 'ready' && products.length === 0 && (
        <section className="section" aria-label="Catálogo vazio">
          <div className="container container--narrow">
            <div className="panel state-panel">
              <span className="state-panel__art" aria-hidden="true">
                <Icon name="package" size={46} />
              </span>
              <h2 className="state-panel__title">Nenhum produto ativo</h2>
              <p className="state-panel__text">O baú está vazio por enquanto. Atualize para ver se chegou algo novo.</p>
              <div className="state-panel__actions">
                <button type="button" className="btn btn--wood" onClick={reload}>
                  Atualizar catálogo
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {hasProducts && (
        <section className="section home-shelf" aria-labelledby="prateleira-title">
          <div className="container">
            <div className="section__head">
              <div className="section__intro">
                <h2 id="prateleira-title">Itens no balcão</h2>
              </div>
              <Link to="/catalogo" className="link-arrow">
                Ver catálogo completo
                <Icon name="arrowRight" size={16} />
              </Link>
            </div>

            <div className={`product-grid${showFewClass}`}>
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} onAdd={quickAdd} />
              ))}
            </div>
          </div>
        </section>
      )}

      {hasProducts && (
        <section className="section home-vault" id="bau" aria-labelledby="vault-title">
          <div className="container">
            <div className="section__head">
              <div className="section__intro">
                <h2 id="vault-title">O baú de relíquias</h2>
                <p className="section__lead">O catálogo inteiro, slot por slot.</p>
              </div>
            </div>
            <ReferenceInventory products={products} />
          </div>
        </section>
      )}

      <section
        className="section section--soil home-how"
        id="como-funciona"
        aria-labelledby="como-title"
      >
        <div className="container">
          <div className="section__head">
            <div className="section__intro">
              <h2 id="como-title">Como comprar</h2>
              <p className="section__lead">Do baú ao pagamento, em três passos.</p>
            </div>
          </div>

          <ol className="trail-steps">
            {STEPS.map((step, index) => (
              <li key={step.title} className="trail-step">
                <div className="trail-step__marker">
                  <span className="trail-step__number" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className="trail-step__icon" aria-hidden="true">
                    <Icon name={step.icon} size={22} />
                  </span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="section world-drawer-section" aria-labelledby="mundo-title">
        <div className="container">
          <details className="world-drawer">
            <summary className="world-drawer__summary">
              <span id="mundo-title" className="world-drawer__title">
                Explorar o mundo de Terraria
              </span>
              <span className="world-drawer__hint">
                Espie biomas, moradores e criaturas
              </span>
            </summary>
            <div className="world-drawer__body">
            {status === 'ready' && (
              <section className="section home-biomes" id="biomas" aria-labelledby="biomas-title">
                <div className="container">
                  <div className="section__head">
                    <div className="section__intro">
                      <h2 id="biomas-title">Biomas</h2>
                      <p className="section__lead">Do subsolo ao céu, cada canto do mundo.</p>
                    </div>
                  </div>
                  <BiomeExplorer products={products} />
                </div>
              </section>
            )}

            {status === 'ready' && (
              <section className="section home-npcs" id="moradores" aria-labelledby="npcs-title">
                <div className="container">
                  <div className="section__head">
                    <div className="section__intro">
                      <h2 id="npcs-title">Moradores</h2>
                      <p className="section__lead">Quem vive por aqui e ajuda no acampamento.</p>
                    </div>
                  </div>
                  <NpcRoster />
                </div>
              </section>
            )}

            <section
              className="section home-creatures"
              id="criaturas"
              aria-labelledby="creatures-title"
            >
              <div className="container">
                <div className="section__head">
                  <div className="section__intro">
                    <h2 id="creatures-title">Criaturas</h2>
                    <p className="section__lead">Bichos, monstros e chefes que aparecem pelo caminho.</p>
                  </div>
                </div>
                <CreatureRoster />
              </div>
            </section>

            </div>
          </details>
        </div>
      </section>
    </>
  );
}
