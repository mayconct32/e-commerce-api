import { describe, expect, it } from 'vitest';
import {
  firstName,
  isValidEmail,
  normalizeEmail,
  validateEmail,
  validateFullName,
  validatePassword,
} from '../utils/validation';
import {
  buildLoginUrl,
  buildRegisterUrl,
  getSafeRedirect,
} from '../utils/redirect';

describe('validação de formulários', () => {
  it('valida nome completo conforme o contrato (3 a 100 caracteres)', () => {
    expect(validateFullName('')).toBe('Informe seu nome completo.');
    expect(validateFullName('  ab  ')).toContain('pelo menos 3');
    expect(validateFullName('a'.repeat(101))).toContain('no máximo 100');
    expect(validateFullName('  Ana Lima  ')).toBeNull();
  });

  it('valida e-mail e senha', () => {
    expect(validateEmail('')).toBe('Informe seu e-mail.');
    expect(validateEmail('sem-arroba')).toBe('Informe um e-mail válido.');
    expect(validateEmail('ana@exemplo.com')).toBeNull();
    expect(isValidEmail('ana@exemplo.com')).toBe(true);
    expect(isValidEmail('ana@exemplo')).toBe(false);
    expect(normalizeEmail('  ana@exemplo.com ')).toBe('ana@exemplo.com');

    expect(validatePassword('')).toBe('Informe uma senha.');
    expect(validatePassword('1234567')).toContain('pelo menos 8');
    expect(validatePassword('a'.repeat(65))).toContain('no máximo 64');
    expect(validatePassword('12345678')).toBeNull();
  });

  it('extrai o primeiro nome para saudações', () => {
    expect(firstName('  Ana Maria Lima ')).toBe('Ana');
    expect(firstName('Mercador')).toBe('Mercador');
  });
});

describe('redirecionamentos seguros', () => {
  it('aceita apenas caminhos internos', () => {
    expect(getSafeRedirect('/checkout')).toBe('/checkout');
    expect(getSafeRedirect('/pedidos/1?origem=login')).toBe('/pedidos/1?origem=login');
    expect(getSafeRedirect(null)).toBe('/');
    expect(getSafeRedirect('//evil.example')).toBe('/');
    expect(getSafeRedirect('https://evil.example')).toBe('/');
    expect(getSafeRedirect('/\\evil')).toBe('/');
    expect(getSafeRedirect('/ok\nquebrado')).toBe('/');
    expect(getSafeRedirect('relativo')).toBe('/');
    expect(getSafeRedirect('   ', '/catalogo')).toBe('/catalogo');
    expect(getSafeRedirect('/%2f%2fevil.example')).toBe('/');
    expect(getSafeRedirect('/%5cevil.example')).toBe('/');
    expect(getSafeRedirect('/%252f%252fevil.example')).toBe('/');
    expect(getSafeRedirect('/..//evil.example')).toBe('/');
    expect(getSafeRedirect('/checkout/../conta')).toBe('/');
    expect(getSafeRedirect('/ok\u007fquebrado')).toBe('/');
    expect(getSafeRedirect('/%0d%0aLocation:https://evil.example')).toBe('/');
  });

  it('monta URLs de login e cadastro preservando o destino', () => {
    expect(buildLoginUrl('/carrinho')).toBe('/login?redirect=%2Fcarrinho');
    expect(buildRegisterUrl('/checkout?x=1')).toBe(
      '/cadastro?redirect=%2Fcheckout%3Fx%3D1',
    );
    expect(buildLoginUrl('https://fora.example')).toBe('/login?redirect=%2F');
  });
});
