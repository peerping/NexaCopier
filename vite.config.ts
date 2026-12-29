import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const BELOW_FOLD_HOME = [
  '/components/HowToSection',
  '/components/CrossPlatformSyncSection',
  '/components/LeadingCopierBanner',
  '/components/PricingSection',
  '/components/HaveQuestionsSection',
  '/components/TestimonialsMarquee',
];

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    modulePreload: {
      resolveDependencies: (_filename, deps) =>
        deps.filter((dep) => dep.includes('react-vendor')),
    },
    rollupOptions: {
      output: {
        experimentalMinChunkSize: 8000,
        manualChunks(id) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/scheduler/')
          ) {
            return 'react-vendor';
          }
          if (BELOW_FOLD_HOME.some((seg) => id.includes(seg))) {
            return 'home-sections';
          }
        },
      },
    },
  },
  server: {
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
})
