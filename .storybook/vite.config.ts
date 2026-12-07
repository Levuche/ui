import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // A story draws blocks to a string (Pages/With no script): found ahead,
  // so the first test run isn't reloaded half-way to bundle it.
  optimizeDeps: { include: ['react-dom/server'] },
  plugins: [react(), tailwindcss()],
});
