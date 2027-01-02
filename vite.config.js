import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

function copyStaticAssetsPlugin() {
  const staticEntries = [
    'images',
    'projects',
    'documents',
    'membership',
    'contactdetails',
    'projects.html',
    'styles.css',
    'app.js',
    'robots.txt',
    'sitemap.xml',
  ];

  return {
    name: 'copy-static-assets',
    closeBundle() {
      const rootDir = process.cwd();
      const outDir = path.resolve(rootDir, 'dist');
      for (const entry of staticEntries) {
        const src = path.join(rootDir, entry);
        const dest = path.join(outDir, entry);
        if (fs.existsSync(src)) {
          fs.cpSync(src, dest, { recursive: true });
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), copyStaticAssetsPlugin()],
  build: {
    rollupOptions: {
      input: {
        index: './index.html',
        timeline: './timeline.html'
      }
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000'
    }
  }
});
