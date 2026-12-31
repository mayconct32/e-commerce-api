import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Product } from '../api/types';
import { ProductArt } from '../components/art/ProductArt';
import {
  findReferenceItem,
  REFERENCE_RARITY_LABEL,
} from '../components/art/ReferenceItemSprite';
import { Icon } from '../components/ui/Icon';
import { PixelLoader } from '../components/ui/PixelLoader';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { useProduct } from '../hooks/useProduct';
import { MAX_ITEM_QUANTITY, MIN_ITEM_QUANTITY } from '../utils/cart';
import { cartFailureMessage } from '../utils/cartMessages';
import { formatBRL, formatDate } from '../utils/format';
import { getPriceBand } from '../utils/priceBand';
import '../styles/product-detail.css';

function parseProductId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) return null;
  return value;
}

function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return MIN_ITEM_QUANTITY;
  return Math.min(MAX_ITEM_QUANTITY, Math.max(MIN_ITEM_QUANTITY, Math.trunc(value)));
}

interface Feedback {
  tone: 'success' | 'error';
  message: string;
}

function ProductDetails({ product }: { product: Product }) {
  const { addItem, syncItems, count } = useCart();
  const { pushToast } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const band = getPriceBand(product.price);
  const reference = findReferenceItem(product.name);
  const description = product.description?.trim() || 'O Mercador não deixou descrição para este item.';

  // Mantém nome e preço do carrinho alinhados ao produto real carregado.
  useEffect(() => {
    syncItems([product]);
  }, [product, syncItems]);

  function handleQuantityInput(raw: string) {
    if (raw.trim() === '') {
      setQuantity(MIN_ITEM_QUANTITY);
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) setQuantity(clampQuantity(parsed));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product.is_active) return;

    const result = addItem(product, quantity);
    if (result.ok) {
      const message = result.clamped
        ? `${quantity} × ${product.name} no saco. O limite é de ${MAX_ITEM_QUANTITY} unidades por item, então a quantidade foi ajustada.`
        : `${quantity} × ${product.name} no saco.`;
      setFeedback({ tone: 'success', message });
      pushToast(
        result.clamped
          ? `Quantidade ajustada ao limite de ${MAX_ITEM_QUANTITY} unidades por item.`
          : `${product.name} adicionado ao saco.`,
        { tone: 'success' },
      );
      return;
    }

    const message = cartFailureMessage(result.reason);
    setFeedback({ tone: 'error', message });
    pushToast(message, { tone: 'error' });
  }

  return (
    <article
      className={`product-layout band--${band.key}${reference ? ` rarity--${reference.rarity}` : ''}`}
      data-reference={reference?.id}
    >
      <div className="product-gallery panel panel--wood">
        <div className="product-gallery__frame">
          <ProductArt product={product} />
        </div>
        <div className="product-gallery__caption">
          {reference ? (
            <span className={`rarity-chip rarity-chip--${reference.rarity}`}>
              {REFERENCE_RARITY_LABEL[reference.rarity]}
            </span>
          ) : (
            <span className={`band-chip band--${band.key}`}>{band.label}</span>
          )}
          <span className="product-gallery__sku">
            {reference ? `${reference.kind} · ${reference.originalName} · ` : ''}Item #{product.id}
          </span>
        </div>
      </div>

      <div className="product-info">
        <div className="product-info__badges">
          <span className={`badge ${product.is_active ? 'badge--active' : 'badge--inactive'}`}>
            {product.is_active ? 'Ativo' : 'Inativo'}
          </span>
        </div>

        {!product.is_active && (
          <div className="alert alert--warn" role="status">
            <span className="alert__icon" aria-hidden="true">
              <Icon name="alert" size={20} />
            </span>
            <div className="alert__body">
              <span className="alert__title">Fora do balcão</span>
              Este item está inativo e não pode ser adicionado ao saco. Veja os itens
              disponíveis no <Link to="/catalogo">catálogo ativo</Link>.
            </div>
          </div>
        )}

        <h1>{product.name}</h1>
        <p className="product-info__desc">{description}</p>

        <div className="product-price">
          <span className="product-price__label">Preço</span>
          <span className="coin-price product-price__value">
            <Icon name="coin" size={28} className="coin-price__icon" />
            <span className="coin-price__value">{formatBRL(product.price)}</span>
          </span>
        </div>

        <dl className="product-meta">
          <div>
            <dt>No catálogo desde</dt>
            <dd>{formatDate(product.created_at)}</dd>
          </div>
          <div>
            <dt>Código</dt>
            <dd>#{product.id}</dd>
          </div>
        </dl>

        {product.is_active && (
          <div className="product-buy">
            <form className="product-buy__form" onSubmit={handleSubmit} noValidate>
              <div className="field product-buy__qty">
                <label htmlFor="product-quantity" className="field__label">
                  Quantidade
                </label>
                <div className="qty-control">
                  <button
                    type="button"
                    className="qty-control__btn"
                    aria-label="Diminuir quantidade"
                    disabled={quantity <= MIN_ITEM_QUANTITY}
                    onClick={() => setQuantity((value) => clampQuantity(value - 1))}
                  >
                    <Icon name="minus" size={18} />
                  </button>
                  <input
                    id="product-quantity"
                    className="input qty-control__input"
                    type="number"
                    inputMode="numeric"
                    min={MIN_ITEM_QUANTITY}
                    max={MAX_ITEM_QUANTITY}
                    step={1}
                    value={quantity}
                    onChange={(event) => handleQuantityInput(event.target.value)}
                    aria-describedby="product-quantity-hint"
                  />
                  <button
                    type="button"
                    className="qty-control__btn"
                    aria-label="Aumentar quantidade"
                    disabled={quantity >= MAX_ITEM_QUANTITY}
                    onClick={() => setQuantity((value) => clampQuantity(value + 1))}
                  >
                    <Icon name="plus" size={18} />
                  </button>
                </div>
                <span id="product-quantity-hint" className="field__hint">
                  Escolha de {MIN_ITEM_QUANTITY} a {MAX_ITEM_QUANTITY} unidades.
                </span>
              </div>

              <button type="submit" className="btn btn--gold btn--lg product-buy__submit">
                <Icon name="cart" size={20} />
                Adicionar ao saco
              </button>
            </form>

            {feedback && (
              <div
                className={`alert ${feedback.tone === 'success' ? 'alert--success' : 'alert--error'}`}
                role={feedback.tone === 'error' ? 'alert' : 'status'}
              >
                <span className="alert__icon" aria-hidden="true">
                  <Icon name={feedback.tone === 'success' ? 'check' : 'alert'} size={20} />
                </span>
                <div className="alert__body">
                  <span className="alert__title">
                    {feedback.tone === 'success' ? 'No saco' : 'Não foi possível adicionar'}
                  </span>
                  <p>{feedback.message}</p>
                  {feedback.tone === 'success' && (
                    <p className="product-buy__feedback-link">
                      <Link to="/carrinho">
                        Ver saco ({count}) e seguir para o pedido
                        <Icon name="arrowRight" size={14} />
                      </Link>
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <Link to="/catalogo" className="link-arrow product-back">
          <Icon name="arrowLeft" size={16} />
          Voltar ao catálogo
        </Link>
      </div>
    </article>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const productId = parseProductId(id);
  const { status, product, error, retry } = useProduct(productId);

  const pageDescription =
    status === 'ready' && product
      ? product.description?.trim() ||
        `Compre ${product.name} no Empório do Mercador por ${formatBRL(product.price)}.`
      : undefined;
  usePageTitle(
    status === 'ready' && product
      ? product.name
      : status === 'not-found'
        ? 'Item não encontrado'
        : 'Produto',
    pageDescription,
  );

  useEffect(() => {
    if (status !== 'ready' || !product) return;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'product-jsonld';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description?.trim() || undefined,
      sku: String(product.id),
      offers: {
        '@type': 'Offer',
        priceCurrency: 'BRL',
        price: product.price.toFixed(2),
        availability: product.is_active
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        url: `${window.location.origin}/produto/${product.id}`,
      },
    });
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [product, status]);

  return (
    <div className="page-shell product-page">
      <div className="container">
        <nav className="breadcrumb" aria-label="Navegação estrutural">
          <Link to="/">Início</Link>
          <span aria-hidden="true">›</span>
          <Link to="/catalogo">Catálogo</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">
            {status === 'ready' && product ? product.name : 'Detalhes do item'}
          </span>
        </nav>

        {status === 'loading' && (
          <div className="product-loading" aria-busy="true">
            <div className="loading-block">
              <PixelLoader label="Carregando item…" />
              <p>Carregando item…</p>
            </div>
            <div className="product-loading__grid" aria-hidden="true">
              <div className="skeleton product-loading__art" />
              <div className="product-loading__info">
                <div className="skeleton product-loading__line product-loading__line--badges" />
                <div className="skeleton product-loading__line product-loading__line--title" />
                <div className="skeleton product-loading__line" />
                <div className="skeleton product-loading__line product-loading__line--short" />
                <div className="skeleton product-loading__price" />
              </div>
            </div>
          </div>
        )}

        {status === 'not-found' && (
          <div className="panel panel--parchment state-panel">
            <span className="state-panel__art" aria-hidden="true">
              <Icon name="package" size={46} />
            </span>
            <h1 className="state-panel__title">Item não encontrado</h1>
            <p className="state-panel__text">
              {productId === null
                ? 'Código de item inválido.'
                : `Não existe item com o código #${productId} no catálogo.`}
            </p>
            <div className="state-panel__actions">
              <Link to="/catalogo" className="btn btn--gold">
                Ver catálogo
              </Link>
              <Link to="/" className="btn btn--wood">
                Voltar ao início
              </Link>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="panel state-panel" role="alert">
            <span className="state-panel__art" aria-hidden="true">
              <Icon name="alert" size={44} />
            </span>
            <h1 className="state-panel__title">Não foi possível abrir este item</h1>
            <p className="state-panel__text">
              {error ?? 'Não foi possível carregar este item. Tente novamente.'}
            </p>
            <div className="state-panel__actions">
              <button type="button" className="btn btn--gold" onClick={retry}>
                Tentar novamente
              </button>
              <Link to="/catalogo" className="btn btn--wood">
                Voltar ao catálogo
              </Link>
            </div>
          </div>
        )}

        {status === 'ready' && product && <ProductDetails key={product.id} product={product} />}
      </div>
    </div>
  );
}
