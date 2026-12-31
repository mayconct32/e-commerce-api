import type { Product } from '../api/types';
import {
  findReferenceItem,
  REFERENCE_RARITY_LABEL,
  type ReferenceRarity,
} from '../components/art/ReferenceItemSprite';
import { getPriceBand, type PriceBandKey } from './priceBand';

export const PRICE_BAND_FILTERS: ReadonlyArray<{ value: PriceBandKey; label: string }> = [
  { value: 'copper', label: 'Cobre' },
  { value: 'silver', label: 'Prata' },
  { value: 'gold', label: 'Ouro' },
];

export const RARITY_FILTERS: ReadonlyArray<{ value: ReferenceRarity; label: string }> = (
  ['common', 'uncommon', 'rare', 'epic', 'legendary'] as ReferenceRarity[]
).map((value) => ({ value, label: REFERENCE_RARITY_LABEL[value] }));

export function parsePriceBandFilter(value: string | null): PriceBandKey | null {
  if (value === 'copper' || value === 'silver' || value === 'gold') return value;
  return null;
}

export function parseRarityFilter(value: string | null): ReferenceRarity | null {
  if (
    value === 'common' ||
    value === 'uncommon' ||
    value === 'rare' ||
    value === 'epic' ||
    value === 'legendary'
  ) {
    return value;
  }
  return null;
}

export function matchesCatalogFilters(
  product: Product,
  band: PriceBandKey | null,
  rarity: ReferenceRarity | null,
): boolean {
  if (band && getPriceBand(product.price).key !== band) return false;
  if (rarity) {
    const reference = findReferenceItem(product.name);
    if (!reference || reference.rarity !== rarity) return false;
  }
  return true;
}
