import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  const safeGeminiKey =
    typeof process !== 'undefined' && process?.env?.GEMINI_API_KEY
      ? process.env.GEMINI_API_KEY
      : '';
  const safeNodeEnv =
    typeof process !== 'undefined' && process?.env?.NODE_ENV
      ? process.env.NODE_ENV
      : 'production';
  const disableHmr =
    typeof process !== 'undefined' && process?.env?.DISABLE_HMR === 'true';

  return {
    base: './',
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: false,
    },
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(safeGeminiKey),
      'process.env.NODE_ENV': JSON.stringify(safeNodeEnv),
      'process.env': JSON.stringify({
        GEMINI_API_KEY: safeGeminiKey,
        NODE_ENV: safeNodeEnv,
      }),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so asset URLs resolve cleanly in static production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: !disableHmr,
      watch: disableHmr ? null : {},
    },
  };
});
