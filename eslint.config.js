import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  // Build output is generated, not authored: linting it only reports on
  // minified bundles.
  globalIgnores(['dist', 'dist-desktop']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  // Electron main process runs in Node, not a browser: it needs `process` and
  // the other Node globals. Scoping this to electron/ keeps that from leaking
  // into renderer code, which must not reach for Node APIs at all.
  {
    files: ['electron/**/*.js'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
])
