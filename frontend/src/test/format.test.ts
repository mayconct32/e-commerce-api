import { describe, expect, it } from 'vitest';
import {
  formatBRL,
  formatCents,
  formatDate,
  formatDateTime,
  parsePriceInput,
  pluralize,
  toCents,
} from '../utils/format';

describe('utilitários de formatação', () => {
  it('formata reais e centavos em pt-BR', () => {
    expect(formatBRL(19.9)).toMatch(/R\$\s19,90/);
    expect(formatCents(1990)).toMatch(/R\$\s19,90/);
    expect(formatBRL(Number.NaN)).toMatch(/R\$\s0,00/);
    expect(toCents(19.9)).toBe(1990);
  });

  it('lê preços digitados em formato brasileiro ou simples', () => {
    expect(parsePriceInput('19,90')).toBe(19.9);
    expect(parsePriceInput('R$ 1.234,56')).toBe(1234.56);
    expect(parsePriceInput('1.234')).toBe(1234);
    expect(parsePriceInput('12.50')).toBe(12.5);
    expect(parsePriceInput('0,01')).toBe(0.01);
  });

  it('rejeita preços inválidos', () => {
    expect(parsePriceInput('')).toBeNull();
    expect(parsePriceInput('abc')).toBeNull();
    expect(parsePriceInput('-10')).toBeNull();
    expect(parsePriceInput('1,2,3')).toBeNull();
    expect(parsePriceInput('R$')).toBeNull();
  });

  it('formata datas e plurais com fallback seguro', () => {
    expect(formatDate('data-invalida')).toBe('Data indisponível');
    expect(formatDateTime('data-invalida')).toBe('Data indisponível');
    expect(formatDate('2026-01-10T12:00:00Z')).toMatch(/2026/);
    expect(pluralize(1, 'item', 'itens')).toBe('item');
    expect(pluralize(2, 'item', 'itens')).toBe('itens');
    expect(pluralize(0, 'item', 'itens')).toBe('itens');
  });
});
