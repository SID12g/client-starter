import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react-swc';
import { defineConfig } from 'vite';

const LAYERS = ['app', 'pages', 'widgets', 'features', 'entities', 'shared'];

export default defineConfig({
  resolve: {
    alias: Object.fromEntries(
      LAYERS.map((layer) => [
        `@${layer}`,
        fileURLToPath(new URL(`./src/${layer}`, import.meta.url)),
      ]),
    ),
  },
  plugins: [react({ plugins: [['@swc/plugin-emotion', {}]] })],
  // native의 WEBVIEW_URL과 같은 포트
  server: { port: 5273, strictPort: true },
});
