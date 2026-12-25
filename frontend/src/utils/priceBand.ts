export type PriceBandKey = 'copper' | 'silver' | 'gold';

export interface PriceBand {
  key: PriceBandKey;
  label: string;
  description: string;
}

/**
 * Faixa visual derivada exclusivamente do preço do produto.
 * Não representa raridade, estoque ou atributo vindo da API.
 */
export function getPriceBand(price: number): PriceBand {
  if (price > 1000) {
    return {
      key: 'gold',
      label: 'Ouro',
      description: 'Faixa de preço alta (acima de R$ 1.000,00).',
    };
  }
  if (price > 100) {
    return {
      key: 'silver',
      label: 'Prata',
      description: 'Faixa de preço intermediária (acima de R$ 100,00 até R$ 1.000,00).',
    };
  }
  return {
    key: 'copper',
    label: 'Cobre',
    description: 'Faixa de preço inicial (até R$ 100,00).',
  };
}
