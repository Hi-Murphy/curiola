import { defineConfig } from 'vite';
import { curiolaPages } from './vite/pages-plugin.js';

export default defineConfig({
  base: '/curiola/',
  appType: 'mpa',
  plugins: [curiolaPages()],
  build: {
    manifest: true,
    rolldownOptions: { input: 'src/main.js' },
  },
  test: {
    include: ['tests/unit/**/*.test.js'],
    environment: 'node',
  },
});
