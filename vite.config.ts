import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";

/**
 * The product page is a lazy route, so the browser only discovers its files after
 * the entry has run. Announce them in landing.html, for /p/ addresses only.
 */
function preloadLandingRoute(): Plugin {
  return {
    name: "wasla-preload-landing-route",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, { bundle, filename }) {
        if (!bundle || !filename.endsWith("landing.html")) return;
        const chunks = Object.values(bundle).filter((item) => item.type === "chunk");
        const page = chunks.find((c) => c.facadeModuleId?.replace(/\\/g, "/").endsWith("/src/pages/LandingPage.tsx"));
        if (!page) throw new Error("LandingPage chunk not found for landing.html preload");
        const scripts = new Set<string>();
        const styles = new Set<string>();
        const visit = (name: string) => {
          const chunk = chunks.find((c) => c.fileName === name);
          if (!chunk || scripts.has(name)) return;
          scripts.add(name);
          chunk.viteMetadata?.importedCss.forEach((css) => styles.add(css));
          chunk.imports.forEach(visit);
        };
        visit(page.fileName);
        const missing = (name: string) => !html.includes(name);
        const list = JSON.stringify([[...scripts].filter(missing), [...styles].filter(missing)]);
        return [{
          tag: "script",
          injectTo: "head",
          children: `if(location.pathname.indexOf("/p/")===0)${list}.forEach(function(files,css){files.forEach(function(f){var l=document.createElement("link");l.rel=css?"preload":"modulepreload";if(css)l.as="style";l.crossOrigin="";l.fetchPriority="low";l.href="/"+f;document.head.appendChild(l)})})`,
        }];
      },
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    preloadLandingRoute(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false,
      devOptions: { enabled: false },
      includeAssets: ["favicon.ico", "apple-touch-icon.png", "icon-192.png", "icon-512.png"],
      manifest: {
        name: "منصة وصلة",
        short_name: "وصلة",
        description: "وصلة - منصة إدارة المتجر الإلكتروني",
        lang: "ar",
        dir: "rtl",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#fafaf7",
        theme_color: "#fafaf7",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/(?:courier|register)(?:\/|$)/,/^\/~oauth/, /^\/api/, /supabase/, /^\/p\//, /^\/store/],
        // Cache route code on demand instead of downloading every dashboard page on entry.
        globPatterns: ["**/*.{css,html,svg,png,ico,woff2}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url, request }) => url.origin === self.location.origin && request.destination === "script" && url.pathname.startsWith("/assets/"),
            handler: "CacheFirst",
            options: {
              cacheName: "app-scripts",
              expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
            {
              urlPattern: ({ url, request }) => request.mode === "navigate" && /^\/(?:courier|register)(?:\/|$)/.test(url.pathname),
              handler: "NetworkOnly",
            },
          {
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: { cacheName: "html", networkTimeoutSeconds: 3 },
          },
          {
            urlPattern: ({ url }) => url.origin === "https://fonts.googleapis.com" || url.origin === "https://fonts.gstatic.com",
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts",
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            urlPattern: ({ request }) => request.destination === "image",
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "images",
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    modulePreload: {
      resolveDependencies(_filename, deps, { hostId }) {
        if (hostId.includes("landing.html")) {
          return deps.filter((dep) => !dep.includes("recharts") && !dep.includes("puck"));
        }
        return deps;
      },
    },
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html"),
        landing: path.resolve(__dirname, "landing.html"),
      },
      output: {
        // Ad blockers match names such as "facebook-<hash>.js"; losing one icon file
        // stops the whole page, so single-icon chunks get a neutral name.
        chunkFileNames: (chunk) =>
          /node_modules[\\/]lucide-react/.test(chunk.facadeModuleId ?? chunk.moduleIds[0] ?? "")
            ? "assets/icon-[hash].js"
            : "assets/[name]-[hash].js",
        manualChunks(id) {
          if (
            id.includes("node_modules/react-dom") ||
            id.includes("node_modules/react/jsx-runtime") ||
            id.includes("node_modules/react/index")
          ) {
            return "react-vendor";
          }
          if (id.includes("clsx") || id.includes("tailwind-merge")) return "vendor-utils";
          if (id.includes("@measured/puck")) return "puck";
          if (id.includes("node_modules/recharts")) return "recharts";
          if (id.includes("node_modules/xlsx")) return "xlsx";
          if (id.includes("node_modules/dompurify")) return "dompurify";
        },
      },
    },
  },
}));
