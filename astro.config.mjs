// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

// Where the site is served. The deploy workflow passes SITE_URL and BASE_PATH from the repo's Pages settings:
// with a custom domain the site is at its root (BASE_PATH=/); without one it's a project site under /<repo>/.
// If they're missing on GitHub Actions, GITHUB_REPOSITORY ("owner/repo") gives the project-site default.
// Locally none of these is set, and the site is served from the root.
const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? '').split('/');
const userSite = repo && repo.toLowerCase() === `${owner?.toLowerCase()}.github.io`;
const site = process.env.SITE_URL || (owner ? `https://${owner.toLowerCase()}.github.io` : undefined);
const base = process.env.BASE_PATH || (repo && !userSite ? `/${repo}` : '/');

// Static single-page site. Every interactive part is a Svelte 5 island.
export default defineConfig({
  site,
  base,
  integrations: [svelte()],
});
