module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: { sourceType: 'module' },
  plugins: ['@typescript-eslint', 'react-hooks'],
  extends: [
    'plugin:@typescript-eslint/recommended',
    'plugin:prettier/recommended',
    'plugin:import/typescript',
    'plugin:react-hooks/recommended',
  ],
  ignorePatterns: ['**/dist/**', 'apps/native/ios', 'apps/native/android'],
  settings: {
    'import/resolver': {
      typescript: {
        project: [
          `${__dirname}/tsconfig.json`,
          `${__dirname}/apps/webview/tsconfig.app.json`,
        ],
      },
    },
  },
};
