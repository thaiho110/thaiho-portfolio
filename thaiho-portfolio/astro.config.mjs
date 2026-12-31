import { defineConfig } from "astro/config";

// The 3D library is sent as a few smaller files, because one large file was sometimes cut off on the way.
const pieces = (id) => {
  if (id.includes("three.core")) return "three-core";
  if (id.includes("/three/build/")) return "three-draw";
  if (id.includes("/three/examples/")) return "three-extras";
};
export default defineConfig({
  site: "https://thaiho-portfolio.vercel.app",
  devToolbar: { enabled: false },
  vite: { environments: { client: { build: { rollupOptions: { output: { manualChunks: pieces } } } } } },
});
