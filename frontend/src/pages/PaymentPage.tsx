import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError } from '../api/errors';
import { createPaymentLink, verifyPayment } from '../api/payments';
import type { Order, OrderItem, PaymentLink, PaymentVerification } from '../api/types';
import { ProductArt } from '../components/art/ProductArt';
import { OrderStatusBadges } from '../components/orders/StatusBadges';
import { UpdatedStamp } from '../components/orders/UpdatedStamp';
import { Icon } from '../components/ui/Icon';
import { PageMascot } from '../components/world/PageMascot';
import { LoadingBlock, PixelLoader } from '../components/ui/PixelLoader';
import { useToast } from '../context/ToastContext';
import { useOrder } from '../hooks/useOrder';
import { useOrderProductNames } from '../hooks/useOrderProductNames';
import { usePageTitle } from '../hooks/usePageTitle';
import { useRefreshOnVisible } from '../hooks/useRefreshOnVisible';
import { getErrorMessage } from '../utils/errors';
import { formatBRL, formatCents, formatDateTime, toCents } from '../utils/format';
import {
  isOrderAwaitingPayment,
  isPaymentConfirmed,
  orderStatusDisplay,
  paymentStatusDisplay,
} from '../utils/orderStatus';
import {
  clearStoredPaymentSession,
  getStoredPaymentSession,
  paymentLinkMatchesOrder,
  savePaymentSession,
  storedSessionMatchesOrder,
  updateStoredPaymentVerification,
  type StoredPaymentSession,
} from '../utils/paymentSession';
import '../styles/orders.css';
import '../styles/payment.css';

const EMPTY_ORDER_ITEMS: OrderItem[] = [];

function saveValidatedLink(link: PaymentLink, order: Order): StoredPaymentSession {
  if (!paymentLinkMatchesOrder(link, order)) {
    throw new ApiError(
      0,
      'O link de pagamento devolvido não corresponde a este pedido. Recarregue a página e tente novamente.',
    );
  }
  return savePaymentSession(link);
}

interface PaymentFailure {
  message: string;
  statusCode: number | null;
  rawMessage: string | null;
}

type LinkState = { status: 'loading' } | { status: 'ready' } | ({ status: 'error' } & PaymentFailure);

function parsePaymentOrderId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function describePaymentFailure(error: unknown, fallback: string): PaymentFailure {
  if (error instanceof ApiError) {
    return { message: error.message, statusCode: error.status, rawMessage: error.rawMessage };
  }
  return {
    message: getErrorMessage(error, fallback),
    statusCode: null,
    rawMessage: null,
  };
}

function linkFailureHint(failure: PaymentFailure): string | null {
  if (failure.statusCode === 429) {
    return 'A API aceita 6 requisições por minuto nesta rota. Aguarde antes de tentar de novo.';
  }
  if (failure.rawMessage === 'order is already paid') {
    return 'Atualize o pedido para ver o estado atualizado antes de tentar novamente.';
  }
  if (failure.rawMessage === 'payment is being processed') {
    return 'Aguarde alguns instantes antes de tentar gerar o link novamente.';
  }
  if (failure.statusCode === 502) {
    return 'O Stripe não respondeu ao servidor. Tente novamente em instantes.';
  }
  return null;
}

function verifyFailureHint(failure: PaymentFailure): string | null {
  if (failure.statusCode === 429) {
    return 'O limite é de 6 requisições por minuto nesta rota. Aguarde antes de verificar novamente.';
  }
  if (
    failure.rawMessage === 'payment link expired or cancelled' ||
    failure.rawMessage === 'payment not found'
  ) {
    return 'Gere um novo link de pagamento, conclua o pagamento e verifique de novo.';
  }
  if (failure.rawMessage === 'order is already paid') {
    return 'Atualize o pedido para ver o estado atualizado.';
  }
  if (failure.rawMessage === 'payment not completed') {
    return 'Se você acabou de pagar, aguarde alguns instantes e verifique novamente.';
  }
  if (failure.rawMessage === 'payment is being processed') {
    return 'Aguarde um pouco antes de verificar novamente.';
  }
  if (failure.statusCode === 502) {
    return 'O Stripe não respondeu à verificação. Aguarde e tente novamente.';
  }
  return null;
}

function InvalidPaymentPage() {
  usePageTitle('Pagamento inválido');
  return (
    <div className="page-shell payment-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Navegação estrutural">
          <Link to="/">Início</Link>
          <span aria-hidden="true">›</span>
          <Link to="/pedidos">Meus pedidos</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Pagamento</span>
        </nav>
        <section className="panel state-panel" aria-labelledby="payment-invalid-title">
          <div className="state-panel__art" aria-hidden="true">
            <Icon name="alert" size={44} />
          </div>
          <h1 id="payment-invalid-title" className="state-panel__title">
            Endereço de pagamento inválido
          </h1>
          <p className="state-panel__text">
            O código do pedido no endereço não é válido. Abra o pagamento a partir de um pedido
            da sua conta.
          </p>
          <div className="state-panel__actions">
            <Link to="/pedidos" className="btn btn--gold">
              <Icon name="package" size={18} />
              Ver meus pedidos
            </Link>
            <Link to="/catalogo" className="btn btn--ghost">
              Explorar o catálogo
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function PaymentContent({ orderId }: { orderId: number }) {
  const {
    status: orderStatus,
    order,
    error: orderError,
    reload,
    refreshing,
    updatedAt,
    refreshError,
  } = useOrder(orderId);
  const { pushToast } = useToast();

  const [session, setSession] = useState<StoredPaymentSession | null>(() =>
    getStoredPaymentSession(orderId),
  );
  const [linkState, setLinkState] = useState<LinkState>(() =>
    getStoredPaymentSession(orderId) ? { status: 'ready' } : { status: 'loading' },
  );
  const [verifying, setVerifying] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const [verifyError, setVerifyError] = useState<PaymentFailure | null>(null);
  const [verifySuccess, setVerifySuccess] = useState<PaymentVerification | null>(null);
  const autoRequestedRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(
    () => () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    },
    [],
  );

  async function handleCopyLink(paymentLink: string) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard indisponível');
      await navigator.clipboard.writeText(paymentLink);
      setLinkCopied(true);
      pushToast('Link de pagamento copiado.', { tone: 'success' });
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      pushToast(
        'Não foi possível copiar automaticamente. Selecione o endereço do link e copie manualmente.',
        { tone: 'error' },
      );
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const awaiting = order !== null && isOrderAwaitingPayment(order);
  const locallyPaid = verifySuccess !== null && verifySuccess.payment_status === 'PAID';
  const paid = locallyPaid || (order !== null && isPaymentConfirmed(order));
  const validSession =
    session !== null && (order === null || storedSessionMatchesOrder(session, order))
      ? session
      : null;
  const shouldAutoCreate = orderStatus === 'ready' && awaiting && !validSession && !locallyPaid;

  usePageTitle(order ? `Pagamento · Pedido #${order.id}` : `Pagamento · Pedido #${orderId}`);

  useEffect(() => {
    if (!shouldAutoCreate || !order || autoRequestedRef.current) return;
    autoRequestedRef.current = true;
    const currentOrder = order;
    if (session && !storedSessionMatchesOrder(session, currentOrder)) {
      clearStoredPaymentSession(orderId);
    }

    createPaymentLink(orderId)
      .then((link) => {
        if (!mountedRef.current) return;
        const saved = saveValidatedLink(link, currentOrder);
        setSession(saved);
        setLinkState({ status: 'ready' });
      })
      .catch((error: unknown) => {
        if (!mountedRef.current) return;
        setLinkState({
          status: 'error',
          ...describePaymentFailure(
            error,
            'Não foi possível gerar o link de pagamento agora. Tente novamente.',
          ),
        });
      });
  }, [orderId, shouldAutoCreate, order, session]);

  const namesEnabled = orderStatus === 'ready' && awaiting;
  const {
    names,
    loading: namesLoading,
    warning: namesWarning,
    unresolvedCount,
  } = useOrderProductNames(order?.items ?? EMPTY_ORDER_ITEMS, namesEnabled);

  const generating = linkState.status === 'loading';

  function handleRefreshOrder() {
    if (refreshing) return;
    setVerifyError(null);
    reload();
  }

  useRefreshOnVisible(handleRefreshOrder, updatedAt, {
    enabled: orderStatus === 'ready' && !refreshing && !verifying,
  });

  async function handleRegenerate() {
    if (generating || verifying || !order) return;
    setLinkState({ status: 'loading' });
    setVerifyError(null);
    try {
      const link = await createPaymentLink(orderId);
      if (!mountedRef.current) return;
      const saved = saveValidatedLink(link, order);
      setSession(saved);
      setLinkState({ status: 'ready' });
      pushToast('Link de pagamento atualizado.', { tone: 'success' });
    } catch (error) {
      if (!mountedRef.current) return;
      setLinkState({
        status: 'error',
        ...describePaymentFailure(
          error,
          'Não foi possível gerar um novo link de pagamento agora. Tente novamente.',
        ),
      });
    }
  }

  async function handleVerify() {
    if (verifying || generating || !validSession) return;
    setVerifying(true);
    setVerifyError(null);
    try {
      const result = await verifyPayment(orderId, validSession.providerPaymentLinkId);
      if (!mountedRef.current) return;
      const updated = updateStoredPaymentVerification(orderId, result);
      if (updated) setSession(updated);
      setVerifySuccess(result);
      pushToast(`Pagamento confirmado! Pedido #${orderId} atualizado.`, { tone: 'success' });
      reload();
    } catch (error) {
      if (!mountedRef.current) return;
      setVerifyError(
        describePaymentFailure(
          error,
          'Não foi possível verificar o pagamento agora. Tente novamente em instantes.',
        ),
      );
    } finally {
      if (mountedRef.current) setVerifying(false);
    }
  }

  const orderDisplay = order ? orderStatusDisplay(order.status) : null;
  const paymentDisplay = order ? paymentStatusDisplay(order.payment_status) : null;

  return (
    <div className="page-shell payment-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Navegação estrutural">
          <Link to="/">Início</Link>
          <span aria-hidden="true">›</span>
          <Link to="/pedidos">Meus pedidos</Link>
          <span aria-hidden="true">›</span>
          <Link to={`/pedidos/${orderId}`}>Pedido #{orderId}</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Pagamento</span>
        </nav>

        <header className="page-title-block page-title-block--mascot">
          <div className="page-title-block__text">
            <h1>Pagamento do pedido #{orderId}</h1>
            <p>
              Gere ou reabra o link do Stripe Checkout e, depois de pagar, volte para verificar
              manualmente. A verificação não é automática ao carregar a página.
            </p>
          </div>
          <PageMascot npc="merchant" />
        </header>

        {verifySuccess && (
          <div className="alert alert--success payment-success-banner" role="status">
            <span className="alert__icon" aria-hidden="true">
              <Icon name="check" size={20} />
            </span>
            <div className="alert__body">
              <span className="alert__title">Pagamento confirmado</span>
              O servidor confirmou o pagamento do pedido #{orderId}. Pedido:{' '}
              {orderStatusDisplay(verifySuccess.order_status).label.toLowerCase()}. Pagamento:{' '}
              {paymentStatusDisplay(verifySuccess.payment_status).label.toLowerCase()}.
            </div>
          </div>
        )}

        {orderStatus === 'loading' && (
          <LoadingBlock label="Carregando os dados do pedido e do pagamento…" />
        )}

        {orderStatus === 'error' && (
          <section className="panel state-panel" role="alert" aria-labelledby="payment-order-error-title">
            <div className="state-panel__art" aria-hidden="true">
              <Icon name="alert" size={42} />
            </div>
            <h2 id="payment-order-error-title" className="state-panel__title">
              Não foi possível carregar este pedido
            </h2>
            <p className="state-panel__text">{orderError}</p>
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

        {orderStatus === 'not-found' && (
          <section className="panel state-panel" aria-labelledby="payment-order-not-found-title">
            <div className="state-panel__art" aria-hidden="true">
              <Icon name="package" size={44} />
            </div>
            <h2 id="payment-order-not-found-title" className="state-panel__title">
              Pedido não encontrado
            </h2>
            <p className="state-panel__text">
              A API não encontrou o pedido #{orderId} na sua conta. Confira o endereço ou abra o
              pagamento a partir de “Meus pedidos”.
            </p>
            <div className="state-panel__actions">
              <Link to="/pedidos" className="btn btn--gold">
                <Icon name="package" size={18} />
                Ver meus pedidos
              </Link>
              <Link to="/catalogo" className="btn btn--ghost">
                Explorar o catálogo
              </Link>
            </div>
          </section>
        )}

        {orderStatus === 'ready' && order && (
          <div className="payment-layout">
            <section
              className="panel payment-order-panel"
              aria-labelledby="payment-order-title"
              aria-busy={namesLoading}
            >
              <div className="payment-order-panel__head">
                <div>
                  <p className="eyebrow">Recibo</p>
                  <h2 id="payment-order-title">Pedido #{order.id}</h2>
                  <p className="payment-order-panel__date">
                    Feito em {formatDateTime(order.created_at)}
                  </p>
                  <UpdatedStamp updatedAt={updatedAt} />
                </div>
                <OrderStatusBadges order={order} />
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
              {namesWarning && (
                <div className="alert alert--warn" role="status">
                  <span className="alert__icon" aria-hidden="true">
                    <Icon name="alert" size={20} />
                  </span>
                  <div className="alert__body">{namesWarning}</div>
                </div>
              )}
              {!namesLoading && !namesWarning && awaiting && unresolvedCount > 0 && (
                <p className="order-names-note">
                  <Icon name="info" size={15} />
                  <span>
                    {unresolvedCount === 1
                      ? 'Um item não teve o nome encontrado no cache local nem nas consultas extras limitadas'
                      : `${unresolvedCount} itens não tiveram o nome encontrado no cache local nem nas consultas extras limitadas`}
                    ; os itens seguem identificados pelo código do produto. Abra os detalhes do
                    pedido para consultar novamente.
                  </span>
                </p>
              )}

              <ul className="order-items">
                {order.items.map((item, index) => {
                  const name = names[item.product_id] ?? `Item #${item.product_id}`;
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
                          Código #{item.product_id} · {item.quantity} ×{' '}
                          {formatBRL(item.unit_price)} por unidade
                        </p>
                      </div>
                      <div className="order-item__line">
                        <span className="order-item__line-label">Registrado</span>
                        <span className="payment-item-subtotal">
                          {formatCents(toCents(item.unit_price) * item.quantity)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="payment-order-panel__foot">
                <div>
                  <span className="payment-order-panel__total-label">Total oficial</span>
                  <span className="coin-price payment-order-panel__price">
                    <Icon name="coin" size={18} className="coin-price__icon" />
                    <span className="coin-price__value">{formatBRL(order.total)}</span>
                  </span>
                </div>
                <Link to={`/pedidos/${order.id}`} className="link-arrow">
                  Ver detalhes do pedido
                  <Icon name="arrowRight" size={16} />
                </Link>
              </div>
            </section>

            <aside className="panel payment-panel" aria-labelledby="payment-panel-title">
              {paid ? (
                <>
                  <p className="eyebrow">Tudo certo</p>
                  <h2 id="payment-panel-title">Pagamento confirmado</h2>
                  <div className="payment-paid__mark" aria-hidden="true">
                    <Icon name="check" size={34} />
                  </div>
                  <div className="alert alert--success" role="status">
                    <span className="alert__icon" aria-hidden="true">
                      <Icon name="check" size={20} />
                    </span>
                    <div className="alert__body">
                      <span className="alert__title">Pedido pago</span>
                      O pagamento deste pedido foi confirmado pelo servidor. Não é preciso gerar
                      outro link.
                    </div>
                  </div>
                  <p className="payment-paid__text">
                    {order && order.status === 'CONFIRMED' && order.payment_status === 'PAID'
                      ? 'O pedido está confirmado e o pagamento registrado como pago.'
                      : 'Atualize os detalhes do pedido para conferir os estados mais recentes.'}
                  </p>
                  <div className="payment-actions">
                    <Link to={`/pedidos/${order.id}`} className="btn btn--gold btn--block">
                      <Icon name="package" size={18} />
                      Ver detalhes do pedido
                    </Link>
                    <Link to="/pedidos" className="btn btn--wood btn--block">
                      Meus pedidos
                    </Link>
                    <Link to="/catalogo" className="btn btn--ghost btn--block">
                      Continuar comprando
                    </Link>
                  </div>
                </>
              ) : order.status === 'CANCELLED' ? (
                <>
                  <p className="eyebrow">Sem pagamento</p>
                  <h2 id="payment-panel-title">Pedido cancelado</h2>
                  <div className="alert alert--error" role="status">
                    <span className="alert__icon" aria-hidden="true">
                      <Icon name="alert" size={20} />
                    </span>
                    <div className="alert__body">
                      <span className="alert__title">Não é possível pagar</span>
                      Este pedido foi cancelado e não aceita mais pagamento. Volte aos seus
                      pedidos para conferir o histórico.
                    </div>
                  </div>
                  <div className="payment-actions">
                    <Link to={`/pedidos/${order.id}`} className="btn btn--gold btn--block">
                      Ver detalhes do pedido
                    </Link>
                    <Link to="/pedidos" className="btn btn--wood btn--block">
                      Meus pedidos
                    </Link>
                  </div>
                </>
              ) : awaiting ? (
                <>
                  <h2 id="payment-panel-title">Finalizar no Stripe</h2>
                  <p className="payment-panel__lead">
                    O pedido está aguardando pagamento. O link é criado pelo servidor no Stripe
                    Checkout e o valor oficial é {formatBRL(order.total)}.
                  </p>

                  {(linkState.status === 'loading' ||
                    (linkState.status === 'ready' && validSession === null)) && (
                    <div className="payment-loading" role="status">
                      <PixelLoader label="Preparando link de pagamento" />
                      <p className="payment-loading__title">Preparando link…</p>
                      <p className="payment-loading__text">
                        O servidor consulta o Stripe para criar ou reaproveitar o link deste
                        pedido. Isso pode levar alguns segundos.
                      </p>
                    </div>
                  )}

                  {linkState.status === 'error' && (
                    <>
                      <div className="alert alert--error" role="alert">
                        <span className="alert__icon" aria-hidden="true">
                          <Icon name="alert" size={20} />
                        </span>
                        <div className="alert__body">
                          <span className="alert__title">
                            Não foi possível gerar o link de pagamento
                          </span>
                          {linkState.message}
                          {linkFailureHint(linkState) && (
                            <p className="payment-alert-hint">{linkFailureHint(linkState)}</p>
                          )}
                        </div>
                      </div>
                      <div className="payment-actions">
                        <button
                          type="button"
                          className="btn btn--gold btn--block"
                          onClick={() => void handleRegenerate()}
                          disabled={generating || verifying}
                        >
                          {generating ? (
                            <>
                              <PixelLoader label="Gerando link de pagamento" />
                              Gerando link…
                            </>
                          ) : (
                            'Tentar gerar link novamente'
                          )}
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--block"
                          onClick={handleRefreshOrder}
                          disabled={refreshing || verifying}
                          aria-busy={refreshing}
                        >
                          <Icon
                            name="clock"
                            size={16}
                            className={refreshing ? 'icon-spin' : undefined}
                          />
                          {refreshing ? 'Atualizando…' : 'Atualizar pedido'}
                        </button>
                      </div>
                    </>
                  )}

                  {linkState.status === 'ready' && validSession && (
                    <>
                      <a
                        href={validSession.paymentLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn--gold btn--lg btn--block"
                        aria-label="Abrir pagamento no Stripe em nova aba"
                      >
                        Abrir pagamento no Stripe
                        <Icon name="arrowRight" size={18} />
                      </a>
                      <p className="payment-ext-note">
                        <Icon name="info" size={14} />
                        <span>Abre em nova aba no domínio do Stripe.</span>
                      </p>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm payment-copy-btn"
                        onClick={() => void handleCopyLink(validSession.paymentLink)}
                      >
                        <Icon name={linkCopied ? 'check' : 'copy'} size={16} />
                        {linkCopied ? 'Link copiado' : 'Copiar link de pagamento'}
                      </button>

                      <ol className="payment-steps" aria-label="Como pagar e verificar">
                        <li>
                          <span className="payment-steps__num" aria-hidden="true">
                            1
                          </span>
                          <span>
                            <strong>Conclua o pagamento no Stripe Checkout</strong> com o valor
                            oficial de {formatBRL(order.total)}.
                          </span>
                        </li>
                        <li>
                          <span className="payment-steps__num" aria-hidden="true">
                            2
                          </span>
                          <span>
                            <strong>Volte manualmente para este pedido.</strong> A API envia o
                            retorno do Stripe para endpoints JSON do backend (
                            <code>/api/v1/payments/success</code> ou{' '}
                            <code>/api/v1/payments/failed</code>), não para esta tela. Use “Meus
                            pedidos” ou o endereço desta página para voltar.
                          </span>
                        </li>
                        <li>
                          <span className="payment-steps__num" aria-hidden="true">
                            3
                          </span>
                          <span>
                            <strong>Verifique o pagamento abaixo.</strong> A verificação é manual
                            e não acontece ao recarregar; o webhook do Stripe também pode
                            confirmar o pedido no servidor.
                          </span>
                        </li>
                      </ol>

                      {verifyError && (
                        <div className="alert alert--error" role="alert">
                          <span className="alert__icon" aria-hidden="true">
                            <Icon name="alert" size={20} />
                          </span>
                          <div className="alert__body">
                            <span className="alert__title">
                              Verificação não confirmada
                            </span>
                            {verifyError.message}
                            {verifyFailureHint(verifyError) && (
                              <p className="payment-alert-hint">
                                {verifyFailureHint(verifyError)}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        className="btn btn--green btn--lg btn--block"
                        onClick={() => void handleVerify()}
                        disabled={
                          verifying || generating || !validSession.providerPaymentLinkId
                        }
                        aria-describedby="payment-verify-note"
                      >
                        {verifying ? (
                          <>
                            <PixelLoader label="Verificando pagamento" />
                            Verificando pagamento…
                          </>
                        ) : (
                          <>
                            <Icon name="shield" size={18} />
                            Verificar pagamento
                          </>
                        )}
                      </button>
                      <p id="payment-verify-note" className="payment-verify-note">
                        <Icon name="info" size={14} />
                        <span>
                          Use depois de concluir no Stripe. O servidor consulta o pagamento e
                          atualiza o pedido e o pagamento.
                        </span>
                      </p>

                      <div className="payment-aux-actions">
                        <button
                          type="button"
                          className="btn btn--wood btn--sm"
                          onClick={() => void handleRegenerate()}
                          disabled={generating || verifying}
                        >
                          <Icon name="clock" size={16} />
                          Gerar novo link
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={handleRefreshOrder}
                          disabled={refreshing || verifying}
                          aria-busy={refreshing}
                        >
                          <Icon
                            name="clock"
                            size={16}
                            className={refreshing ? 'icon-spin' : undefined}
                          />
                          {refreshing ? 'Atualizando…' : 'Atualizar pedido'}
                        </button>
                      </div>
                      <p className="payment-panel__note">
                        Gere um novo link se o anterior tiver expirado ou sido cancelado. O
                        servidor reaproveita um link ainda aberto quando possível.
                      </p>
                    </>
                  )}
                </>
              ) : (
                <>
                  <p className="eyebrow">Estado atual</p>
                  <h2 id="payment-panel-title">Sem ação de pagamento</h2>
                  <div className="alert alert--info" role="status">
                    <span className="alert__icon" aria-hidden="true">
                      <Icon name="info" size={20} />
                    </span>
                    <div className="alert__body">
                      <span className="alert__title">
                        {orderDisplay?.label} · {paymentDisplay?.label}
                      </span>
                      Este pedido não está aguardando um novo pagamento. Atualize o pedido ou
                      confira os detalhes para ver o estado mais recente.
                    </div>
                  </div>
                  <div className="payment-actions">
                    <button
                      type="button"
                      className="btn btn--gold btn--block"
                      onClick={handleRefreshOrder}
                      disabled={refreshing}
                      aria-busy={refreshing}
                    >
                      <Icon
                        name="clock"
                        size={16}
                        className={refreshing ? 'icon-spin' : undefined}
                      />
                      {refreshing ? 'Atualizando…' : 'Atualizar pedido'}
                    </button>
                    <Link to={`/pedidos/${order.id}`} className="btn btn--wood btn--block">
                      Ver detalhes do pedido
                    </Link>
                    <Link to="/pedidos" className="btn btn--ghost btn--block">
                      Meus pedidos
                    </Link>
                  </div>
                </>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PaymentPage() {
  const { id: rawId } = useParams();
  const orderId = parsePaymentOrderId(rawId);
  if (orderId === null) return <InvalidPaymentPage />;
  return <PaymentContent key={orderId} orderId={orderId} />;
}
