import { memo, useId, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../api/types';
import { formatBRL } from '../../utils/format';
import { getPriceBand } from '../../utils/priceBand';
import { Icon } from '../ui/Icon';
import { ProductArt } from '../art/ProductArt';

interface ProductCardProps {
  product: Product;
  className?: string;
}

export const ProductCard = memo(function ProductCard({ product, className }: ProductCardProps) {
  const band = getPriceBand(product.price);
  const rawId = useId();
  const descriptionId = `product-desc-${product.id}-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const description = product.description?.trim() || 'O mercador ainda não descreveu este item.';
  const [tooltipDismissed, setTooltipDismissed] = useState(false);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') setTooltipDismissed(true);
  }

  return (
    <article
      className={`item-slot band--${band.key}${tooltipDismissed ? ' item-slot--tooltip-dismissed' : ''}${className ? ` ${className}` : ''}`}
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

      <span id={descriptionId} className="sr-only">
        {description}
      </span>

      <div className="item-tooltip" aria-hidden="true">
        <p className="item-tooltip__name">{product.name}</p>
        <div className="item-tooltip__meta">
          <span className={`band-chip band--${band.key}`}>{band.label}</span>
          <span className="item-tooltip__price">{formatBRL(product.price)}</span>
        </div>
        <p className="item-tooltip__desc">{description}</p>
        <p className="item-tooltip__hint">
          Clique para inspecionar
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
