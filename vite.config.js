import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { host: true },
  test: { include: ['src/**/*.test.js', 'server/**/*.test.js'] },
});
