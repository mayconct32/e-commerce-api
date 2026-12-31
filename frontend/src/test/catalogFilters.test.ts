import { describe, expect, it } from 'vitest';
import {
  matchesCatalogFilters,
  parsePriceBandFilter,
  parseRarityFilter,
} from '../utils/catalogFilters';
import { makeProduct } from './fixtures';

describe('filtros do catálogo', () => {
  it('valida parâmetros de faixa e raridade', () => {
    expect(parsePriceBandFilter('gold')).toBe('gold');
    expect(parsePriceBandFilter('invalid')).toBeNull();
    expect(parseRarityFilter('legendary')).toBe('legendary');
    expect(parseRarityFilter(null)).toBeNull();
  });

  it('combina faixa de preço e raridade do item de referência', () => {
    const cheap = makeProduct({ id: 1, name: 'Poção de Cura', price: 30 });
    const expensive = makeProduct({ id: 2, name: 'Zênite', price: 2500 });

    expect(matchesCatalogFilters(cheap, 'copper', null)).toBe(true);
    expect(matchesCatalogFilters(cheap, 'gold', null)).toBe(false);
    expect(matchesCatalogFilters(expensive, 'gold', 'legendary')).toBe(true);
    expect(matchesCatalogFilters(expensive, 'gold', 'common')).toBe(false);
    expect(matchesCatalogFilters(cheap, null, 'legendary')).toBe(false);
    expect(matchesCatalogFilters(cheap, null, null)).toBe(true);
  });
});
