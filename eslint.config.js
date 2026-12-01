// Lint setup (npm run lint): ESLint's recommended rules + React's rules of hooks.
import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default [
  { ignores: ['dist/', 'lib/', 'node_modules/'] },

  js.configs.recommended,

  {
    files: ['**/*.{js,jsx}'],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser },
    },
    rules: {
      // `_` prefix = intentionally unused, e.g. render: (_, record) => ...
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],

      // Classic hook rules: hooks called conditionally, missing effect dependencies.
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      // React Compiler rules that also catch real bugs in plain React.
      'react-hooks/static-components': 'error', // components created during render remount every time
      'react-hooks/set-state-in-render': 'error', // render loops
      'react-hooks/use-memo': 'error',
      // Not enabled: refs, set-state-in-effect, immutability, ... They flag patterns this kit uses on
      // purpose (latest-value refs, lazily created stores, prop -> state sync) that are fine without
      // the React Compiler. Turn on `reactHooks.configs.flat.recommended` if the Compiler is adopted.
    },
  },

  // Config files and tests run in Node.
  {
    files: ['*.config.js', 'tests/**/*.js'],
    languageOptions: { globals: { ...globals.node } },
  },
];
