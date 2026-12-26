import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { fillPage } from './src/site/pages';

const CITY = 'public/city';

const fingerprint = (path: string): string =>
  createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 10);

/** See src/core/city-files.ts. */
const cityHashes = Object.fromEntries(
  readdirSync(CITY, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map(({ parentPath, name }) => {
      const path = `${parentPath}/${name}`.replaceAll('\\', '/');
      return [path.slice(CITY.length + 1), fingerprint(path)];
    }),
);

export default defineConfig({
  // Relative URLs let the same build run from a domain root or any subfolder.
  base: './',
  define: { __CITY_HASHES__: JSON.stringify(cityHashes) },
  plugins: [
    {
      name: 'website-texts',
      transformIndexHtml: {
        // After Vite, which would otherwise look for these files among the sources.
        order: 'post',
        handler: (html) => fillPage(html, (path) => `./${path}?v=${fingerprint(`public/${path}`)}`),
      },
    },
  ],
  build: {
    // The home page, the pages for parents and schools, and the game.
    rolldownOptions: { input: ['index.html', 'rodzice.html', 'szkoly.html', 'graj.html'] },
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
