import { Link, useParams } from 'react-router-dom';
import type { Order } from '../api/types';
import { ProductArt } from '../components/art/ProductArt';
import { OrderStatusBadges } from '../components/orders/StatusBadges';
import { UpdatedStamp } from '../components/orders/UpdatedStamp';
import { Icon } from '../components/ui/Icon';
import { PageMascot } from '../components/world/PageMascot';
import { LoadingBlock, PixelLoader } from '../components/ui/PixelLoader';
import { useOrder } from '../hooks/useOrder';
import { useOrderProductNames } from '../hooks/useOrderProductNames';
import { usePageTitle } from '../hooks/usePageTitle';
import { useRefreshOnVisible } from '../hooks/useRefreshOnVisible';
import { formatBRL, formatCents, formatDateTime, pluralize, toCents } from '../utils/format';
import {
  isOrderAwaitingPayment,
  isPaymentConfirmed,
  paymentStatusDisplay,
} from '../utils/orderStatus';
import '../styles/orders.css';

function parseOrderId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

interface OrderDetailContentProps {
  order: Order;
  onRefresh: () => void;
  refreshing: boolean;
  updatedAt: number | null;
  refreshError: string | null;
}

function OrderDetailContent({
  order,
  onRefresh,
  refreshing,
  updatedAt,
  refreshError,
}: OrderDetailContentProps) {
  const { names, loading: namesLoading, warning, unresolvedCount } = useOrderProductNames(
    order.items,
  );
  const awaiting = isOrderAwaitingPayment(order);
  const paid = isPaymentConfirmed(order);
  const cancelled = order.status === 'CANCELLED';
  const failed = order.payment_status === 'FAILED';
  const paymentStatus = paymentStatusDisplay(order.payment_status);
  const units = order.items.reduce((total, item) => total + item.quantity, 0);

  return (
    <>
      <header className="page-title-block page-title-block--mascot">
        <div className="page-title-block__text">
          <p className="eyebrow">Recibo do empório</p>
          <h1>Pedido #{order.id}</h1>
          <p>
            Feito em {formatDateTime(order.created_at)}. Confira os itens registrados e o total
            oficial calculado pelo servidor.
          </p>
          <div className="order-detail__badges">
            <OrderStatusBadges order={order} />
          </div>
        </div>
        <PageMascot npc="tavernkeep" />
      </header>

      <div className="order-detail-layout">
        <section
          className="panel order-panel"
          aria-labelledby="order-items-title"
          aria-busy={namesLoading}
        >
          <div className="order-panel__head">
            <div>
              <h2 id="order-items-title">Itens do pedido</h2>
              <p className="order-panel__sub">
                {order.items.length} {pluralize(order.items.length, 'produto', 'produtos')} ·{' '}
                {units} {pluralize(units, 'unidade', 'unidades')}
              </p>
            </div>
            <div className="order-panel__refresh">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={onRefresh}
                disabled={refreshing}
                aria-busy={refreshing}
              >
                <Icon name="clock" size={16} className={refreshing ? 'icon-spin' : undefined} />
                {refreshing ? 'Atualizando…' : 'Atualizar pedido'}
              </button>
              <UpdatedStamp updatedAt={updatedAt} />
            </div>
          </div>

          {refreshError && (
            <div className="alert alert--warn" role="alert">
              <span className="alert__icon" aria-hidden="true">
                <Icon name="alert" size={20} />
              </span>
              <div className="alert__body">
                {refreshError} Os dados exibidos são os últimos carregados.
              </div>
            </div>
          )}

          {namesLoading && (
            <p className="order-names-status" role="status">
              <PixelLoader label="Buscando nomes dos itens" />
              Buscando nomes dos itens no catálogo…
            </p>
          )}

          {warning && (
            <div className="alert alert--warn" role="status">
              <span className="alert__icon" aria-hidden="true">
                <Icon name="alert" size={20} />
              </span>
              <div className="alert__body">{warning}</div>
            </div>
          )}

          {!namesLoading && !warning && unresolvedCount > 0 && (
            <p className="order-names-note">
              <Icon name="info" size={15} />
              <span>
                {unresolvedCount === 1
                  ? 'Um item não teve o nome encontrado no cache local nem nas consultas extras limitadas'
                  : `${unresolvedCount} itens não tiveram o nome encontrado no cache local nem nas consultas extras limitadas`}
                ; {unresolvedCount === 1 ? 'ele segue' : 'eles seguem'} identificado
                {unresolvedCount === 1 ? '' : 's'} pelo código do produto.
              </span>
            </p>
          )}

          <ul className="order-items">
            {order.items.map((item, index) => {
              const name = names[item.product_id] ?? `Item #${item.product_id}`;
              const lineTotalCents = toCents(item.unit_price) * item.quantity;
              return (
                <li key={`${item.product_id}-${index}`} className="order-item">
                  <Link
                    to={`/produto/${item.product_id}`}
                    className="order-item__art"
                    aria-label={`Ver detalhes de ${name}`}
                  >
                    <ProductArt product={{ id: item.product_id, name }} />
                  </Link>
                  <div className="order-item__main">
                    <Link to={`/produto/${item.product_id}`} className="order-item__name">
                      {name}
                    </Link>
                    <p className="order-item__meta">
                      Código #{item.product_id} · {formatBRL(item.unit_price)} por unidade
                    </p>
                    <p className="order-item__qty">
                      Quantidade: <strong>{item.quantity}</strong>
                    </p>
                  </div>
                  <div className="order-item__line">
                    <span className="order-item__line-label">Subtotal registrado</span>
                    <span className="coin-price">
                      <Icon name="coin" size={14} className="coin-price__icon" />
                      <span className="coin-price__value">{formatCents(lineTotalCents)}</span>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="order-panel__note">
            <Icon name="info" size={15} />
            <span>
              Os preços unitários são os registrados no momento do pedido. A API não guarda nome
              nem imagem dos produtos no pedido; esta tela usa o cache do catálogo e, no máximo,
              quatro consultas extras para completar os nomes.
            </span>
          </p>
        </section>

        <aside className="panel order-summary" aria-labelledby="order-summary-title">
          <p className="eyebrow">Fechamento</p>
          <h2 id="order-summary-title">Resumo do pedido</h2>

          {paid ? (
            <div className="alert alert--success" role="status">
              <span className="alert__icon" aria-hidden="true">
                <Icon name="check" size={20} />
              </span>
              <div className="alert__body">
                <span className="alert__title">Pagamento confirmado</span>
                O pagamento deste pedido foi confirmado pelo servidor.
              </div>
            </div>
          ) : cancelled ? (
            <div className="alert alert--error" role="status">
              <span className="alert__icon" aria-hidden="true">
                <Icon name="alert" size={20} />
              </span>
              <div className="alert__body">
                <span className="alert__title">Pedido cancelado</span>
                Este pedido foi cancelado e não aceita mais pagamento.
              </div>
            </div>
          ) : failed ? (
            <div className="alert alert--warn" role="status">
              <span className="alert__icon" aria-hidden="true">
                <Icon name="alert" size={20} />
              </span>
              <div className="alert__body">
                <span className="alert__title">Pagamento não concluído</span>
                O pagamento anterior não foi concluído. Enquanto o pedido estiver pendente, você
                pode gerar um novo link de pagamento.
              </div>
            </div>
          ) : awaiting ? (
            <div className="alert alert--info" role="status">
              <span className="alert__icon" aria-hidden="true">
                <Icon name="clock" size={20} />
              </span>
              <div className="alert__body">
                <span className="alert__title">Aguardando pagamento</span>
                O pedido ainda não está pago. Abra a página de pagamento para gerar o link do
                Stripe e, depois de pagar, verificar manualmente.
              </div>
            </div>
          ) : (
            <div className="alert alert--info" role="status">
              <span className="alert__icon" aria-hidden="true">
                <Icon name="info" size={20} />
              </span>
              <div className="alert__body">
                <span className="alert__title">{paymentStatus.label}</span>
                Use “Atualizar pedido” para consultar novamente o estado no servidor.
              </div>
            </div>
          )}

          <dl className="order-summary__meta">
            <div>
              <dt>Pedido</dt>
              <dd>#{order.id}</dd>
            </div>
            <div>
              <dt>Feito em</dt>
              <dd>{formatDateTime(order.created_at)}</dd>
            </div>
            <div>
              <dt>Produtos diferentes</dt>
              <dd>{order.items.length}</dd>
            </div>
            <div>
              <dt>Unidades</dt>
              <dd>{units}</dd>
            </div>
            <div>
              <dt>Pagamento</dt>
              <dd>{paymentStatus.label}</dd>
            </div>
          </dl>

          <div className="order-summary__total">
            <span className="order-summary__total-label">Total oficial</span>
            <span className="coin-price order-summary__price">
              <Icon name="coin" size={18} className="coin-price__icon" />
              <span className="coin-price__value">{formatBRL(order.total)}</span>
            </span>
          </div>
          <p className="order-summary__note">
            O total oficial foi calculado pelo servidor com os preços do momento do pedido.
          </p>

          <div className="order-summary__actions">
            {awaiting && (
              <Link
                to={`/pedidos/${order.id}/pagamento`}
                className="btn btn--gold btn--lg btn--block"
              >
                {failed ? 'Tentar pagar novamente' : 'Ir para pagamento'}
                <Icon name="arrowRight" size={18} />
              </Link>
            )}
            {(paid || cancelled) && (
              <Link to="/catalogo" className="btn btn--gold btn--block">
                <Icon name="search" size={18} />
                Explorar o catálogo
              </Link>
            )}
            <Link to="/pedidos" className="btn btn--wood btn--block">
              <Icon name="arrowLeft" size={18} />
              Voltar aos pedidos
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}

export default function OrderDetailPage() {
  const { id: rawId } = useParams();
  const orderId = parseOrderId(rawId);
  const { status, order, error, reload, refreshing, updatedAt, refreshError } = useOrder(orderId);

  useRefreshOnVisible(reload, updatedAt, {
    enabled: status === 'ready' && !refreshing,
  });

  usePageTitle(
    order
      ? `Pedido #${order.id}`
      : status === 'not-found'
        ? 'Pedido não encontrado'
        : 'Detalhes do pedido',
  );

  return (
    <div className="page-shell order-detail-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Navegação estrutural">
          <Link to="/">Início</Link>
          <span aria-hidden="true">›</span>
          <Link to="/pedidos">Meus pedidos</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">{order ? `Pedido #${order.id}` : 'Detalhes do pedido'}</span>
        </nav>

        {status === 'loading' && <LoadingBlock label="Carregando os detalhes do pedido…" />}

        {status === 'error' && (
          <section className="panel state-panel" role="alert" aria-labelledby="order-error-title">
            <div className="state-panel__art" aria-hidden="true">
              <Icon name="alert" size={42} />
            </div>
            <h2 id="order-error-title" className="state-panel__title">
              Não foi possível abrir este pedido
            </h2>
            <p className="state-panel__text">{error}</p>
            <div className="state-panel__actions">
              <button type="button" className="btn btn--gold" onClick={reload}>
                Tentar novamente
              </button>
              <Link to="/pedidos" className="btn btn--ghost">
                Voltar aos pedidos
              </Link>
            </div>
          </section>
        )}

        {status === 'not-found' && (
          <section className="panel state-panel" aria-labelledby="order-not-found-title">
            <div className="state-panel__art" aria-hidden="true">
              <Icon name="package" size={44} />
            </div>
            <h2 id="order-not-found-title" className="state-panel__title">
              Pedido não encontrado
            </h2>
            <p className="state-panel__text">
              {orderId === null
                ? 'O código do pedido não é válido. Confira o endereço ou abra seus pedidos.'
                : 'A API não encontrou este pedido na sua conta. Ele pode ter sido removido ou pertencer a outro usuário.'}
            </p>
            <div className="state-panel__actions">
              <Link to="/pedidos" className="btn btn--gold">
                <Icon name="arrowLeft" size={18} />
                Ver meus pedidos
              </Link>
              <Link to="/catalogo" className="btn btn--ghost">
                Explorar o catálogo
              </Link>
            </div>
          </section>
        )}

        {status === 'ready' && order && (
          <OrderDetailContent
            order={order}
            onRefresh={reload}
            refreshing={refreshing}
            updatedAt={updatedAt}
            refreshError={refreshError}
          />
        )}
      </div>
    </div>
  );
}
