import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { stagingNoindex } from "./vite.noindex";

// https://vitejs.dev/config/
export default defineConfig(() => ({
  // Served at the site root: dev on localhost, production on inktonermoore.ca.
  base: "/",
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    stagingNoindex(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@shared": path.resolve(__dirname, "./shared"),
    },
  },
}));
