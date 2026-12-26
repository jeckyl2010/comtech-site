import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://comtechconsulting.dk',
  output: 'static',
  trailingSlash: 'always',
  integrations: [sitemap()],
  vite: {
    plugins: [{
      // In development Astro lets browsers keep pictures for a year, under an address that stays the same when
      // the picture changes. The published site is not affected: there each new picture gets a new address.
      name: 'fresh-pictures',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.startsWith('/_image')) {
            const set = res.setHeader.bind(res);
            res.setHeader = (name, value) => set(name, name.toLowerCase() === 'cache-control' ? 'no-cache' : value);
            const head = res.writeHead.bind(res);
            res.writeHead = (status, ...rest) => { const h = rest.at(-1); if (h && typeof h === 'object' && !Array.isArray(h)) for (const k of Object.keys(h)) if (k.toLowerCase() === 'cache-control') h[k] = 'no-cache'; return head(status, ...rest); };
          }
          next();
        });
      },
    }],
  },
});
