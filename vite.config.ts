import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative URLs let the same build run from a domain root or any subfolder.
  base: './',
  build: {
    // Phaser alone is larger than Vite's default 500 kB warning limit.
    chunkSizeWarningLimit: 1600,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      // Reading and writing files needs a real browser, so save-file.ts is covered by tests/e2e.
      include: ['src/core/**/*.ts', 'src/storage/save-store.ts'],
      thresholds: { statements: 95, branches: 90, functions: 95, lines: 95 },
    },
  },
});
