import type { SpriteName } from '../../utils/productSprite';
import { pickSprite } from '../../utils/productSprite';
import { findReferenceItem, REFERENCE_SPRITES } from './ReferenceItemSprite';

/** Sprites oficiais de itens de Terraria usados como arte ilustrativa do catálogo. */
const PRODUCT_SPRITES: Record<SpriteName, string> = {
  sword: '/terraria/items/copper-broadsword.png',
  shield: '/terraria/items/ankh-shield.png',
  potion: '/terraria/items/healing-potion.png',
  chest: '/terraria/ui/chest-gold.png',
  pickaxe: '/terraria/items/iron-pickaxe.png',
  axe: '/terraria/items/copper-axe.png',
  lantern: '/terraria/ui/torch.png',
  arrow: '/terraria/items/wooden-arrow.png',
  gem: '/terraria/items/diamond.png',
  bow: '/terraria/items/wooden-bow.png',
  helmet: '/terraria/items/iron-helmet.png',
  staff: '/terraria/items/wand-of-sparking.png',
  book: '/terraria/items/book.png',
  boots: '/terraria/items/hermes-boots.png',
  produce: '/terraria/items/apple.png',
  ring: '/terraria/items/band-of-regeneration.png',
};

interface ProductArtProps {
  product: { id: number; name: string };
  className?: string;
}

export function ProductArt({ product, className }: ProductArtProps) {
  const reference = findReferenceItem(product.name);
  if (reference) {
    return (
      <span
        className={`product-art product-art--reference product-art--${reference.id}${className ? ` ${className}` : ''}`}
        data-sprite="reference"
        data-reference={reference.id}
        aria-hidden="true"
      >
        <img loading="lazy" decoding="async" src={REFERENCE_SPRITES[reference.id]} alt="" draggable={false} />
      </span>
    );
  }

  const sprite = pickSprite(product);
  return (
    <span
      className={`product-art product-art--${sprite}${className ? ` ${className}` : ''}`}
      data-sprite={sprite}
      aria-hidden="true"
    >
      <img loading="lazy" decoding="async" src={PRODUCT_SPRITES[sprite]} alt="" draggable={false} />
    </span>
  );
}
