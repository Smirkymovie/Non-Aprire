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
            .replace(/(<\/div>\s*)<script>[\s\S]*?<\/body>/, '$1<script type="module" src="./main.tsx"></script>\n  </body>')
            .replace('./style.css?v=ui38-recovery', './style.css');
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
