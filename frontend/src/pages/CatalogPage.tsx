import { useCallback, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../components/ui/Icon';
import { PixelLoader } from '../components/ui/PixelLoader';
import { ProductCard, ProductCardSkeleton } from '../components/product/ProductCard';
import { useActiveCatalog } from '../hooks/useActiveCatalog';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  CATALOG_SORT_OPTIONS,
  parseCatalogSort,
  sortProducts,
  type CatalogSort,
} from '../utils/catalogSort';
import { pluralize } from '../utils/format';
import { matchesQuery } from '../utils/search';

type CatalogParamKey = 'q' | 'ordem';

export default function CatalogPage() {
  usePageTitle('Catálogo');
  const { status, catalog, error, loadingMore, reload, loadMore } = useActiveCatalog();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const query = searchParams.get('q') ?? '';
  const sort = parseCatalogSort(searchParams.get('ordem'));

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
    const filtered = query.trim()
      ? list.filter((product) =>
          matchesQuery(`${product.name} ${product.description ?? ''}`, query),
        )
      : list;
    return sortProducts(filtered, sort);
  }, [catalog, query, sort, status]);

  const isFiltering = query.trim().length > 0;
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
    updateParam('q', '');
    searchInputRef.current?.focus();
  }

  return (
    <div className="page-shell catalog-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Trilha de navegação">
          <Link to="/">Início</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Catálogo</span>
        </nav>

        <header className="page-title-block">
          <p className="eyebrow">Inventário aberto</p>
          <h1>Catálogo do empório</h1>
          <p>
            Itens ativos cadastrados no servidor, com preço em reais. A API não oferece
            categorias, busca nem ordenação; use a busca e a ordenação locais para explorar os
            itens já carregados.
          </p>
        </header>

        <section className="catalog-toolbar panel panel--wood" aria-label="Busca e ordenação do catálogo">
          <div className="catalog-toolbar__row">
            <div className="field catalog-search">
              <label htmlFor="catalog-search" className="field__label">
                Buscar no balcão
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
                  placeholder="Nome ou descrição do item"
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
                Ordenar por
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

          <div className="catalog-toolbar__meta">
            <p id="catalog-count" className="catalog-count" role="status" aria-live="polite">
              {countLabel}
            </p>
            <p className="catalog-toolbar__hint">
              <Icon name="info" size={14} />
              Busca e ordenação são locais: o servidor recebe apenas a listagem simples de
              produtos ativos.
            </p>
          </div>
        </section>

        <div className="catalog-legend" aria-label="Faixas visuais de preço">
          <span className="catalog-legend__label">
            Faixas visuais por preço (não indicam raridade):
          </span>
          <span className="band-legend__item band--copper">Cobre · até R$ 100</span>
          <span className="band-legend__item band--silver">
            Prata · acima de R$ 100 até R$ 1.000
          </span>
          <span className="band-legend__item band--gold">Ouro · acima de R$ 1.000</span>
        </div>

        {status === 'loading' && (
          <div className="catalog-results" aria-busy="true">
            <div className="loading-block">
              <PixelLoader label="Carregando catálogo…" />
              <p>O mercador está conferindo as prateleiras…</p>
            </div>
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
            <p className="state-panel__title">Não foi possível abrir o catálogo</p>
            <p className="state-panel__text">
              {error ?? 'O servidor não respondeu como esperado. Tente novamente.'}
            </p>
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
                <h2 className="state-panel__title">O balcão está vazio</h2>
                <p className="state-panel__text">
                  Ainda não há produtos ativos cadastrados. Atualize o catálogo em instantes
                  para ver se o mercador já arrumou as prateleiras.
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
                <h2 className="state-panel__title">Nenhum item combina com a busca</h2>
                <p className="state-panel__text">
                  Não encontramos itens para “{query.trim()}” entre os {catalog.items.length}{' '}
                  {pluralize(catalog.items.length, 'item já carregado', 'itens já carregados')}
                  {catalog.complete
                    ? '. Tente outro nome ou descrição.'
                    : ` de ${catalog.total} no total. Você pode carregar mais itens do servidor e tentar de novo.`}
                </p>
                <div className="state-panel__actions">
                  <button type="button" className="btn btn--gold" onClick={clearSearch}>
                    Limpar busca
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="sr-only">Itens encontrados</h2>
                <div className="product-grid catalog-grid">
                  {results.map((product) => (
                    <ProductCard key={product.id} product={product} />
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
                    ? `Ainda há ${remaining} ${pluralize(remaining, 'item ativo', 'itens ativos')} no servidor além dos ${catalog.items.length} já carregados. A API aceita até 6 requisições por minuto por rota, então os próximos itens são buscados em lotes.`
                    : `Mostrando ${catalog.items.length} de ${catalog.total} itens ativos.`}
                </p>
                <button
                  type="button"
                  className="btn btn--wood"
                  disabled={loadingMore}
                  onClick={() => void loadMore()}
                >
                  {loadingMore ? (
                    <>
                      <PixelLoader label="Carregando mais itens" />
                      Carregando mais itens…
                    </>
                  ) : (
                    <>
                      <Icon name="chevronDown" size={18} />
                      Carregar mais itens
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
