import { useCallback, useDeferredValue, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { LoadingBlock, PixelLoader } from '../components/ui/PixelLoader';
import { PageMascot } from '../components/world/PageMascot';
import { ProductCard, ProductCardSkeleton } from '../components/product/ProductCard';
import { useActiveCatalog } from '../hooks/useActiveCatalog';
import { usePageTitle } from '../hooks/usePageTitle';
import { useQuickAdd } from '../hooks/useQuickAdd';
import {
  CATALOG_SORT_OPTIONS,
  parseCatalogSort,
  sortProducts,
  type CatalogSort,
} from '../utils/catalogSort';
import { pluralize } from '../utils/format';
import { matchesQuery } from '../utils/search';
import {
  matchesCatalogFilters,
  parsePriceBandFilter,
  parseRarityFilter,
  PRICE_BAND_FILTERS,
  RARITY_FILTERS,
} from '../utils/catalogFilters';
import '../styles/catalog.css';

type CatalogParamKey = 'q' | 'ordem' | 'faixa' | 'raridade';

export default function CatalogPage() {
  const quickAdd = useQuickAdd();
  usePageTitle(
    'Catálogo',
    'Itens do baú do Mercador: busque por nome, filtre por preço ou raridade e monte seu saco.',
  );
  const { status, catalog, error, loadingMore, reload, loadMore } = useActiveCatalog();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const query = searchParams.get('q') ?? '';
  const deferredQuery = useDeferredValue(query);
  const sort = parseCatalogSort(searchParams.get('ordem'));
  const bandFilter = parsePriceBandFilter(searchParams.get('faixa'));
  const rarityFilter = parseRarityFilter(searchParams.get('raridade'));

  const updateParam = useCallback(
    (key: CatalogParamKey, value: string) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (value === '' || (key === 'ordem' && value === 'padrao')) {
            next.delete(key);
          } else {
            next.set(key, value);
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const results = useMemo(() => {
    if (status !== 'ready' || !catalog) return [];
    const list = catalog.items;
    const term = deferredQuery.trim();
    const filtered = list.filter((product) => {
      if (bandFilter && !matchesCatalogFilters(product, bandFilter, null)) return false;
      if (rarityFilter && !matchesCatalogFilters(product, null, rarityFilter)) return false;
      if (term && !matchesQuery(`${product.name} ${product.description ?? ''}`, term)) {
        return false;
      }
      return true;
    });
    return sortProducts(filtered, sort);
  }, [bandFilter, catalog, deferredQuery, rarityFilter, sort, status]);

  const isFiltering =
    query.trim().length > 0 || bandFilter !== null || rarityFilter !== null;
  const hasMore = Boolean(
    status === 'ready' &&
      catalog &&
      !catalog.complete &&
      catalog.items.length < catalog.total,
  );
  const remaining = catalog ? Math.max(catalog.total - catalog.items.length, 0) : 0;

  let countLabel = 'Carregando catálogo…';
  if (status === 'error') {
    countLabel = 'Catálogo indisponível';
  } else if (status === 'ready' && catalog) {
    if (!isFiltering) {
      countLabel = catalog.complete
        ? `${catalog.total} ${pluralize(catalog.total, 'item ativo', 'itens ativos')} no catálogo`
        : `${catalog.items.length} de ${catalog.total} itens ativos carregados`;
    } else {
      const totalSuffix = catalog.complete ? '' : ` · ${catalog.total} no total`;
      countLabel = `${results.length} ${pluralize(results.length, 'item encontrado', 'itens encontrados')} entre ${catalog.items.length} ${pluralize(catalog.items.length, 'item carregado', 'itens carregados')}${totalSuffix}`;
    }
  }

  function clearSearch() {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete('q');
        next.delete('faixa');
        next.delete('raridade');
        return next;
      },
      { replace: true },
    );
    searchInputRef.current?.focus();
  }

  return (
    <div className="page-shell catalog-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Navegação estrutural">
          <Link to="/">Início</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Catálogo</span>
        </nav>

        <header className="page-title-block page-title-block--mascot">
          <div className="page-title-block__text">
            <h1>Catálogo</h1>
            <p>O baú está aberto. Busque pelo nome, filtre por preço ou raridade e escolha o que levar.</p>
          </div>
          <PageMascot npc="merchant" />
        </header>

        <section className="catalog-toolbar panel panel--wood" aria-label="Busca e ordenação do catálogo">
          <div className="catalog-toolbar__row">
            <div className="field catalog-search">
              <label htmlFor="catalog-search" className="field__label">
                Buscar item
              </label>
              <div className="catalog-search__box">
                <span className="catalog-search__icon" aria-hidden="true">
                  <Icon name="search" size={18} />
                </span>
                <input
                  ref={searchInputRef}
                  id="catalog-search"
                  className="input"
                  type="search"
                  placeholder="Nome ou descrição"
                  value={query}
                  onChange={(event) => updateParam('q', event.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby="catalog-count"
                />
                {query !== '' && (
                  <button
                    type="button"
                    className="catalog-search__clear"
                    aria-label="Limpar busca"
                    onClick={clearSearch}
                  >
                    <Icon name="close" size={16} />
                  </button>
                )}
              </div>
            </div>

            <div className="field catalog-sort">
              <label htmlFor="catalog-sort" className="field__label">
                Ordenar
              </label>
              <select
                id="catalog-sort"
                className="select"
                value={sort}
                onChange={(event) => updateParam('ordem', event.target.value as CatalogSort)}
              >
                {CATALOG_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="catalog-filters">
            <div className="catalog-filter-group" role="group" aria-labelledby="filter-band-label">
              <span id="filter-band-label" className="catalog-filter-group__label">
                Faixa de preço
              </span>
              <div className="catalog-filter-group__chips">
                {PRICE_BAND_FILTERS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className="filter-chip"
                    aria-pressed={bandFilter === option.value}
                    onClick={() =>
                      updateParam('faixa', bandFilter === option.value ? '' : option.value)
                    }
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="catalog-filter-group" role="group" aria-labelledby="filter-rarity-label">
              <span id="filter-rarity-label" className="catalog-filter-group__label">
                Raridade
              </span>
              <div className="catalog-filter-group__chips">
                {RARITY_FILTERS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className="filter-chip"
                    aria-pressed={rarityFilter === option.value}
                    onClick={() =>
                      updateParam('raridade', rarityFilter === option.value ? '' : option.value)
                    }
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="catalog-toolbar__meta">
            <p id="catalog-count" className="catalog-count" role="status" aria-live="polite">
              {countLabel}
            </p>
            {isFiltering && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={clearSearch}>
                Limpar filtros
              </button>
            )}
          </div>
        </section>

        {status === 'loading' && (
          <div className="catalog-results" aria-busy="true">
            <LoadingBlock label="Carregando catálogo…" />
            <div className="product-grid" aria-hidden="true">
              {Array.from({ length: 8 }, (_, index) => (
                <ProductCardSkeleton key={index} />
              ))}
            </div>
          </div>
        )}

        {status === 'error' && (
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
        )}

        {status === 'ready' && catalog && (
          <>
            {catalog.items.length === 0 ? (
              <div className="panel panel--parchment state-panel">
                <span className="state-panel__art" aria-hidden="true">
                  <Icon name="package" size={46} />
                </span>
                <h2 className="state-panel__title">Catálogo vazio</h2>
                <p className="state-panel__text">
                  O baú está vazio por enquanto. Atualize para ver se chegou algo novo.
                </p>
                <div className="state-panel__actions">
                  <button type="button" className="btn btn--wood" onClick={reload}>
                    Atualizar catálogo
                  </button>
                </div>
              </div>
            ) : results.length === 0 ? (
              <div className="panel state-panel">
                <span className="state-panel__art" aria-hidden="true">
                  <Icon name="search" size={44} />
                </span>
                <h2 className="state-panel__title">Nenhum item encontrado</h2>
                <p className="state-panel__text">
                  {query.trim()
                    ? `Nenhum item combina com “${query.trim()}”${bandFilter || rarityFilter ? ' e os filtros selecionados' : ''}.`
                    : 'Nenhum item combina com os filtros selecionados.'}
                </p>
                <div className="state-panel__actions">
                  <button type="button" className="btn btn--gold" onClick={clearSearch}>
                    Limpar filtros
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="sr-only">Itens encontrados</h2>
                <div className="product-grid catalog-grid">
                  {results.map((product) => (
                    <ProductCard key={product.id} product={product} onAdd={quickAdd} />
                  ))}
                </div>
              </>
            )}

            {hasMore && (
              <div className="catalog-more">
                {error && (
                  <div className="alert alert--warn" role="alert">
                    <span className="alert__icon" aria-hidden="true">
                      <Icon name="alert" size={18} />
                    </span>
                    <div className="alert__body">{error}</div>
                  </div>
                )}
                <p className="catalog-more__text">
                  {remaining > 0
                    ? `Ainda há ${remaining} ${pluralize(remaining, 'item ativo', 'itens ativos')} para carregar.`
                    : `Mostrando ${catalog.items.length} de ${catalog.total} itens ativos.`}
                </p>
                <button
                  type="button"
                  className="btn btn--wood"
                  disabled={loadingMore}
                  aria-busy={loadingMore}
                  onClick={() => void loadMore()}
                >
                  {loadingMore ? (
                    <PixelLoader label="Carregando mais itens" />
                  ) : (
                    <Icon name="chevronDown" size={18} />
                  )}
                  Carregar mais itens
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
