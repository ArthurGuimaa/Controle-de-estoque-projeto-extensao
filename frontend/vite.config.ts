import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // em desenvolvimento, as chamadas para /api vão para o back-end
    proxy: { '/api': 'http://localhost:3333' },
  },
  test: {
    // .test.ts para regras e utilitários; .test.tsx para componentes (rodam no jsdom)
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/testes/setup.ts'],
  },
});
