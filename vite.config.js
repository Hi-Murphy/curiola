import { defineConfig } from 'vite';

export default defineConfig({
  base: '/curiola/',
  appType: 'mpa',
  build: {
    manifest: true,
    rolldownOptions: { input: 'src/main.js' },
  },
  test: {
    include: ['tests/unit/**/*.test.js'],
    environment: 'node',
  },
});
