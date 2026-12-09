// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

// Static single-page site. Every interactive part is a Svelte 5 island.
export default defineConfig({
  integrations: [svelte()],
});
