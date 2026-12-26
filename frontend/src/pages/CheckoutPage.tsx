import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/errors';
import { createOrder } from '../api/orders';
import { ProductArt } from '../components/art/ProductArt';
import { Icon } from '../components/ui/Icon';
import { PixelLoader } from '../components/ui/PixelLoader';
import { useActiveCatalog } from '../hooks/useActiveCatalog';
import { usePageTitle } from '../hooks/usePageTitle';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { toOrderItems } from '../utils/cart';
import { formatBRL, formatCents, pluralize, toCents } from '../utils/format';

export default function CheckoutPage() {
  usePageTitle('Checkout');
  const { user } = useAuth();
  const { items, count, subtotalCents, syncItems, clear } = useCart();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const { status: catalogStatus, catalog, error: catalogError } = useActiveCatalog(
    items.length > 0,
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (catalogStatus === 'ready' && catalog) {
      syncItems(catalog.items);
    }
  }, [catalog, catalogStatus, syncItems]);

  const catalogComplete = catalogStatus === 'ready' && catalog?.complete === true;
  const activeIds = new Set((catalog?.items ?? []).map((product) => product.id));
  const unavailableItems = catalogComplete
    ? items.filter((item) => !activeIds.has(item.productId))
    : [];
  const blockedByAvailability = unavailableItems.length > 0;
  const syncing = catalogStatus === 'loading';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || items.length === 0 || blockedByAvailability) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const order = await createOrder({ items: toOrderItems(items) });
      clear();
      pushToast(`Pedido #${order.id} criado. Siga para o pagamento.`, { tone: 'success' });
      navigate(`/pedidos/${order.id}/pagamento`, { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setSubmitError(error.message);
      } else {
        setSubmitError('Não foi possível criar o pedido agora. Seus itens continuam no saco.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-shell checkout-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Trilha de navegação">
          <Link to="/">Início</Link>
          <span aria-hidden="true">›</span>
          <Link to="/carrinho">Saco</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Checkout</span>
        </nav>

        <header className="page-title-block">
          <p className="eyebrow">Fechar pedido</p>
          <h1>Checkout</h1>
          <p>
            Revise os itens do saco antes de confirmar. O pedido é registrado pelo servidor e o
            pagamento fica para a próxima etapa, na página do pedido.
          </p>
        </header>

        {items.length === 0 ? (
          <section className="panel state-panel" aria-labelledby="checkout-empty-title">
            <div className="state-panel__art" aria-hidden="true">
              <Icon name="cart" size={44} />
            </div>
            <h2 id="checkout-empty-title" className="state-panel__title">
              Seu saco está vazio
            </h2>
            <p className="state-panel__text">
              Não há itens para transformar em pedido. Escolha produtos no catálogo antes de
              passar pelo checkout.
            </p>
            <div className="state-panel__actions">
              <Link to="/catalogo" className="btn btn--gold">
                <Icon name="search" size={18} />
                Explorar o catálogo
              </Link>
              <Link to="/" className="btn btn--ghost">
                Voltar ao início
              </Link>
            </div>
          </section>
        ) : (
          <form className="checkout-layout" onSubmit={handleSubmit} noValidate>
            <div className="checkout-main">
              <section
                className="panel checkout-card"
                aria-labelledby="checkout-items-title"
                aria-busy={syncing}
              >
                <div className="checkout-card__head">
                  <div>
                    <h2 id="checkout-items-title">Itens do pedido</h2>
                    <p className="checkout-card__sub">
                      {items.length} {pluralize(items.length, 'produto diferente', 'produtos diferentes')}{' '}
                      · {count} {pluralize(count, 'unidade', 'unidades')}
                    </p>
                  </div>
                  <Link to="/carrinho" className="link-arrow checkout-edit-link">
                    <Icon name="edit" size={15} />
                    Editar no saco
                  </Link>
                </div>

                {syncing && (
                  <p className="checkout-sync" role="status">
                    <PixelLoader label="Conferindo preços no catálogo" />
                    Conferindo preços atuais no catálogo…
                  </p>
                )}

                {catalogStatus === 'error' && (
                  <div className="alert alert--warn" role="status">
                    <span className="alert__icon" aria-hidden="true">
                      <Icon name="alert" size={20} />
                    </span>
                    <div className="alert__body">
                      <span className="alert__title">Não foi possível conferir o catálogo</span>
                      {catalogError ??
                        'Os preços exibidos podem estar desatualizados. O servidor recalcula o total ao criar o pedido.'}
                    </div>
                  </div>
                )}

                {blockedByAvailability && (
                  <div className="alert alert--error" role="alert">
                    <span className="alert__icon" aria-hidden="true">
                      <Icon name="alert" size={20} />
                    </span>
                    <div className="alert__body">
                      <span className="alert__title">Revise os itens antes de confirmar</span>
                      {unavailableItems.map((item) => item.name).join(', ')}{' '}
                      {unavailableItems.length === 1
                        ? 'não aparece mais entre os produtos ativos do catálogo.'
                        : 'não aparecem mais entre os produtos ativos do catálogo.'}{' '}
                      Remova {unavailableItems.length === 1 ? 'o item' : 'os itens'} no saco para
                      continuar.{' '}
                      <Link to="/carrinho" className="link-quiet">
                        Revisar saco
                      </Link>
                    </div>
                  </div>
                )}

                <ul className="checkout-items">
                  {items.map((item) => {
                    const lineTotalCents = toCents(item.price) * item.quantity;
                    return (
                      <li
                        key={item.productId}
                        className={`checkout-item${
                          blockedByAvailability && !activeIds.has(item.productId)
                            ? ' checkout-item--unavailable'
                            : ''
                        }`}
                      >
                        <Link
                          to={`/produto/${item.productId}`}
                          className="checkout-item__art"
                          aria-label={`Ver detalhes de ${item.name}`}
                        >
                          <ProductArt product={{ id: item.productId, name: item.name }} />
                        </Link>
                        <div className="checkout-item__main">
                          <Link to={`/produto/${item.productId}`} className="checkout-item__name">
                            {item.name}
                          </Link>
                          <p className="checkout-item__meta">
                            {item.quantity} × {formatBRL(item.price)} por unidade
                          </p>
                        </div>
                        <div className="checkout-item__line">
                          <span className="checkout-item__line-label">Subtotal</span>
                          <span className="coin-price">
                            <Icon name="coin" size={14} className="coin-price__icon" />
                            <span className="coin-price__value">
                              {formatCents(lineTotalCents)}
                            </span>
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section className="panel checkout-card checkout-account" aria-labelledby="checkout-account-title">
                <h2 id="checkout-account-title">Pedido para</h2>
                <div className="checkout-account__row">
                  <span className="checkout-account__icon" aria-hidden="true">
                    <Icon name="user" size={22} />
                  </span>
                  <div className="checkout-account__who">
                    <p className="checkout-account__name">{user?.full_name ?? 'Sua conta'}</p>
                    <p className="checkout-account__email">{user?.email ?? ''}</p>
                  </div>
                  <Link to="/conta" className="link-quiet checkout-account__link">
                    Ver conta
                  </Link>
                </div>
                <p className="checkout-note">
                  <Icon name="info" size={16} />
                  <span>
                    Nesta loja a API registra apenas itens e quantidades. Não há endereço de
                    entrega, frete nem cupom no pedido; o total oficial é calculado pelo servidor
                    com os preços atuais dos produtos.
                  </span>
                </p>
              </section>
            </div>

            <aside className="panel checkout-summary" aria-labelledby="checkout-summary-title">
              <p className="eyebrow">Quase lá</p>
              <h2 id="checkout-summary-title">Resumo do saco</h2>

              <dl className="checkout-summary__rows">
                <div>
                  <dt>Produtos diferentes</dt>
                  <dd>{items.length}</dd>
                </div>
                <div>
                  <dt>Unidades</dt>
                  <dd>{count}</dd>
                </div>
                <div className="checkout-summary__total">
                  <dt>Subtotal estimado</dt>
                  <dd>
                    <span className="coin-price checkout-summary__price">
                      <Icon name="coin" size={18} className="coin-price__icon" />
                      <span className="coin-price__value">{formatCents(subtotalCents)}</span>
                    </span>
                  </dd>
                </div>
              </dl>

              <p className="checkout-summary__note">
                O valor acima é uma estimativa do saco local. O total oficial aparece na página do
                pedido depois que o servidor recalcular os preços.
              </p>

              {submitError && (
                <div className="alert alert--error checkout-submit-error" role="alert">
                  <span className="alert__icon" aria-hidden="true">
                    <Icon name="alert" size={20} />
                  </span>
                  <div className="alert__body">
                    <span className="alert__title">Pedido não criado</span>
                    {submitError} Seus itens continuam no saco.{' '}
                    <Link to="/carrinho" className="link-quiet">
                      Revisar saco
                    </Link>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="btn btn--gold btn--lg btn--block"
                disabled={submitting || blockedByAvailability}
              >
                {submitting ? (
                  <>
                    <PixelLoader label="Criando pedido" />
                    Criando pedido…
                  </>
                ) : (
                  <>
                    <Icon name="check" size={18} />
                    Confirmar pedido
                  </>
                )}
              </button>

              <p className="checkout-summary__steps">
                <Icon name="shield" size={15} />
                Ao confirmar, você vai para a página de pagamento do pedido, onde o link do Stripe
                é gerado e verificado por você.
              </p>

              <Link to="/carrinho" className="link-arrow checkout-back">
                <Icon name="arrowLeft" size={16} />
                Voltar ao saco
              </Link>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}
