import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
    dedupe: ["effect", "mobx", "mobx-react-lite", "react", "react-dom"],
  },
  server: {
    proxy: {
      "/rpc": {
        target: "http://localhost:4800",
        ws: true,
      },
    },
  },
});
