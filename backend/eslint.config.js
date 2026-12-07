import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** @type {import('eslint').Linter.Config[]} */
export default [
  // Globally ignore production compilation artifacts and packages
  { ignores: ['dist', 'node_modules'] },
  {
    // Apply configurations strictly to backend source scripts
    files: ['**/*.ts'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parser: tseslint.parser,
      globals: {
        ...globals.node,
      },
    },
    plugins: {
      '@typescript-eslint': tseslint.plugin,
    },
    rules: {
      ...js.configs.recommended.rules,
      // Architectural health rule: prevent dropping async tracking contexts in database pipelines
      'no-async-promise-executor': 'error',
      'no-await-in-loop': 'warn',
      '@typescript-eslint/no-explicit-any': 'error',
      // Safe fallback for TypeScript variables check override
      'no-unused-vars': 'off',
    },
  },
];
