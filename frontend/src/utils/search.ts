/** Normaliza texto para busca local: minúsculas e sem acentos. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Busca local por todos os termos digitados, em qualquer ordem.
 * A API de produtos não possui busca textual; isto roda apenas no navegador.
 */
export function matchesQuery(haystack: string, query: string): boolean {
  const terms = normalizeText(query)
    .split(/\s+/)
    .filter((term) => term.length > 0);
  if (terms.length === 0) return true;
  const normalizedHaystack = normalizeText(haystack);
  return terms.every((term) => normalizedHaystack.includes(term));
}
