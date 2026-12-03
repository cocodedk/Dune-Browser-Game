import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Workshop -> game release fence: see docs/PRD/dune92/04-asset-pipeline.md.
// Game code may only reach into a shop through the @shop alias and only its
// public surface (model/, contracts, spec); shops may not reach into the game
// or into each other.
// One list, because a later config block's no-restricted-imports replaces an
// earlier one's options rather than merging with them.
const SRC_SHOP_FENCE = [
  { group: ['**/vehicle-shop/**'],
    message: 'Import shop code via the @shop alias, never by path.' },
  // gitignore semantics (the `ignore` package) can't re-include a path whose ancestor
  // is still matched, so each ancestor is negated; bare specifiers like '@shop/harvester' resolve to nothing anyway.
  { group: ['@shop/**',
      '!@shop/*', '!@shop/*/src',
      '!@shop/*/src/model', '!@shop/*/src/model/**',
      '!@shop/*/src/contracts', '!@shop/*/src/spec'],
    message: 'Only the shop public surface (model/**, contracts, spec) is released to the game.' },
]

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', 'playwright-report/**', 'test-results/**', 'vehicle-shop/**/dist/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },
  // Saltglass S28/S31: the game is 2D; no file under src may import three.
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [...SRC_SHOP_FENCE,
      { group: ['three', 'three/**'],
        message: 'The game is 2D: nothing under src may import three.' },
    ] }] },
  },
  {
    files: ['vehicle-shop/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [
        { group: ['**/src/game-engine/**', '**/src/ui/**',
            '**/src/EventBus*', '@shop/**'],
          message: 'Shops are standalone: no imports from game src or other shops.' },
      ] }],
    },
  }
)
