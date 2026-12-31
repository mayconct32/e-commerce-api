import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../api/errors';
import {
  deactivateProduct,
  getProductById,
  listProducts,
  updateProduct,
} from '../../api/products';
import type { Product } from '../../api/types';
import { AdminNav } from '../../components/admin/AdminNav';
import { ProductForm } from '../../components/admin/ProductForm';
import { ProductArt } from '../../components/art/ProductArt';
import { Icon } from '../../components/ui/Icon';
import { PageMascot } from '../../components/world/PageMascot';
import { LoadingBlock, PixelLoader } from '../../components/ui/PixelLoader';
import { useToast } from '../../context/ToastContext';
import { useConfirmDialog } from '../../hooks/useConfirmDialog';
import { usePageTitle } from '../../hooks/usePageTitle';
import { getErrorMessage } from '../../utils/errors';
import { formatBRL, pluralize } from '../../utils/format';
import '../../styles/admin.css';

const PAGE_SIZE = 20;

interface ProductsState {
  attempt: number;
  status: 'loading' | 'ready' | 'error';
  products: Product[];
  total: number;
  nextSkip: number;
  error: string | null;
}

function mergeProduct(products: Product[], product: Product): Product[] {
  const exists = products.some((item) => item.id === product.id);
  const next = exists
    ? products.map((item) => (item.id === product.id ? product : item))
    : [...products, product];
  return next.sort((a, b) => a.id - b.id);
}

function parseProductCode(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export default function AdminProductsPage() {
  usePageTitle('Admin · Produtos');
  const { pushToast } = useToast();

  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ProductsState>({
    attempt: 0,
    status: 'loading',
    products: [],
    total: 0,
    nextSkip: 0,
    error: null,
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  const [editing, setEditing] = useState<Product | null>(null);
  const [pendingDeactivateId, setPendingDeactivateId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [inactiveNotice, setInactiveNotice] = useState<Product | null>(null);

  const [lookupCode, setLookupCode] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);

  const {
    dialogRef: confirmDialogRef,
    cancelRef: confirmCancelRef,
    handleKeyDown: handleConfirmKeyDown,
  } = useConfirmDialog(
    pendingDeactivateId !== null ? String(pendingDeactivateId) : null,
    () => setPendingDeactivateId(null),
    pendingDeactivateId !== null ? `admin-deactivate-btn-${pendingDeactivateId}` : '',
    'admin-products-title',
  );

  useEffect(() => {
    let active = true;
    listProducts({ skip: 0, limit: PAGE_SIZE, fresh: attempt > 0 })
      .then((result) => {
        if (!active) return;
        setState({
          attempt,
          status: 'ready',
          products: result.items,
          total: result.total,
          nextSkip: result.items.length,
          error: null,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState({
          attempt,
          status: 'error',
          products: [],
          total: 0,
          nextSkip: 0,
          error: getErrorMessage(error, 'Não foi possível carregar os produtos agora.'),
        });
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const current: ProductsState =
    state.attempt === attempt
      ? state
      : {
          attempt,
          status: 'loading',
          products: [],
          total: 0,
          nextSkip: 0,
          error: null,
        };

  const hasMore = current.status === 'ready' && current.nextSkip < current.total;

  function updateReady(updater: (previous: ProductsState) => ProductsState) {
    setState((previous) =>
      previous.attempt === attempt && previous.status === 'ready' ? updater(previous) : previous,
    );
  }

  function handleRefresh() {
    if (current.status === 'loading' || loadingMore) return;
    setEditing(null);
    setPendingDeactivateId(null);
    setActionError(null);
    setLookupError(null);
    setLoadMoreError(null);
    setAttempt((value) => value + 1);
  }

  async function handleLoadMore() {
    if (loadingMore || current.status !== 'ready' || !hasMore) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const skip = current.nextSkip;
      const result = await listProducts({ skip, limit: PAGE_SIZE });
      updateReady((previous) => {
        let products = previous.products;
        for (const item of result.items) {
          products = mergeProduct(products, item);
        }
        const nextSkip =
          result.items.length === 0 ? result.total : previous.nextSkip + result.items.length;
        return {
          ...previous,
          products,
          total: result.total,
          nextSkip,
        };
      });
    } catch (error) {
      setLoadMoreError(
        getErrorMessage(error, 'Não foi possível carregar mais produtos agora.'),
      );
    } finally {
      setLoadingMore(false);
    }
  }

  function handleSaved(product: Product, mode: 'created' | 'updated') {
    const original = editing;
    setEditing(null);
    setActionError(null);
    setPendingDeactivateId(null);

    updateReady((previous) => {
      let products = previous.products;
      let total = previous.total;
      let nextSkip = previous.nextSkip;

      if (mode === 'created') {
        if (product.is_active) {
          products = mergeProduct(products, product);
          total += 1;
        }
      } else if (original) {
        const listedBefore = previous.products.some((item) => item.id === product.id);
        if (product.is_active) {
          if (original.is_active) {
            if (listedBefore) products = mergeProduct(products, product);
          } else {
            if (!listedBefore) {
              products = mergeProduct(products, product);
              total += 1;
            } else {
              products = mergeProduct(products, product);
            }
          }
        } else {
          if (listedBefore) {
            products = previous.products.filter((item) => item.id !== product.id);
            nextSkip = Math.max(0, nextSkip - 1);
          }
          if (original.is_active) total = Math.max(0, total - 1);
        }
      }

      return { ...previous, products, total, nextSkip };
    });

    if (mode === 'created') {
      pushToast(`Produto #${product.id} cadastrado.`, { tone: 'success' });
    } else if (product.is_active) {
      setInactiveNotice((notice) => (notice?.id === product.id ? null : notice));
      pushToast(`Produto #${product.id} atualizado.`, { tone: 'success' });
    } else {
      setInactiveNotice(product);
      pushToast(`Produto #${product.id} está inativo e saiu do catálogo ativo.`, {
        tone: 'info',
      });
    }
  }

  async function handleDeactivate(product: Product) {
    if (busyId !== null) return;
    setBusyId(product.id);
    setActionError(null);
    try {
      const updated = await deactivateProduct(product.id);
      updateReady((previous) => {
        const listed = previous.products.some((item) => item.id === product.id);
        return {
          ...previous,
          products: previous.products.filter((item) => item.id !== product.id),
          total: Math.max(0, previous.total - 1),
          nextSkip: listed ? Math.max(0, previous.nextSkip - 1) : previous.nextSkip,
        };
      });
      setPendingDeactivateId(null);
      setEditing((currentEditing) =>
        currentEditing?.id === product.id ? null : currentEditing,
      );
      setInactiveNotice(updated);
      pushToast(`Produto #${product.id} desativado.`, { tone: 'info' });
    } catch (error) {
      setActionError(getErrorMessage(error, 'Não foi possível desativar o produto agora.'));
      setPendingDeactivateId(null);
    } finally {
      setBusyId(null);
    }
  }

  async function handleReactivate(product: Product) {
    if (busyId !== null) return;
    setBusyId(product.id);
    setActionError(null);
    try {
      const updated = await updateProduct(product.id, { is_active: true });
      updateReady((previous) => {
        const alreadyListed = previous.products.some((item) => item.id === product.id);
        return {
          ...previous,
          products: mergeProduct(previous.products, updated),
          total: alreadyListed ? previous.total : previous.total + 1,
        };
      });
      setInactiveNotice((notice) => (notice?.id === product.id ? null : notice));
      pushToast(`Produto #${product.id} reativado no catálogo.`, { tone: 'success' });
    } catch (error) {
      setActionError(getErrorMessage(error, 'Não foi possível reativar o produto agora.'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lookupBusy) return;
    const productId = parseProductCode(lookupCode);
    if (productId === null) {
      setLookupError('Informe um código de produto válido (número inteiro maior que zero).');
      return;
    }
    setLookupBusy(true);
    setLookupError(null);
    setActionError(null);
    try {
      const product = await getProductById(productId, { fresh: true });
      setEditing(product);
      setPendingDeactivateId(null);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        setLookupError(`Nenhum produto encontrado com o código #${productId}.`);
      } else {
        setLookupError(
          getErrorMessage(error, 'Não foi possível consultar o produto pelo código agora.'),
        );
      }
    } finally {
      setLookupBusy(false);
    }
  }

  function handleEdit(product: Product) {
    setEditing(product);
    setPendingDeactivateId(null);
    setActionError(null);
    setInactiveNotice(null);
  }

  return (
    <div className="page-shell admin-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Navegação estrutural">
          <Link to="/">Início</Link>
          <span aria-hidden="true">›</span>
          <Link to="/conta">Minha conta</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Administração · Produtos</span>
        </nav>

        <header className="page-title-block page-title-block--mascot">
          <div className="page-title-block__text">
            <p className="eyebrow">Sala restrita do mercador</p>
            <h1>Administração de produtos</h1>
            <p>
              Cadastre novos itens, atualize nome, descrição ou preço e desative produtos que
              não devem mais aparecer no catálogo. A API não possui imagens, estoque nem
              categorias.
            </p>
          </div>
          <PageMascot npc="goblinTinkerer" />
        </header>

        <AdminNav />

        <div className="admin-info" role="note">
          <Icon name="info" size={16} />
          <span>
            A listagem pública/admin da API mostra apenas produtos ativos. Produtos desativados
            saem da lista e podem ser consultados pelo código para edição ou reativação. Cada
            rota aceita até 6 requisições por minuto; se aparecer um aviso de limite (429),
            aguarde antes de repetir a ação.
          </span>
        </div>

        <div className="admin-layout">
          <section
            className="panel admin-list-panel"
            aria-labelledby="admin-products-title"
            aria-busy={current.status === 'loading'}
          >
            <div className="admin-panel__head">
              <div>
                <h2 id="admin-products-title" tabIndex={-1}>
                  Produtos ativos
                </h2>
                <p className="admin-panel__sub">
                  {current.status === 'ready'
                    ? `${current.total} ${pluralize(current.total, 'produto ativo', 'produtos ativos')} no servidor · ${current.products.length} ${pluralize(current.products.length, 'carregado', 'carregados')}`
                    : 'Catálogo administrativo'}
                </p>
              </div>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={handleRefresh}
                disabled={current.status === 'loading' || loadingMore}
              >
                <Icon name="clock" size={16} />
                Atualizar lista
              </button>
            </div>

            <form className="admin-lookup" onSubmit={handleLookup} noValidate>
              <label htmlFor="admin-product-lookup" className="field__label">
                Consultar produto por código
              </label>
              <div className="admin-lookup__row">
                <input
                  id="admin-product-lookup"
                  className="input"
                  type="text"
                  inputMode="numeric"
                  value={lookupCode}
                  onChange={(event) => {
                    setLookupCode(event.target.value);
                    if (lookupError) setLookupError(null);
                  }}
                  placeholder="Ex.: 12"
                  aria-invalid={lookupError ? 'true' : undefined}
                  aria-describedby={
                    lookupError ? 'admin-product-lookup-hint admin-product-lookup-error' : 'admin-product-lookup-hint'
                  }
                />
                <button type="submit" className="btn btn--wood btn--sm" disabled={lookupBusy}>
                  {lookupBusy ? (
                    <>
                      <PixelLoader label="Buscando produto" />
                      Buscando…
                    </>
                  ) : (
                    <>
                      <Icon name="search" size={16} />
                      Buscar
                    </>
                  )}
                </button>
              </div>
              <p id="admin-product-lookup-hint" className="field__hint">
                Útil para abrir um produto inativo que não aparece na listagem.
              </p>
              {lookupError && (
                <p id="admin-product-lookup-error" className="field__error" role="alert">
                  <Icon name="alert" size={14} />
                  {lookupError}
                </p>
              )}
            </form>

            {inactiveNotice && (
              <div className="alert alert--info admin-inactive-notice" role="status">
                <span className="alert__icon" aria-hidden="true">
                  <Icon name="info" size={20} />
                </span>
                <div className="alert__body">
                  <span className="alert__title">
                    Produto #{inactiveNotice.id} está inativo
                  </span>
                  Ele não aparece mais na listagem de produtos ativos nem no catálogo público.
                  Você pode reativá-lo agora ou consultá-lo pelo código mais tarde.
                  <div className="admin-inactive-notice__actions">
                    <button
                      type="button"
                      className="btn btn--green btn--sm"
                      onClick={() => void handleReactivate(inactiveNotice)}
                      disabled={busyId !== null}
                    >
                      {busyId === inactiveNotice.id ? (
                        <>
                          <PixelLoader label="Reativando produto" />
                          Reativando…
                        </>
                      ) : (
                        'Reativar agora'
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => setInactiveNotice(null)}
                      disabled={busyId !== null}
                    >
                      Dispensar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {actionError && (
              <div className="alert alert--error" role="alert">
                <span className="alert__icon" aria-hidden="true">
                  <Icon name="alert" size={20} />
                </span>
                <div className="alert__body">{actionError}</div>
              </div>
            )}

            {current.status === 'loading' && (
              <LoadingBlock label="Carregando os produtos do empório…" />
            )}

            {current.status === 'error' && (
              <div className="state-panel admin-inline-state" role="alert">
                <span className="state-panel__art" aria-hidden="true">
                  <Icon name="alert" size={40} />
                </span>
                <h3 className="state-panel__title">Não foi possível abrir os produtos</h3>
                <p className="state-panel__text">{current.error}</p>
                <div className="state-panel__actions">
                  <button type="button" className="btn btn--gold" onClick={handleRefresh}>
                    Tentar novamente
                  </button>
                </div>
              </div>
            )}

            {current.status === 'ready' && current.products.length === 0 && (
              <div className="state-panel admin-inline-state">
                <span className="state-panel__art" aria-hidden="true">
                  <Icon name="package" size={42} />
                </span>
                <h3 className="state-panel__title">Nenhum produto ativo no catálogo</h3>
                <p className="state-panel__text">
                  Use o formulário ao lado para cadastrar o primeiro produto. Produtos
                  cadastrados entram ativos imediatamente.
                </p>
              </div>
            )}

            {current.status === 'ready' && current.products.length > 0 && (
              <>
                <ul className="admin-product-list">
                  {current.products.map((product) => {
                    const confirming = pendingDeactivateId === product.id;
                    const busy = busyId === product.id;
                    return (
                      <li key={product.id} className="admin-product-card">
                        <div className="admin-product-card__art" aria-hidden="true">
                          <ProductArt product={product} />
                        </div>
                        <div className="admin-product-card__main">
                          <div className="admin-product-card__title-row">
                            <h3>{product.name}</h3>
                            <span
                              className={`badge ${product.is_active ? 'badge--active' : 'badge--inactive'}`}
                            >
                              {product.is_active ? 'Ativo' : 'Inativo'}
                            </span>
                          </div>
                          <p className="admin-product-card__meta">
                            Código #{product.id} ·{' '}
                            <span className="admin-product-card__price">
                              {formatBRL(product.price)}
                            </span>
                          </p>
                          {product.description ? (
                            <p className="admin-product-card__desc">{product.description}</p>
                          ) : (
                            <p className="admin-product-card__desc admin-product-card__desc--empty">
                              Sem descrição cadastrada.
                            </p>
                          )}

                          {confirming && (
                            <div
                              id={`admin-deactivate-confirm-${product.id}`}
                              ref={confirmDialogRef}
                              className="admin-confirm"
                              role="alertdialog"
                              aria-labelledby={`admin-deactivate-title-${product.id}`}
                              aria-describedby={`admin-deactivate-desc-${product.id}`}
                              onKeyDown={handleConfirmKeyDown}
                            >
                              <p
                                id={`admin-deactivate-title-${product.id}`}
                                className="admin-confirm__title"
                              >
                                Desativar “{product.name}”?
                              </p>
                              <p
                                id={`admin-deactivate-desc-${product.id}`}
                                className="admin-confirm__text"
                              >
                                O produto deixa de aparecer no catálogo e não pode ser comprado.
                                O histórico de pedidos é preservado e a reativação pode ser feita
                                depois pelo código #{product.id}.
                              </p>
                              <div className="admin-confirm__actions">
                                <button
                                  type="button"
                                  className="btn btn--danger btn--sm"
                                  onClick={() => void handleDeactivate(product)}
                                  disabled={busy}
                                >
                                  {busy ? (
                                    <>
                                      <PixelLoader label="Desativando produto" />
                                      Desativando…
                                    </>
                                  ) : (
                                    'Sim, desativar'
                                  )}
                                </button>
                                <button
                                  type="button"
                                  ref={confirmCancelRef}
                                  className="btn btn--ghost btn--sm"
                                  onClick={() => setPendingDeactivateId(null)}
                                  disabled={busy}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="admin-product-card__actions">
                          <button
                            type="button"
                            className="btn btn--wood btn--sm"
                            onClick={() => handleEdit(product)}
                            disabled={busy}
                          >
                            <Icon name="edit" size={15} />
                            Editar
                          </button>
                          <button
                            type="button"
                            id={`admin-deactivate-btn-${product.id}`}
                            className="btn btn--ghost btn--sm admin-btn-danger"
                            onClick={() =>
                              setPendingDeactivateId(confirming ? null : product.id)
                            }
                            disabled={busy}
                            aria-expanded={confirming}
                            aria-controls={`admin-deactivate-confirm-${product.id}`}
                          >
                            <Icon name="trash" size={15} />
                            Desativar
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {loadMoreError && (
                  <div className="alert alert--error admin-load-more" role="alert">
                    <span className="alert__icon" aria-hidden="true">
                      <Icon name="alert" size={20} />
                    </span>
                    <div className="alert__body">{loadMoreError}</div>
                  </div>
                )}

                {hasMore && (
                  <div className="admin-load-more">
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => void handleLoadMore()}
                      disabled={loadingMore}
                    >
                      {loadingMore ? (
                        <>
                          <PixelLoader label="Carregando mais produtos" />
                          Carregando mais produtos…
                        </>
                      ) : (
                        `Carregar mais produtos (${current.products.length} de ${current.total})`
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          <ProductForm
            key={editing ? `edit-${editing.id}-${editing.is_active ? 'on' : 'off'}` : 'create'}
            editing={editing}
            onSaved={handleSaved}
            onCancelEdit={() => setEditing(null)}
          />
        </div>
      </div>
    </div>
  );
}
