import { memo, useId, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../api/types';
import { formatBRL } from '../../utils/format';
import { getPriceBand } from '../../utils/priceBand';
import { Icon } from '../ui/Icon';
import { ProductArt } from '../art/ProductArt';
import {
  findReferenceItem,
  REFERENCE_RARITY_LABEL,
} from '../art/ReferenceItemSprite';
import '../../styles/product.css';

interface ProductCardProps {
  product: Product;
  className?: string;
  onAdd?: (product: Product) => void;
}

export const ProductCard = memo(function ProductCard({ product, className, onAdd }: ProductCardProps) {
  const band = getPriceBand(product.price);
  const reference = findReferenceItem(product.name);
  const rawId = useId();
  const descriptionId = `product-desc-${product.id}-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const description = product.description?.trim() || 'Sem descrição.';
  const [tooltipDismissed, setTooltipDismissed] = useState(false);
  const [burst, setBurst] = useState(0);

  function handleQuickAdd() {
    if (!onAdd) return;
    onAdd(product);
    setBurst((value) => value + 1);
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') setTooltipDismissed(true);
  }

  return (
    <article
      className={`item-slot band--${band.key}${
        reference ? ` rarity--${reference.rarity}` : ''
      }${tooltipDismissed ? ' item-slot--tooltip-dismissed' : ''}${onAdd ? ' item-slot--with-add' : ''}${className ? ` ${className}` : ''}`}
      data-reference={reference?.id}
      onKeyDown={handleKeyDown}
      onMouseLeave={() => setTooltipDismissed(false)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setTooltipDismissed(false);
        }
      }}
    >
      <Link
        to={`/produto/${product.id}`}
        className="item-slot__link"
        aria-describedby={descriptionId}
      >
        <span className="item-slot__card">
          <span className="item-slot__art">
            <ProductArt product={product} />
          </span>
          <span className="item-slot__body">
            <span className="item-slot__name">{product.name}</span>
            <span className="coin-price item-slot__price">
              <Icon name="coin" size={16} className="coin-price__icon" />
              <span className="coin-price__value">{formatBRL(product.price)}</span>
            </span>
            <span className="item-slot__desc-inline">{description}</span>
          </span>
        </span>
      </Link>

      {onAdd && (
        <button
          type="button"
          className="item-slot__quick-add"
          aria-label={`Adicionar ${product.name} ao saco`}
          onClick={handleQuickAdd}
        >
          <Icon name="plus" size={14} />
          <span>Adicionar</span>
        </button>
      )}

      {onAdd && burst > 0 && (
        <span className="item-slot__burst" key={burst} aria-hidden="true">
          <span className="item-slot__burst-gain">+1</span>
          <span className="item-slot__burst-coin" />
          <span className="item-slot__burst-coin" />
          <span className="item-slot__burst-coin" />
          <span className="item-slot__burst-coin" />
          <span className="item-slot__burst-coin" />
        </span>
      )}

      <span id={descriptionId} className="sr-only">
        {description}
      </span>

      <div className="item-tooltip" aria-hidden="true">
        <p className="item-tooltip__name">{product.name}</p>
        <div className="item-tooltip__meta">
          {reference ? (
            <span className={`rarity-chip rarity-chip--${reference.rarity}`}>
              {REFERENCE_RARITY_LABEL[reference.rarity]}
            </span>
          ) : (
            <span className={`band-chip band--${band.key}`}>{band.label}</span>
          )}
          <span className="item-tooltip__price">{formatBRL(product.price)}</span>
        </div>
        {reference && (
          <p className="item-tooltip__kind">
            {reference.kind} · {reference.originalName}
          </p>
        )}
        <p className="item-tooltip__desc">{description}</p>
        <p className="item-tooltip__hint">
          Ver item
          <Icon name="chevronRight" size={12} />
        </p>
      </div>
    </article>
  );
});

export function ProductCardSkeleton() {
  return (
    <div className="item-slot item-slot--skeleton" aria-hidden="true">
      <div className="item-slot__card item-slot__card--skeleton">
        <div className="skeleton item-slot__art-skeleton" />
        <div className="item-slot__body">
          <div className="skeleton item-slot__skeleton-line item-slot__skeleton-line--title" />
          <div className="skeleton item-slot__skeleton-line item-slot__skeleton-line--price" />
        </div>
      </div>
    </div>
  );
}
