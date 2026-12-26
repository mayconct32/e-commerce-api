import { Link } from 'react-router-dom';
import type { Product } from '../api/types';
import { ProductArt } from '../components/art/ProductArt';
import { ProductCard, ProductCardSkeleton } from '../components/product/ProductCard';
import { BiomeExplorer } from '../components/world/BiomeExplorer';
import { HeroWorld } from '../components/world/HeroWorld';
import { ReferenceInventory } from '../components/world/ReferenceInventory';
import { WorldCycleControls } from '../components/world/WorldCycleControls';
import { Icon } from '../components/ui/Icon';
import { PixelLoader } from '../components/ui/PixelLoader';
import { useCart } from '../context/CartContext';
import { useActiveCatalog } from '../hooks/useActiveCatalog';
import { usePageTitle } from '../hooks/usePageTitle';
import { formatBRL, formatDate } from '../utils/format';
import { getPriceBand } from '../utils/priceBand';

const STEPS = [
  {
    icon: 'package' as const,
    title: 'Escolha no balcão',
    text: 'Explore o catálogo de itens ativos e adicione quantidades ao saco. Ele fica guardado neste navegador.',
  },
  {
    icon: 'coin' as const,
    title: 'Confirme o pedido',
    text: 'Entre na sua conta, revise o saco e crie o pedido. O servidor recalcula os preços e registra os itens.',
  },
  {
    icon: 'shield' as const,
    title: 'Pague pelo Stripe',
    text: 'Você segue para o Stripe Checkout. Ao voltar, verifique o pagamento para confirmar o pedido.',
  },
];

function RelicFeature({ product }: { product: Product }) {
  const band = getPriceBand(product.price);
  const description = product.description?.trim() || 'O mercador ainda não descreveu este item.';

  return (
    <article className={`relic-feature band--${band.key}`}>
      <Link
        to={`/produto/${product.id}`}
        className="relic-feature__link"
        aria-label={`Inspecionar ${product.name}, ${formatBRL(product.price)}`}
      >
        <div className="relic-feature__art">
          <div className="relic-feature__frame">
            <ProductArt product={product} />
            <span className="relic-feature__spark relic-feature__spark--a" aria-hidden="true" />
            <span className="relic-feature__spark relic-feature__spark--b" aria-hidden="true" />
            <span className="relic-feature__spark relic-feature__spark--c" aria-hidden="true" />
          </div>
        </div>
        <div className="relic-feature__info">
          <p className="relic-feature__kicker">Destaque por valor</p>
          <span className={`band-chip band--${band.key}`}>Faixa {band.label}</span>
          <h3 className="relic-feature__name">{product.name}</h3>
          <p className="relic-feature__desc">{description}</p>
          <div className="relic-feature__footer">
            <span className="coin-price relic-feature__price">
              <Icon name="coin" size={22} className="coin-price__icon" />
              <span className="coin-price__value">{formatBRL(product.price)}</span>
            </span>
            <span className="relic-feature__cta">
              Inspecionar
              <Icon name="arrowRight" size={16} />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export default function HomePage() {
  usePageTitle('Início');
  const { count } = useCart();
  const { status, catalog, error, reload } = useActiveCatalog();

  const products = catalog?.items ?? [];
  const featured = products.slice(0, 4);
  const relics = [...products]
    .sort((a, b) => b.price - a.price || a.id - b.id)
    .slice(0, 3);
  const featuredIds = new Set(featured.map((product) => product.id));
  const newest = [...products]
    .filter((product) => !featuredIds.has(product.id))
    .sort((a, b) => {
      const timeDiff = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      if (Number.isFinite(timeDiff) && timeDiff !== 0) return timeDiff;
      return b.id - a.id;
    })
    .slice(0, 4);

  const hasProducts = status === 'ready' && products.length > 0;
  const showFewClass = featured.length < 4 ? ' product-grid--few' : '';

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <HeroWorld />
        <div className="hero__inner container">
          <div className="hero__sign">
            <p className="eyebrow eyebrow--gold">Mercado de aventureiros</p>
            <h1 id="hero-title">
              O balcão abriu.{' '}
              <span className="hero__accent">O que vai na sua mochila?</span>
            </h1>
            <p className="hero__lead">
              Armas, suprimentos e relíquias para quem vive entre clareiras, cavernas e longas
              estradas. Escolha no inventário, guarde no saco e finalize com pagamento seguro
              pelo Stripe.
            </p>
            <div className="hero__actions">
              <Link to="/catalogo" className="btn btn--gold btn--lg">
                Explorar o catálogo
                <Icon name="arrowRight" size={18} />
              </Link>
              {count > 0 ? (
                <Link to="/carrinho" className="btn btn--wood btn--lg">
                  <Icon name="cart" size={18} />
                  Ver saco ({count})
                </Link>
              ) : (
                <a href="#como-funciona" className="btn btn--wood btn--lg">
                  <Icon name="shield" size={18} />
                  Como funciona
                </a>
              )}
            </div>
            <ul className="hero__facts" aria-label="Resumo do empório">
              <li>
                <Icon name="coin" size={14} />
                Preços em reais
              </li>
              <li>
                <Icon name="shield" size={14} />
                Pagamento via Stripe
              </li>
              <li>
                <Icon name="package" size={14} />
                Catálogo ativo da API
              </li>
            </ul>
          </div>
          <div className="hero__clock-wrap">
            <WorldCycleControls helpId="hero-world-help" />
          </div>
        </div>
      </section>

      <section className="trail-strip" aria-label="Sobre a compra no empório">
        <div className="container trail-strip__grid">
          <div className="trail-fact">
            <span className="trail-fact__icon" aria-hidden="true">
              <Icon name="coin" size={22} />
            </span>
            <div>
              <p className="trail-fact__title">Preço confirmado no servidor</p>
              <p className="trail-fact__text">
                O total do pedido é recalculado pela API na hora da compra, com os preços do
                catálogo.
              </p>
            </div>
          </div>
          <div className="trail-fact">
            <span className="trail-fact__icon" aria-hidden="true">
              <Icon name="shield" size={22} />
            </span>
            <div>
              <p className="trail-fact__title">Pagamento pelo Stripe Checkout</p>
              <p className="trail-fact__text">
                A loja cria o link de pagamento e o pedido só fica pago após a confirmação.
              </p>
            </div>
          </div>
          <div className="trail-fact">
            <span className="trail-fact__icon" aria-hidden="true">
              <Icon name="package" size={22} />
            </span>
            <div>
              <p className="trail-fact__title">Catálogo real da API</p>
              <p className="trail-fact__text">
                Sem categorias, estoque ou cupons inventados: só os itens ativos cadastrados no
                balcão.
              </p>
            </div>
          </div>
        </div>
      </section>

      {status === 'loading' && (
        <section className="section" aria-label="Carregando produtos" aria-busy="true">
          <div className="container">
            <div className="loading-block">
              <PixelLoader label="O mercador está abrindo as prateleiras…" />
              <p>O mercador está abrindo as prateleiras…</p>
            </div>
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
              <h2 className="state-panel__title">O mercador não conseguiu abrir as prateleiras</h2>
              <p className="state-panel__text">
                {error ?? 'Não foi possível carregar o catálogo agora.'}
              </p>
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
            <div className="panel panel--parchment state-panel">
              <span className="state-panel__art" aria-hidden="true">
                <Icon name="package" size={46} />
              </span>
              <h2 className="state-panel__title">O balcão está sendo arrumado</h2>
              <p className="state-panel__text">
                Ainda não há produtos ativos cadastrados no servidor. Volte em instantes ou
                tente atualizar o catálogo.
              </p>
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
                <p className="eyebrow">Prateleira principal</p>
                <h2 id="prateleira-title">No balcão agora</h2>
                <p className="section__lead">
                  Os primeiros itens ativos do catálogo, exatamente como o servidor devolve.
                  Selecione um slot para ler a descrição.
                </p>
              </div>
              <Link to="/catalogo" className="link-arrow">
                Ver catálogo completo
                <Icon name="arrowRight" size={16} />
              </Link>
            </div>

            <div className={`product-grid${showFewClass}`}>
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {status === 'ready' && (
        <section
          className="section section--biomes home-biomes"
          id="biomas"
          aria-labelledby="biomas-title"
        >
          <div className="container">
            <div className="section__head">
              <div className="section__intro">
                <p className="eyebrow">Mapa do mundo</p>
                <h2 id="biomas-title">Nove cantos, um só empório</h2>
                <p className="section__lead">
                  Escolha um bioma para ver o cenário em camadas, conversar com quem mora nele
                  e espiar os produtos reais que aparecem no balcão daquele canto. O relógio do
                  mundo no topo comanda o céu de todos eles.
                </p>
              </div>
            </div>
            <BiomeExplorer products={products} />
          </div>
        </section>
      )}

      {hasProducts && relics.length >= 2 && (
        <section className="section section--deep home-relics" aria-labelledby="relicas-title">
          <div className="container">
            <div className="section__head">
              <div className="section__intro">
                <p className="eyebrow eyebrow--gold">Curadoria do balcão</p>
                <h2 id="relicas-title">Relíquias do balcão</h2>
                <p className="section__lead">
                  Os itens de maior preço entre os produtos ativos. Uma seleção pelo valor
                  anunciado — sem raridade, sorteio ou desconto inventado.
                </p>
              </div>
              <div className="band-legend" role="group" aria-label="Legenda de faixas visuais por preço">
                <span className="band-legend__label">Faixa visual:</span>
                <span className="band-legend__item band--copper">Cobre</span>
                <span className="band-legend__item band--silver">Prata</span>
                <span className="band-legend__item band--gold">Ouro</span>
              </div>
            </div>

            <div className="relic-layout">
              <RelicFeature product={relics[0]!} />
              <div className="relic-list">
                {relics.slice(1).map((product) => (
                  <ProductCard key={product.id} product={product} className="item-slot--wide" />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {hasProducts && newest.length > 0 && (
        <section className="section home-recent" aria-labelledby="recentes-title">
          <div className="container">
            <div className="section__head">
              <div className="section__intro">
                <p className="eyebrow">Entradas no balcão</p>
                <h2 id="recentes-title">Chegadas recentes</h2>
                <p className="section__lead">
                  Itens que entraram no catálogo depois dos primeiros slots, ordenados pela data
                  de cadastro registrada na API.
                </p>
              </div>
            </div>

            <div className="panel panel--parchment recent-board">
              <ul className="recent-list">
                {newest.map((product) => {
                  const band = getPriceBand(product.price);
                  return (
                    <li key={product.id} className={`recent-row band--${band.key}`}>
                      <Link to={`/produto/${product.id}`} className="recent-row__link">
                        <span className="recent-row__thumb">
                          <ProductArt product={product} />
                        </span>
                        <span className="recent-row__main">
                          <span className="recent-row__name">{product.name}</span>
                          <span className="recent-row__meta">
                            <span className="recent-row__band-dot" aria-hidden="true" />
                            Faixa {band.label} · Chegou em {formatDate(product.created_at)}
                          </span>
                        </span>
                        <span className="coin-price recent-row__price">
                          <Icon name="coin" size={16} className="coin-price__icon" />
                          <span className="coin-price__value">{formatBRL(product.price)}</span>
                        </span>
                        <span className="recent-row__arrow" aria-hidden="true">
                          <Icon name="chevronRight" size={18} />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>
      )}

      <section className="section home-vault" aria-labelledby="vault-title">
        <div className="container">
          <div className="section__head">
            <div className="section__intro">
              <p className="eyebrow">Inventário de referência</p>
              <h2 id="vault-title">O baú de relíquias</h2>
              <p className="section__lead">
                Um baú decorativo para matar a saudade de itens clássicos do mundo de Terraria.
                Abra, passe o mouse ou foque um slot para examinar cada relíquia — e lembre-se:
                nada aqui está à venda.
              </p>
            </div>
          </div>
          <ReferenceInventory />
        </div>
      </section>

      <section className="section section--soil home-how" id="como-funciona" aria-labelledby="como-title">
        <div className="container">
          <div className="section__head">
            <div className="section__intro">
              <p className="eyebrow">Sinais na trilha</p>
              <h2 id="como-title">Como funciona a compra</h2>
              <p className="section__lead">
                Sem cadastro complicado e sem carrinho no servidor: o saco fica no seu navegador
                e o pedido nasce quando você confirma.
              </p>
            </div>
          </div>

          <ol className="trail-steps">
            {STEPS.map((step, index) => (
              <li key={step.title} className="trail-step">
                <div className="trail-step__marker">
                  <span className="trail-step__number">{index + 1}</span>
                  <span className="trail-step__icon" aria-hidden="true">
                    <Icon name={step.icon} size={22} />
                  </span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>

          <div className="home-how__cta">
            <div>
              <p className="home-how__cta-title">A mochila está pronta?</p>
              <p className="home-how__cta-text">
                O mercador espera com o inventário aberto. Escolha com calma e volte quando
                quiser.
              </p>
            </div>
            <Link to="/catalogo" className="btn btn--gold">
              Ver catálogo
              <Icon name="arrowRight" size={16} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
