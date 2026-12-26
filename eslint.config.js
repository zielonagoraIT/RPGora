import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

// The layer rules below are the architecture described in docs/architecture.md, made executable.
const forbidImports = (...group) => ({
  'no-restricted-imports': [
    'error',
    { patterns: [{ group, message: 'Not allowed in this layer. See docs/architecture.md.' }] },
  ],
});

export default defineConfig(
  globalIgnores(['dist/', 'coverage/', 'playwright-report/', 'test-results/']),
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    files: ['src/core/**/*.ts'],
    rules: {
      ...forbidImports('phaser', '**/game/**', '**/ui/**', '**/content/**', '**/storage/**'),
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'navigator'],
    },
  },
  {
    files: ['src/content/**/*.ts'],
    rules: forbidImports('phaser', '**/game/**', '**/ui/**', '**/storage/**'),
  },
  {
    files: ['src/ui/**/*.ts'],
    rules: forbidImports('phaser', '**/game/**', '**/storage/**'),
  },
  {
    files: ['src/site/**/*.ts'],
    rules: forbidImports('phaser', '**/game/**', '**/ui/**'),
  },
  {
    files: ['src/game/**/*.ts'],
    rules: forbidImports('**/ui/**', '**/storage/**'),
  },
  {
    files: ['src/storage/**/*.ts'],
    rules: forbidImports('phaser', '**/game/**', '**/ui/**', '**/content/**'),
  },
  prettier,
);
