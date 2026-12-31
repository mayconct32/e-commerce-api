import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../api/types';
import { formatBRL } from '../../utils/format';
import {
  REFERENCE_ITEMS,
  REFERENCE_RARITY_LABEL,
  ReferenceItemSprite,
  findReferenceItem,
  type ReferenceItemId,
} from '../art/ReferenceItemSprite';
import { Icon } from '../ui/Icon';

function ChestIcon({ open }: { open: boolean }) {
  return (
    <img
      className={`vault-chest${open ? ' vault-chest--open' : ''}`}
      src={open ? '/terraria/ui/chest-gold.png' : '/terraria/ui/chest.png'}
      alt=""
      loading="lazy"
      decoding="async"
      width={44}
      height={38}
      draggable={false}
      aria-hidden="true"
    />
  );
}

interface ReferenceInventoryProps {
  products?: Product[];
}

export function ReferenceInventory({ products = [] }: ReferenceInventoryProps) {
  const [selectedId, setSelectedId] = useState<ReferenceItemId>('nightsEdge');
  const [chestOpen, setChestOpen] = useState(true);
  const gridId = useId();
  const selected = REFERENCE_ITEMS.find((item) => item.id === selectedId) ?? REFERENCE_ITEMS[0]!;

  const productByReference = useMemo(() => {
    const map = new Map<ReferenceItemId, Product>();
    for (const product of products) {
      if (!product.is_active) continue;
      const reference = findReferenceItem(product.name);
      if (reference) map.set(reference.id, product);
    }
    return map;
  }, [products]);

  const selectedProduct = productByReference.get(selected.id);

  return (
    <div className="reference-vault">
      <div className="reference-vault__bar">
        <button
          type="button"
          className="reference-vault__toggle"
          aria-expanded={chestOpen}
          aria-controls={gridId}
          onClick={() => setChestOpen((current) => !current)}
        >
          <ChestIcon open={chestOpen} />
          <span>
            <strong>{chestOpen ? 'Fechar o baú de relíquias' : 'Abrir o baú de relíquias'}</strong>
            <span className="reference-vault__count">{REFERENCE_ITEMS.length} itens</span>
          </span>
        </button>
      </div>

      <div id={gridId} className="reference-vault__content" hidden={!chestOpen}>
        {chestOpen && (
          <>
            <div className="reference-grid" role="group" aria-label="Itens do catálogo no baú">
              {REFERENCE_ITEMS.map((item, index) => {
                const active = item.id === selected.id;
                const product = productByReference.get(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`reference-slot reference-slot--${item.rarity}${
                      active ? ' reference-slot--selected' : ''
                    }`}
                    aria-pressed={active}
                    aria-label={`Examinar ${item.name} (${item.originalName})`}
                    data-col7={index % 7}
                    data-col5={index % 5}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <span className="reference-slot__num" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <ReferenceItemSprite id={item.id} className="reference-slot__art" />
                    <span className="reference-slot__tooltip" aria-hidden="true">
                      <strong>{item.name}</strong>
                      <span>
                        {product ? formatBRL(product.price) : item.originalName}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <aside
              className={`reference-inspector reference-inspector--${selected.rarity}`}
              aria-live="polite"
              aria-label="Item selecionado"
            >
              <div className="reference-inspector__frame">
                <span className="reference-inspector__rarity">
                  {REFERENCE_RARITY_LABEL[selected.rarity]}
                </span>
                <ReferenceItemSprite id={selected.id} className="reference-inspector__art" />
              </div>
              <div className="reference-inspector__text">
                <h3>{selected.name}</h3>
                <p className="reference-inspector__original">{selected.originalName}</p>
                <p className="reference-inspector__kind">{selected.kind}</p>
                <p className="reference-inspector__description">{selected.description}</p>
                {selectedProduct && (
                  <div className="reference-inspector__buy">
                    <span className="coin-price reference-inspector__price">
                      <Icon name="coin" size={16} className="coin-price__icon" />
                      <span className="coin-price__value">
                        {formatBRL(selectedProduct.price)}
                      </span>
                    </span>
                    <Link
                      to={`/produto/${selectedProduct.id}`}
                      className="btn btn--gold btn--sm"
                    >
                      Ver item
                      <Icon name="arrowRight" size={15} />
                    </Link>
                  </div>
                )}
              </div>
            </aside>
          </>
        )}
      </div>
    </div>
  );
}
