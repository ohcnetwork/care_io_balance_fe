import federation from "@originjs/vite-plugin-federation";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

import { scopeTailwindOutput } from "./scripts/postcss-scope-plugin";

const shim = (file: string) => path.resolve(__dirname, "src/shims", file);

export default defineConfig(({ command }) => ({
  plugins: [
    federation({
      name: "care_io_balance_fe", // must equal the plugin slug
      filename: "remoteEntry.js",
      exposes: { "./manifest": "./src/manifest.tsx" },
      // Every CARE singleton this plug imports. A missing entry bundles a
      // second copy and breaks React hooks at run time.
      shared: ["react", "react-dom", "react-i18next"],
    }),
    tailwindcss(),
    react(),
    ...(command === "build"
      ? [scopeTailwindOutput(".care-io-balance-fe")]
      : []),
  ],
  build: {
    target: "es2022",
    cssCodeSplit: false,
    // Preload hints resolve against CARE's origin, where these chunks do not
    // exist. The chunks import each other relative to remoteEntry.js.
    modulePreload: false,
    rollupOptions: {
      input: { main: "./src/index.tsx" },
      output: { format: "esm" },
    },
  },
  resolve: {
    alias: {
      // Base UI imports use-sync-external-store's CJS shim, which would call
      // hooks on a bundled React. These ESM shims use the shared one.
      "use-sync-external-store/shim/with-selector.js": shim("with-selector.ts"),
      "use-sync-external-store/shim/with-selector": shim("with-selector.ts"),
      "use-sync-external-store/with-selector.js": shim("with-selector.ts"),
      "use-sync-external-store/with-selector": shim("with-selector.ts"),
      "use-sync-external-store/shim/index.js": shim("shim.ts"),
      "use-sync-external-store/shim": shim("shim.ts"),
      "@": path.resolve(__dirname, "./src"),
    },
  },
  preview: { port: 4181, host: "127.0.0.1", cors: true },
}));
