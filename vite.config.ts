import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';

// SINGLE=1 gera um único index.html (para publicar como página); o build normal gera o PWA instalável.
const single = process.env.SINGLE === '1';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    ...(single
      ? [viteSingleFile()]
      : [
          VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['icon.svg'],
            manifest: {
              name: 'Meu Ciclo',
              short_name: 'Meu Ciclo',
              description: 'Calendário menstrual e de fertilidade. Seus dados ficam só no seu aparelho.',
              lang: 'pt-BR',
              theme_color: '#d6336c',
              background_color: '#fff5f8',
              display: 'standalone',
              start_url: './',
              icons: [
                { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
                { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
                { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
              ],
            },
          }),
        ]),
  ],
  test: { environment: 'node' },
});
