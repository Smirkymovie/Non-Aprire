import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    {
      name: 'react-entry',
      transformIndexHtml: {
        order: 'pre',
        handler(html) {
          return html
            .replace(/<!-- pages-ui:start -->[\s\S]*?<!-- pages-ui:end -->/, '')
            .replace('src="./engine.browser.js"', 'src="./main.tsx"');
        }
      }
    },
    react()
  ],
  base: './',
  build: {
    target: 'es2020'
  }
});
