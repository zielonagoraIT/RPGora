import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const CITY = 'public/city';

/** See src/core/city-files.ts. */
const cityHashes = Object.fromEntries(
  readdirSync(CITY, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map(({ parentPath, name }) => {
      const path = `${parentPath}/${name}`.replaceAll('\\', '/');
      const hash = createHash('sha256').update(readFileSync(path)).digest('hex');
      return [path.slice(CITY.length + 1), hash.slice(0, 10)];
    }),
);

export default defineConfig({
  // Relative URLs let the same build run from a domain root or any subfolder.
  base: './',
  define: { __CITY_HASHES__: JSON.stringify(cityHashes) },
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
