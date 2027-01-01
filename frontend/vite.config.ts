import { defineConfig, type Plugin } from 'vitest/config';
import { loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { apiOriginForCsp, resolveApiRoot } from './src/utils/apiUrl';

function seoFilesPlugin(): Plugin {
  return {
    name: 'seo-files',
    apply: 'build',
    generateBundle() {
      const site = (process.env.SITE_URL ?? 'http://localhost:5173').replace(/\/+$/, '');
      const routes = ['/', '/catalogo', '/login', '/cadastro'];
      const urls = routes
        .map((route) => `  <url><loc>${site}${route}</loc></url>`)
        .join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /carrinho\nDisallow: /checkout\nDisallow: /conta\nDisallow: /pedidos\n\nSitemap: ${site}/sitemap.xml\n`,
      });
    },
  };
}

function fontPreloadPlugin(): Plugin {
  return {
    name: 'font-preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx.bundle;
        if (!bundle) return html;
        const fonts = Object.keys(bundle)
          .filter((file) => file.endsWith('.woff2'))
          .sort();
        if (fonts.length === 0) return html;
        const tags = fonts
          .map(
            (file) =>
              `    <link rel="preload" as="font" type="font/woff2" href="/${file}" crossorigin />`,
          )
          .join('\n');
        return html.replace('</head>', `${tags}\n  </head>`);
      },
    },
  };
}

function securityHeadersPlugin(csp: string): Plugin {
  return {
    name: 'security-headers',
    apply: 'build',
    transformIndexHtml() {
      const metaPolicy = csp
        .split(';')
        .map((directive) => directive.trim())
        .filter((directive) => directive && !directive.startsWith('frame-ancestors'))
        .join('; ');
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: metaPolicy },
          injectTo: 'head',
        },
      ];
    },
    generateBundle() {
      const headers = [
        '/*',
        `  Content-Security-Policy: ${csp}`,
        '  Referrer-Policy: strict-origin-when-cross-origin',
        '  X-Content-Type-Options: nosniff',
        '  X-Frame-Options: DENY',
        '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()',
        '  Cross-Origin-Opener-Policy: same-origin',
        '  Cross-Origin-Resource-Policy: same-origin',
        '/assets/*',
        '  Cache-Control: public, max-age=31536000, immutable',
        '/terraria/*',
        '  Cache-Control: public, max-age=604800',
        '',
      ].join('\n');
      this.emitFile({ type: 'asset', fileName: '_headers', source: headers });
    },
  };
}

function buildCsp(apiOrigin: string): string {
  const connectSrc = apiOrigin === "'self'" ? "'self'" : `'self' ${apiOrigin}`;
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "media-src 'self'",
    `connect-src ${connectSrc}`,
    "manifest-src 'self'",
  ].join('; ');
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiEnv = process.env.VITE_API_URL ?? env.VITE_API_URL;
  resolveApiRoot(apiEnv);
  const csp = buildCsp(apiOriginForCsp(apiEnv));

  return {
    plugins: [react(), seoFilesPlugin(), securityHeadersPlugin(csp), fontPreloadPlugin()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('react-router')) return 'router';
            if (id.includes('react')) return 'react';
            return 'vendor';
          },
        },
      },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: 'http://localhost:8000',
          changeOrigin: true,
        },
      },
    },
    preview: {
      port: 4173,
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: true,
      restoreMocks: true,
    },
  };
});
