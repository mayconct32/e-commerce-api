import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listOrders } from '../api/orders';
import type { Order } from '../api/types';
import { ProductArt } from '../components/art/ProductArt';
import { OrderStatusBadges } from '../components/orders/StatusBadges';
import { UpdatedStamp } from '../components/orders/UpdatedStamp';
import { Icon } from '../components/ui/Icon';
import { PageMascot } from '../components/world/PageMascot';
import { LoadingBlock, PixelLoader } from '../components/ui/PixelLoader';
import { usePageTitle } from '../hooks/usePageTitle';
import { useRefreshOnVisible } from '../hooks/useRefreshOnVisible';
import { getErrorMessage } from '../utils/errors';
import { formatBRL, formatDateTime, pluralize } from '../utils/format';
import { cachedProductName } from '../utils/orderItems';
import { isOrderAwaitingPayment } from '../utils/orderStatus';
import '../styles/orders.css';

const ORDERS_PAGE_SIZE = 50;

interface OrdersState {
  attempt: number;
  status: 'loading' | 'ready' | 'error';
  orders: Order[];
  error: string | null;
  hasMore: boolean;
  updatedAt: number | null;
  refreshError: string | null;
}

function OrderCard({ order }: { order: Order }) {
  const payable = isOrderAwaitingPayment(order);
  const units = order.items.reduce((total, item) => total + item.quantity, 0);
  const previewItems = order.items.slice(0, 3);
  const remaining = order.items.length - previewItems.length;

  return (
    <article className={`panel order-card${payable ? ' order-card--payable' : ''}`}>
      <header className="order-card__head">
        <div>
          <h2 className="order-card__title">Pedido #{order.id}</h2>
          <p className="order-card__date">Feito em {formatDateTime(order.created_at)}</p>
        </div>
        <OrderStatusBadges order={order} />
      </header>

      <ul className="order-card__items" aria-label="Itens do pedido">
        {previewItems.map((item, index) => {
          const name = cachedProductName(item.product_id);
          return (
            <li key={`${item.product_id}-${index}`} className="order-card__item">
              <span className="order-card__item-art" aria-hidden="true">
                <ProductArt product={{ id: item.product_id, name: name ?? `Item ${item.product_id}` }} />
              </span>
              <span className="order-card__item-name">
                {name ?? `Item #${item.product_id}`}
              </span>
              <span className="order-card__item-meta">
                {item.quantity} × {formatBRL(item.unit_price)}
              </span>
            </li>
          );
        })}
        {remaining > 0 && (
          <li className="order-card__more">
            … e mais {remaining} {pluralize(remaining, 'item', 'itens')}
          </li>
        )}
      </ul>

      <footer className="order-card__foot">
        <p className="order-card__total">
          <span className="order-card__total-label">
            Total oficial · {units} {pluralize(units, 'unidade', 'unidades')}
          </span>
          <span className="coin-price order-card__price">
            <Icon name="coin" size={16} className="coin-price__icon" />
            <span className="coin-price__value">{formatBRL(order.total)}</span>
          </span>
        </p>
        <div className="order-card__actions">
          {payable && (
            <Link to={`/pedidos/${order.id}/pagamento`} className="btn btn--gold btn--sm">
              Pagar agora
              <Icon name="arrowRight" size={16} />
            </Link>
          )}
          <Link to={`/pedidos/${order.id}`} className="btn btn--wood btn--sm">
            Ver detalhes
          </Link>
        </div>
      </footer>
    </article>
  );
}

export default function OrdersPage() {
  usePageTitle('Meus pedidos');
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<OrdersState>({
    attempt: 0,
    status: 'loading',
    orders: [],
    error: null,
    hasMore: false,
    updatedAt: null,
    refreshError: null,
  });
  const [more, setMore] = useState<{ loading: boolean; error: string | null }>({
    loading: false,
    error: null,
  });

  useEffect(() => {
    let active = true;
    listOrders({ skip: 0, limit: ORDERS_PAGE_SIZE })
      .then((orders) => {
        if (!active) return;
        setState({
          attempt,
          status: 'ready',
          orders,
          error: null,
          hasMore: orders.length === ORDERS_PAGE_SIZE,
          updatedAt: Date.now(),
          refreshError: null,
        });
        setMore({ loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = getErrorMessage(error, 'Não foi possível carregar seus pedidos agora.');
        setState((previous) => {
          if (previous.status === 'ready') {
            return { ...previous, attempt, refreshError: message };
          }
          return {
            attempt,
            status: 'error',
            orders: [],
            error: message,
            hasMore: false,
            updatedAt: null,
            refreshError: null,
          };
        });
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const isCurrent = state.attempt === attempt;
  const refreshing = !isCurrent && state.status === 'ready';
  const current: OrdersState = isCurrent
    ? state
    : refreshing
      ? { ...state, attempt, refreshError: null }
      : {
          attempt,
          status: 'loading',
          orders: [],
          error: null,
          hasMore: false,
          updatedAt: null,
          refreshError: null,
        };

  function handleRefresh() {
    if (refreshing || current.status === 'loading' || more.loading) return;
    setMore({ loading: false, error: null });
    setAttempt((value) => value + 1);
  }

  useRefreshOnVisible(handleRefresh, current.updatedAt, {
    enabled: current.status === 'ready' && !refreshing && !more.loading,
  });

  async function handleLoadMore() {
    if (more.loading || refreshing || current.status !== 'ready') return;
    setMore({ loading: true, error: null });
    try {
      const chunk = await listOrders({ skip: current.orders.length, limit: ORDERS_PAGE_SIZE });
      setState((previous) => {
        if (previous.attempt !== attempt || previous.status !== 'ready') return previous;
        const known = new Set(previous.orders.map((order) => order.id));
        const merged = [
          ...previous.orders,
          ...chunk.filter((order) => !known.has(order.id)),
        ];
        return {
          ...previous,
          orders: merged,
          error: null,
          hasMore: chunk.length === ORDERS_PAGE_SIZE,
        };
      });
      setMore({ loading: false, error: null });
    } catch (error) {
      setMore({
        loading: false,
        error: getErrorMessage(error, 'Não foi possível carregar mais pedidos agora.'),
      });
    }
  }

  return (
    <div className="page-shell orders-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Navegação estrutural">
          <Link to="/">Início</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Meus pedidos</span>
        </nav>

        <header className="page-title-block page-title-block--mascot">
          <div className="page-title-block__text">
            <h1>Meus pedidos</h1>
            <p>O pagamento não é consultado automaticamente. Use “Atualizar pedidos”.</p>
          </div>
          <PageMascot npc="tavernkeep" />
        </header>

        {current.status === 'loading' && (
          <div aria-busy="true">
            <LoadingBlock label="Carregando seus pedidos…" />
            <div className="orders-skeleton" aria-hidden="true">
              {[0, 1].map((key) => (
                <div key={key} className="panel order-card order-card--skeleton">
                  <div className="skeleton skeleton-line skeleton-line--short" />
                  <div className="skeleton skeleton-line" />
                  <div className="skeleton skeleton-line skeleton-line--medium" />
                </div>
              ))}
            </div>
          </div>
        )}

        {current.status === 'error' && (
          <section className="panel state-panel" role="alert" aria-labelledby="orders-error-title">
            <div className="state-panel__art" aria-hidden="true">
              <Icon name="alert" size={42} />
            </div>
            <h2 id="orders-error-title" className="state-panel__title">
              Não foi possível abrir seus pedidos
            </h2>
            <p className="state-panel__text">{current.error}</p>
            <div className="state-panel__actions">
              <button type="button" className="btn btn--gold" onClick={handleRefresh}>
                Tentar novamente
              </button>
              <Link to="/catalogo" className="btn btn--ghost">
                Voltar ao catálogo
              </Link>
            </div>
          </section>
        )}

        {current.status === 'ready' && current.orders.length === 0 && (
          <section className="panel state-panel" aria-labelledby="orders-empty-title">
            <div className="state-panel__art" aria-hidden="true">
              <Icon name="package" size={44} />
            </div>
            <h2 id="orders-empty-title" className="state-panel__title">
              Nenhum pedido ainda
            </h2>
            <p className="state-panel__text">
              Quando você confirmar os itens do saco, o pedido aparece aqui.
            </p>
            <div className="state-panel__actions">
              <Link to="/catalogo" className="btn btn--gold">
                <Icon name="search" size={18} />
                Conhecer o catálogo
              </Link>
              <Link to="/carrinho" className="btn btn--ghost">
                <Icon name="cart" size={18} />
                Abrir o saco
              </Link>
            </div>
          </section>
        )}

        {current.status === 'ready' && current.orders.length > 0 && (
          <>
            <div className="orders-bar">
              <div className="orders-bar__info">
                <p>
                  {current.orders.length}{' '}
                  {pluralize(current.orders.length, 'pedido listado', 'pedidos listados')}. O
                  pagamento pode levar alguns instantes para aparecer após a verificação.
                </p>
                <UpdatedStamp updatedAt={current.updatedAt} />
              </div>
              <button
                type="button"
                className="btn btn--wood btn--sm"
                onClick={handleRefresh}
                disabled={more.loading || refreshing}
                aria-busy={refreshing}
              >
                <Icon name="clock" size={16} className={refreshing ? 'icon-spin' : undefined} />
                {refreshing ? 'Atualizando…' : 'Atualizar pedidos'}
              </button>
            </div>

            {current.refreshError && (
              <div className="alert alert--warn orders-refresh-error" role="alert">
                <span className="alert__icon" aria-hidden="true">
                  <Icon name="alert" size={20} />
                </span>
                <div className="alert__body">
                  {current.refreshError} Os pedidos abaixo são os últimos carregados.
                </div>
              </div>
            )}

            <div className="orders-list">
              {current.orders.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>

            <p className="orders-cache-note">
              <Icon name="info" size={15} />
              <span>
                Nomes dos itens vêm do cache local do catálogo; códigos aparecem quando o nome
                não está disponível.
              </span>
            </p>

            {current.hasMore && (
              <div className="orders-more">
                {more.error && (
                  <div className="alert alert--error" role="alert">
                    <span className="alert__icon" aria-hidden="true">
                      <Icon name="alert" size={20} />
                    </span>
                    <div className="alert__body">{more.error}</div>
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => void handleLoadMore()}
                  disabled={more.loading}
                  aria-busy={more.loading}
                >
                  {more.loading && <PixelLoader label="Carregando mais pedidos" />}
                  Carregar mais pedidos
                </button>
              </div>
            )}

            {!current.hasMore && more.error && (
              <div className="alert alert--error orders-more" role="alert">
                <span className="alert__icon" aria-hidden="true">
                  <Icon name="alert" size={20} />
                </span>
                <div className="alert__body">{more.error}</div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
