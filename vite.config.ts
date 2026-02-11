import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/decision-tree-tool/",
  plugins: [react()],
  build: {
    target: "es2020",
    outDir: "dist",
    rollupOptions: {
      output: {
        manualChunks: {
          reactflow: ["reactflow"],
          dexie: ["dexie"],
        },
      },
    },
  },
});
