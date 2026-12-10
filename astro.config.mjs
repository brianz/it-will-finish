// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

// Where the site is served. On GitHub Pages a project site lives at https://<owner>.github.io/<repo>/,
// so the build needs that sub-path as its base. GitHub Actions sets GITHUB_REPOSITORY ("owner/repo"), so the
// deploy workflow needs no settings. SITE_URL and BASE_PATH override it (for a custom domain, use BASE_PATH=/).
// Locally neither is set, and the site is served from the root as before.
const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? '').split('/');
const userSite = repo && repo.toLowerCase() === `${owner?.toLowerCase()}.github.io`;
const site = process.env.SITE_URL ?? (owner ? `https://${owner.toLowerCase()}.github.io` : undefined);
const base = process.env.BASE_PATH ?? (repo && !userSite ? `/${repo}` : '/');

// Static single-page site. Every interactive part is a Svelte 5 island.
export default defineConfig({
  site,
  base,
  integrations: [svelte()],
});
