import { useEffect, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { ProductArt } from '../components/art/ProductArt';
import { Icon } from '../components/ui/Icon';
import { PixelLoader } from '../components/ui/PixelLoader';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useActiveCatalog } from '../hooks/useActiveCatalog';
import { useConfirmDialog } from '../hooks/useConfirmDialog';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  MAX_CART_DISTINCT_ITEMS,
  MAX_ITEM_QUANTITY,
  MIN_ITEM_QUANTITY,
  type CartItem,
} from '../utils/cart';
import { formatBRL, formatCents, pluralize, toCents } from '../utils/format';
import { getPriceBand } from '../utils/priceBand';
import { buildLoginUrl, buildRegisterUrl } from '../utils/redirect';

interface CartItemRowProps {
  item: CartItem;
  unavailable: boolean;
  onQuantity: (productId: number, quantity: number) => void;
  onRemove: (productId: number) => void;
}

function CartItemRow({ item, unavailable, onQuantity, onRemove }: CartItemRowProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const band = getPriceBand(item.price);
  const inputId = `cart-qty-${item.productId}`;
  const lineTotalCents = toCents(item.price) * item.quantity;

  function commitDraft(raw: string) {
    const trimmed = raw.trim();
    if (trimmed !== '') {
      const parsed = Number(trimmed);
      if (Number.isFinite(parsed)) onQuantity(item.productId, parsed);
    }
    setDraft(null);
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitDraft(draft ?? String(item.quantity));
      event.currentTarget.blur();
    } else if (event.key === 'Escape') {
      setDraft(null);
      event.currentTarget.blur();
    }
  }

  return (
    <li className={`cart-item band--${band.key}`}>
      <Link
        to={`/produto/${item.productId}`}
        className="cart-item__art"
        aria-label={`Ver detalhes de ${item.name}`}
      >
        <ProductArt product={{ id: item.productId, name: item.name }} />
      </Link>

      <div className="cart-item__main">
        <Link to={`/produto/${item.productId}`} className="cart-item__name">
          {item.name}
        </Link>
        <p className="cart-item__unit">Preço unitário: {formatBRL(item.price)}</p>
        {unavailable && (
          <p className="cart-item__warning">
            <Icon name="alert" size={14} />
            <span>
              Este item não aparece entre os produtos ativos do catálogo. O servidor pode
              recusar o pedido; remova-o se não estiver mais disponível.
            </span>
          </p>
        )}
      </div>

      <div className="cart-item__qty">
        <label htmlFor={inputId} className="sr-only">
          Quantidade de {item.name}
        </label>
        <div className="qty-control">
          <button
            type="button"
            className="qty-control__btn"
            aria-label={`Diminuir quantidade de ${item.name}`}
            disabled={item.quantity <= MIN_ITEM_QUANTITY}
            onClick={() => {
              setDraft(null);
              onQuantity(item.productId, item.quantity - 1);
            }}
          >
            <Icon name="minus" size={16} />
          </button>
          <input
            id={inputId}
            className="input qty-control__input"
            type="number"
            inputMode="numeric"
            min={MIN_ITEM_QUANTITY}
            max={MAX_ITEM_QUANTITY}
            step={1}
            value={draft ?? String(item.quantity)}
            onFocus={() => setDraft(String(item.quantity))}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={(event) => {
              if (draft !== null) commitDraft(event.target.value);
            }}
            onKeyDown={handleKeyDown}
          />
          <button
            type="button"
            className="qty-control__btn"
            aria-label={`Aumentar quantidade de ${item.name}`}
            disabled={item.quantity >= MAX_ITEM_QUANTITY}
            onClick={() => {
              setDraft(null);
              onQuantity(item.productId, item.quantity + 1);
            }}
          >
            <Icon name="plus" size={16} />
          </button>
        </div>
      </div>

      <div className="cart-item__line">
        <span className="cart-item__line-label">Subtotal</span>
        <span className="coin-price cart-item__line-price">
          <Icon name="coin" size={14} className="coin-price__icon" />
          <span className="coin-price__value">{formatCents(lineTotalCents)}</span>
        </span>
      </div>

      <button
        type="button"
        className="icon-btn cart-item__remove"
        aria-label={`Remover ${item.name} do saco`}
        onClick={() => onRemove(item.productId)}
      >
        <Icon name="trash" size={18} />
      </button>
    </li>
  );
}

function CartContents() {
  const { items, count, subtotalCents, updateQuantity, removeItem, clear, syncItems } = useCart();
  const { isAuthenticated } = useAuth();
  const { pushToast } = useToast();
  const {
    status: catalogStatus,
    catalog,
    error: catalogError,
    reload: reloadCatalog,
  } = useActiveCatalog();
  const [confirmClear, setConfirmClear] = useState(false);
  const {
    dialogRef: confirmDialogRef,
    cancelRef: confirmCancelRef,
    handleKeyDown: handleConfirmKeyDown,
  } = useConfirmDialog(
    confirmClear ? 'cart-clear' : null,
    () => setConfirmClear(false),
    'cart-clear-btn',
    'cart-empty-title',
  );

  useEffect(() => {
    if (catalogStatus === 'ready' && catalog) {
      syncItems(catalog.items);
    }
  }, [catalog, catalogStatus, syncItems]);

  const catalogComplete = catalogStatus === 'ready' && catalog?.complete === true;
  const activeIds = new Set((catalog?.items ?? []).map((product) => product.id));

  function handleRemove(productId: number) {
    const target = items.find((item) => item.productId === productId);
    removeItem(productId);
    if (target) pushToast(`${target.name} saiu do saco.`, { tone: 'info' });
  }

  function handleClear() {
    clear();
    setConfirmClear(false);
    pushToast('Saco esvaziado. Os itens guardados neste navegador foram removidos.', {
      tone: 'info',
    });
    window.setTimeout(() => {
      document.getElementById('cart-empty-title')?.focus();
    }, 0);
  }

  return (
    <>
      <p className="sr-only" role="status" aria-live="polite">
        {count} {pluralize(count, 'unidade', 'unidades')} no saco. Subtotal estimado{' '}
        {formatCents(subtotalCents)}.
      </p>

      <div className="cart-layout" aria-busy={catalogStatus === 'loading'}>
        <div className="cart-main">
          <div className="cart-main__head">
            <h2>Itens no saco</h2>
            <button
              type="button"
              id="cart-clear-btn"
              className="btn btn--ghost btn--sm cart-clear-btn"
              aria-expanded={confirmClear}
              aria-controls="cart-clear-confirm"
              onClick={() => setConfirmClear((value) => !value)}
            >
              <Icon name="trash" size={16} />
              Esvaziar saco
            </button>
          </div>

          {confirmClear && (
            <div
              id="cart-clear-confirm"
              ref={confirmDialogRef}
              className="cart-confirm"
              role="alertdialog"
              aria-labelledby="cart-clear-title"
              aria-describedby="cart-clear-desc"
              onKeyDown={handleConfirmKeyDown}
            >
              <p id="cart-clear-title" className="cart-confirm__title">
                Esvaziar o saco?
              </p>
              <p id="cart-clear-desc" className="cart-confirm__text">
                Isso remove {count} {pluralize(count, 'unidade', 'unidades')} guardadas neste
                navegador. Não há como desfazer.
              </p>
              <div className="cart-confirm__actions">
                <button type="button" className="btn btn--danger btn--sm" onClick={handleClear}>
                  Sim, esvaziar
                </button>
                <button
                  type="button"
                  ref={confirmCancelRef}
                  className="btn btn--ghost btn--sm"
                  onClick={() => setConfirmClear(false)}
                >
                  Manter itens
                </button>
              </div>
            </div>
          )}

          <ul className="cart-list">
            {items.map((item) => (
              <CartItemRow
                key={item.productId}
                item={item}
                unavailable={catalogComplete && !activeIds.has(item.productId)}
                onQuantity={updateQuantity}
                onRemove={handleRemove}
              />
            ))}
          </ul>

          <Link to="/catalogo" className="link-arrow cart-continue">
            <Icon name="arrowLeft" size={16} />
            Continuar comprando
          </Link>
        </div>

        <aside className="cart-summary panel" aria-labelledby="cart-summary-title">
          <h2 id="cart-summary-title" className="cart-summary__title">
            Resumo do saco
          </h2>

          <dl className="cart-summary__rows">
            <div>
              <dt>Unidades</dt>
              <dd>
                {count} {pluralize(count, 'unidade', 'unidades')}
              </dd>
            </div>
            <div>
              <dt>Produtos diferentes</dt>
              <dd>
                {items.length} de {MAX_CART_DISTINCT_ITEMS}
              </dd>
            </div>
            <div className="cart-summary__total">
              <dt>Subtotal estimado</dt>
              <dd className="coin-price cart-summary__price">
                <Icon name="coin" size={22} className="coin-price__icon" />
                <span className="coin-price__value">{formatCents(subtotalCents)}</span>
              </dd>
            </div>
          </dl>

          <p className="cart-summary__note">
            <Icon name="info" size={15} />
            <span>
              O subtotal usa os preços guardados no saco. O servidor recalcula preços e total
              ao criar o pedido. Não há cupons nem frete nesta loja.
            </span>
          </p>

          {catalogStatus === 'loading' && (
            <p className="cart-summary__sync">
              <PixelLoader label="Conferindo preços atuais no catálogo" />
              Conferindo preços atuais no catálogo…
            </p>
          )}
          {catalogStatus === 'error' && (
            <div className="cart-summary__sync cart-summary__sync--error" role="status">
              <Icon name="alert" size={15} />
              <span>
                Não foi possível conferir os preços atuais no catálogo
                {catalogError ? `: ${catalogError}` : '.'} O total será confirmado pelo
                servidor ao criar o pedido.
              </span>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={reloadCatalog}
              >
                Tentar novamente
              </button>
            </div>
          )}

          <div className="cart-summary__actions">
            {isAuthenticated ? (
              <>
                <Link to="/checkout" className="btn btn--gold btn--lg btn--block">
                  Ir para o checkout
                  <Icon name="arrowRight" size={18} />
                </Link>
                <p className="cart-summary__secure">
                  <Icon name="lock" size={14} />
                  Você revisa o pedido antes de seguir para o Stripe Checkout.
                </p>
              </>
            ) : (
              <>
                <div className="alert alert--info">
                  <span className="alert__icon" aria-hidden="true">
                    <Icon name="info" size={18} />
                  </span>
                  <div className="alert__body">
                    <span className="alert__title">Entre para finalizar</span>
                    Você pode montar o saco sem conta, mas o checkout e o pagamento exigem
                    login.
                  </div>
                </div>
                <Link
                  to={buildLoginUrl('/checkout')}
                  className="btn btn--gold btn--lg btn--block"
                >
                  Entrar e finalizar compra
                  <Icon name="arrowRight" size={18} />
                </Link>
                <Link to={buildRegisterUrl('/checkout')} className="btn btn--wood btn--block">
                  Criar conta
                </Link>
              </>
            )}
          </div>

          <p className="cart-summary__limits">
            Limites do saco: até {MAX_CART_DISTINCT_ITEMS} produtos diferentes e{' '}
            {MAX_ITEM_QUANTITY} unidades por item.
          </p>
        </aside>
      </div>
    </>
  );
}

export default function CartPage() {
  usePageTitle('Carrinho');
  const { items } = useCart();

  return (
    <div className="page-shell cart-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Trilha de navegação">
          <Link to="/">Início</Link>
          <span aria-hidden="true">›</span>
          <Link to="/catalogo">Catálogo</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Carrinho</span>
        </nav>

        <header className="page-title-block">
          <p className="eyebrow">Saco de compras</p>
          <h1>Seu saco de compras</h1>
          <p>
            Revise quantidades, confira o subtotal estimado e siga para o checkout quando
            estiver pronto. O saco fica guardado neste navegador.
          </p>
        </header>

        {items.length === 0 ? (
          <div className="panel state-panel cart-empty">
            <span className="state-panel__art cart-empty__art" aria-hidden="true">
              <Icon name="cart" size={58} />
            </span>
            <h2 id="cart-empty-title" tabIndex={-1} className="state-panel__title">
              Seu saco está vazio
            </h2>
            <p className="state-panel__text">
              Nada foi guardado ainda. Passeie pelo balcão, escolha seus itens e volte aqui
              para fechar o pedido.
            </p>
            <div className="state-panel__actions">
              <Link to="/catalogo" className="btn btn--gold btn--lg">
                Explorar o catálogo
                <Icon name="arrowRight" size={18} />
              </Link>
              <Link to="/login" className="btn btn--ghost">
                Entrar na conta
              </Link>
            </div>
          </div>
        ) : (
          <CartContents />
        )}
      </div>
    </div>
  );
}
