import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
        },
      ],
    },
  },
  {
    // Data-layer rule: everything outside src/lib/data imports data only from '@/lib/data'.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/lib/data/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          // Exact barrel names only; '@/components/common/product-card' etc. are allowed.
          paths: [
            '@/components/common',
            '@/components/motion',
            '@/components/layout',
            '@/components/home',
          ].map((name) => ({
            name,
            message:
              "Import from the component's own file (e.g. '@/components/common/product-card'). Barrel imports pull every client component they re-export into the bundle.",
          })),
          patterns: [
            {
              group: [
                '@/lib/data/*',
                '**/lib/data/mock',
                '**/lib/data/mock/*',
                '**/lib/data/shopify',
                '**/lib/data/shopify/*',
              ],
              message:
                "Import data from '@/lib/data' only. Mock and Shopify sources are internal to the data layer.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'playwright-report/**',
    'test-results/**',
  ]),
]);

export default eslintConfig;
