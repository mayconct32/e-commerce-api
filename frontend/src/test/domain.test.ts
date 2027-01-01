import { describe, expect, it } from 'vitest';
import { makeOrder, makeProduct, makeToken } from './fixtures';
import { parseCatalogSort, sortProducts } from '../utils/catalogSort';
import { getTokenExpiry, isUsableAccessToken } from '../utils/jwt';
import {
  isOrderAwaitingPayment,
  isPaymentConfirmed,
  orderStatusDisplay,
  paymentStatusDisplay,
} from '../utils/orderStatus';
import { getPriceBand } from '../utils/priceBand';
import { pickSprite } from '../utils/productSprite';
import { matchesQuery, normalizeText } from '../utils/search';

describe('busca e ordenação locais do catálogo', () => {
  it('normaliza acentos e exige todos os termos em qualquer ordem', () => {
    expect(normalizeText('Poção Mágica')).toBe('pocao magica');
    expect(matchesQuery('Poção Mágica de Cura', 'cura pocao')).toBe(true);
    expect(matchesQuery('Poção Mágica de Cura', 'magica azul')).toBe(false);
    expect(matchesQuery('Poção Mágica de Cura', '   ')).toBe(true);
  });

  it('ordena por nome, preço e recentes sem alterar a lista original', () => {
    const items = [
      makeProduct({ id: 1, name: 'Zebra', price: 50, created_at: '2026-01-01T00:00:00Z' }),
      makeProduct({ id: 2, name: 'Água', price: 20, created_at: '2026-03-01T00:00:00Z' }),
      makeProduct({ id: 3, name: 'Espada', price: 50, created_at: '2026-02-01T00:00:00Z' }),
    ];
    expect(sortProducts(items, 'nome').map((p) => p.name)).toEqual(['Água', 'Espada', 'Zebra']);
    expect(sortProducts(items, 'menor-preco').map((p) => p.id)).toEqual([2, 3, 1]);
    expect(sortProducts(items, 'maior-preco').map((p) => p.id)).toEqual([3, 1, 2]);
    expect(sortProducts(items, 'recentes').map((p) => p.id)).toEqual([2, 3, 1]);
    expect(sortProducts(items, 'padrao').map((p) => p.id)).toEqual([1, 2, 3]);
    expect(items.map((p) => p.id)).toEqual([1, 2, 3]);
  });

  it('interpreta o parâmetro de ordenação com fallback seguro', () => {
    expect(parseCatalogSort('menor-preco')).toBe('menor-preco');
    expect(parseCatalogSort('recentes')).toBe('recentes');
    expect(parseCatalogSort('invalido')).toBe('padrao');
    expect(parseCatalogSort(null)).toBe('padrao');
  });
});

describe('faixas visuais de preço', () => {
  it('deriva a faixa apenas do preço, com limites inclusivos corretos', () => {
    expect(getPriceBand(0)).toMatchObject({ key: 'copper', label: 'Cobre' });
    expect(getPriceBand(100)).toMatchObject({ key: 'copper' });
    expect(getPriceBand(100.01)).toMatchObject({ key: 'silver', label: 'Prata' });
    expect(getPriceBand(1000)).toMatchObject({ key: 'silver' });
    expect(getPriceBand(1000.01)).toMatchObject({ key: 'gold', label: 'Ouro' });
  });
});

describe('estados de pedido e pagamento', () => {
  it('traduz estados conhecidos e preserva valores desconhecidos', () => {
    expect(orderStatusDisplay('PENDING')).toMatchObject({
      label: 'Pedido pendente',
      tone: 'badge--pending',
    });
    expect(orderStatusDisplay('CONFIRMED')).toMatchObject({
      label: 'Pedido confirmado',
      tone: 'badge--confirmed',
    });
    expect(orderStatusDisplay('CANCELLED')).toMatchObject({
      label: 'Pedido cancelado',
      tone: 'badge--cancelled',
    });
    expect(orderStatusDisplay('BACKORDER')).toMatchObject({
      label: 'BACKORDER',
      tone: 'badge--neutral',
    });
    expect(orderStatusDisplay('')).toMatchObject({ label: 'Estado desconhecido' });
    expect(paymentStatusDisplay('PENDING').label).toBe('Pagamento pendente');
    expect(paymentStatusDisplay('PAID').tone).toBe('badge--paid');
    expect(paymentStatusDisplay('FAILED').label).toBe('Pagamento não concluído');
  });

  it('identifica quando o pedido ainda aceita pagamento', () => {
    expect(isOrderAwaitingPayment(makeOrder({ status: 'PENDING', payment_status: 'PENDING' }))).toBe(true);
    expect(isOrderAwaitingPayment(makeOrder({ status: 'PENDING', payment_status: 'FAILED' }))).toBe(true);
    expect(isOrderAwaitingPayment(makeOrder({ status: 'PENDING', payment_status: 'PAID' }))).toBe(false);
    expect(isOrderAwaitingPayment(makeOrder({ status: 'CONFIRMED', payment_status: 'PAID' }))).toBe(false);
    expect(isOrderAwaitingPayment(makeOrder({ status: 'CANCELLED', payment_status: 'PENDING' }))).toBe(false);
    expect(isPaymentConfirmed(makeOrder({ payment_status: 'PAID' }))).toBe(true);
    expect(isPaymentConfirmed(makeOrder({ payment_status: 'PENDING' }))).toBe(false);
  });
});

describe('leitura do exp do JWT', () => {
  it('decodifica exp em milissegundos e rejeita tokens malformados', () => {
    const before = Date.now();
    const token = makeToken(120);
    const expiry = getTokenExpiry(token);
    expect(expiry).not.toBeNull();
    expect(expiry! - before).toBeGreaterThan(100_000);
    expect(expiry! - before).toBeLessThanOrEqual(121_000);
    expect(getTokenExpiry('sem-pontos')).toBeNull();
    expect(getTokenExpiry('a.b.c')).toBeNull();
    expect(getTokenExpiry('a.!!!.c')).toBeNull();
  });

  it('só aceita JWT bem formado e ainda dentro da validade', () => {
    expect(isUsableAccessToken(makeToken(120))).toBe(true);
    expect(isUsableAccessToken(makeToken(-1))).toBe(false);
    expect(isUsableAccessToken('novo-token')).toBe(false);
    expect(isUsableAccessToken('a.b.c')).toBe(false);
    expect(isUsableAccessToken(`${makeToken(120)} `)).toBe(false);
    expect(isUsableAccessToken('')).toBe(false);
  });
});

describe('illustrações dos produtos', () => {
  it('prioriza palavras-chave específicas e diferencia itens parecidos', () => {
    expect(pickSprite({ id: 1, name: 'batata doce' })).toBe('produce');
    expect(pickSprite({ id: 2, name: 'Machado de Cobre' })).toBe('axe');
    expect(pickSprite({ id: 3, name: 'Poção de Musgo' })).toBe('potion');
    expect(pickSprite({ id: 4, name: 'Arco de Caçador' })).toBe('bow');
    expect(pickSprite({ id: 5, name: 'Lanterna de Minério' })).toBe('lantern');
    expect(pickSprite({ id: 6, name: 'Armadura de Pedra' })).toBe('helmet');
    expect(pickSprite({ id: 7, name: 'Cajado do Ermitão' })).toBe('staff');
    expect(pickSprite({ id: 8, name: 'Flecha de Caça' })).toBe('arrow');
  });
});
