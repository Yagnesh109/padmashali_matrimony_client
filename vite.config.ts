import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function appBuildMetaPlugin(): Plugin {
  const buildId = Date.now().toString(36);
  return {
    name: 'app-build-meta',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<head>',
        `<head>\n    <meta name="app-build" content="${buildId}" />`
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), appBuildMetaPlugin()],
});
