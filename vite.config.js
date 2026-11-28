import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import viteCompression from "vite-plugin-compression";
import { visualizer } from "rollup-plugin-visualizer";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const isProd = mode === "production";

  return {
    plugins: [
      react({
        // Babel plugins for production optimization
        babel: {
          plugins: isProd
            ? [["transform-remove-console", { exclude: ["error", "warn"] }]]
            : [],
        },
      }),
      tailwindcss(),
      // Gzip compression (production only)
      ...(isProd
        ? [
            viteCompression({
              verbose: false,
              disable: false,
              threshold: 10240,
              algorithm: "gzip",
              ext: ".gz",
            }),
            // Brotli compression (better ratio than gzip)
            viteCompression({
              verbose: false,
              disable: false,
              threshold: 10240,
              algorithm: "brotliCompress",
              ext: ".br",
            }),
            // Bundle size analyzer
            visualizer({
              open: false,
              gzipSize: true,
              brotliSize: true,
              filename: "dist/stats.html",
            }),
          ]
        : []),
    ],

    // Build optimizations
    build: {
      // Target modern browsers for smaller output
      target: "es2020",

      // Use esbuild for fast minification
      minify: "esbuild",

      // Enable CSS code splitting
      cssCodeSplit: true,

      // Disable source maps in production
      sourcemap: false,

      // Warn for chunks > 200KB
      chunkSizeWarningLimit: 200,

      rollupOptions: {
        output: {
          /**
           * Manual chunks strategy — optimized for mobile:
           *
           * CRITICAL PATH (loaded first, must be tiny):
           *   → react-vendor: React core (~45KB gzip) — cached long
           *
           * DEFERRED (loaded after initial paint):
           *   → firebase-auth: Auth only (~33KB) — needed for login state
           *   → firebase-firestore: Firestore (~135KB) — loaded on demand
           *   → firebase-rtdb: Realtime Database (~30KB) — presence only
           *   → motion-vendor: framer-motion (~37KB) — lazy below-fold only
           *   → mui-vendor: MUI components (~50KB) — non-home pages only
           *   → utils-vendor: date-fns, axios, etc.
           */
          manualChunks(id) {
            // React vendor (core framework - cached long-term)
            if (
              id.includes("node_modules/react/") ||
              id.includes("node_modules/react-dom/") ||
              id.includes("node_modules/react-router")
            ) {
              return "react-vendor";
            }

            // Supabase client
            if (id.includes("node_modules/@supabase")) {
              return "supabase-vendor";
            }

            // Firebase Auth (minimal — just auth checking)
            if (
              id.includes("node_modules/@firebase/auth") ||
              id.includes("node_modules/firebase/auth")
            ) {
              return "firebase-auth";
            }

            // Firebase App core (tiny init)
            if (
              id.includes("node_modules/firebase/app") ||
              id.includes("node_modules/@firebase/app") ||
              id.includes("node_modules/@firebase/component") ||
              id.includes("node_modules/@firebase/logger") ||
              id.includes("node_modules/@firebase/util")
            ) {
              return "firebase-core";
            }

            // Firebase Realtime Database (used for presence only — defer)
            if (
              id.includes("node_modules/@firebase/database") ||
              id.includes("node_modules/firebase/database")
            ) {
              return "firebase-rtdb";
            }

            // Firebase Firestore (heaviest, ~135KB — defer)
            if (
              id.includes("node_modules/firebase/") ||
              id.includes("node_modules/@firebase/")
            ) {
              return "firebase-firestore";
            }

            // react-icons — tree-shaken, keep separate
            if (id.includes("node_modules/react-icons")) {
              return "icons-vendor";
            }

            // Other utility vendors
            if (
              id.includes("node_modules/date-fns") ||
              id.includes("node_modules/axios") ||
              id.includes("node_modules/react-hook-form") ||
              id.includes("node_modules/react-helmet")
            ) {
              return "utils-vendor";
            }

            // react-toastify — deferred, not critical
            if (id.includes("node_modules/react-toastify")) {
              return "toast-vendor";
            }

            // browser-image-compression — only used in upload flows
            if (id.includes("node_modules/browser-image-compression")) {
              return "image-compression";
            }
          },

          // Organized asset output
          assetFileNames: (assetInfo) => {
            const name = assetInfo.name || "";
            if (/\.(png|jpe?g|svg|gif|tiff|bmp|ico|webp|avif)$/i.test(name)) {
              return "assets/images/[name]-[hash][extname]";
            }
            if (/\.(woff2?|eot|ttf|otf)$/i.test(name)) {
              return "assets/fonts/[name]-[hash][extname]";
            }
            return "assets/[name]-[hash][extname]";
          },
          chunkFileNames: "assets/js/[name]-[hash].js",
          entryFileNames: "assets/js/[name]-[hash].js",
        },
      },
    },

    // Server settings
    server: {
      port: 5173,
      open: false,
      hmr: { overlay: true },
      cors: true,
    },

    // Preview server
    preview: {
      port: 4173,
      open: false,
    },

    // Pre-bundle dependencies for faster dev startup
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react-router-dom",
        "@supabase/supabase-js",
      ],
    },

    // ESBuild production drops
    esbuild: {
      drop: isProd ? ["console", "debugger"] : [],
      // Tree-shake pure annotations
      pure: isProd ? ["console.log", "console.info", "console.debug"] : [],
    },
  };
});
