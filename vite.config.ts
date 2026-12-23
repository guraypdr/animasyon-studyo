import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { remotionExportPlugin } from "./server/remotionExportPlugin";

export default defineConfig({
  plugins: [react(), remotionExportPlugin()],
  test: {},
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("remotion")) return "remotion";
          if (id.includes("react")) return "react-vendor";
          if (id.includes("zod")) return "validation";
          if (id.includes("zustand")) return "state";
        },
      },
    },
  },
});
