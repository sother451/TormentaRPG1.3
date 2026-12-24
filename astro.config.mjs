import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://sother451.github.io',
  base: '/TormentaRPG1.3',
  trailingSlash: 'always',
  redirects: {
    // Endereço antigo, já publicado com o nome errado.
    '/racas/lefeu': '/TormentaRPG1.3/racas/lefou/',
    // Virou classe da comunidade.
    '/classes/herdeiro-draconico': '/TormentaRPG1.3/classes/comunidade/?id=herdeiro-draconico'
  }
});
