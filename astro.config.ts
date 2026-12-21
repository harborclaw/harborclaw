import { defineConfig } from 'astro/config';
import { defaultLocale, enabledLocales, SITE_URL } from './src/config/site';
import cloudflareFiles from './integrations/cloudflare-files';

export default defineConfig({
  site: SITE_URL,
  output: 'static', // no adapter: deployed as Cloudflare Workers Static Assets
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  i18n: {
    defaultLocale,
    locales: [...enabledLocales],
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
  // `/` is a real 301 via public `_redirects` (written by the integration); this is only the no-JS fallback page.
  redirects: { '/': '/en/' },
  integrations: [cloudflareFiles()],
  devToolbar: { enabled: false },
});
