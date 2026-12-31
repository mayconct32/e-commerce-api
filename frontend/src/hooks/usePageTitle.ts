import { useEffect } from 'react';

export const DEFAULT_PAGE_TITLE = 'Empório do Mercador · Catálogo de Terraria';
export const DEFAULT_PAGE_DESCRIPTION =
  'Itens, equipamentos e suprimentos em uma loja com identidade visual e trilha sonora de Terraria. Pagamento seguro via Stripe.';

function setMeta(attribute: 'name' | 'property', key: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function setCanonical(href: string): void {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!element) {
    element = document.createElement('link');
    element.rel = 'canonical';
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
}

/** Atualiza título, descrição, Open Graph, Twitter Card e URL canônica da rota atual. */
export function usePageTitle(title?: string, description?: string): void {
  useEffect(() => {
    const fullTitle = title ? `${title} · Empório do Mercador` : DEFAULT_PAGE_TITLE;
    const fullDescription = description?.trim() || DEFAULT_PAGE_DESCRIPTION;
    document.title = fullTitle;

    setMeta('name', 'description', fullDescription);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', fullDescription);
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', fullDescription);

    const origin = window.location.origin;
    const canonical = `${origin}${window.location.pathname}`;
    const image = `${origin}/og-cover.jpg`;
    setCanonical(canonical);
    setMeta('property', 'og:url', canonical);
    setMeta('property', 'og:image', image);
    setMeta('name', 'twitter:image', image);
  }, [title, description]);
}
