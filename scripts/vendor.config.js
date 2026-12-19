// Bundelt de libraries één keer naar /vendor (minified ES modules).
// De site zelf heeft géén build-stap nodig: draai dit alleen na een library-update.
//   npm install && npm run vendor
import { defineConfig } from "vite";
import { resolve } from "node:path";

const src = (f) => resolve(import.meta.dirname, "vendor-src", f);

export default defineConfig({
  publicDir: false,
  build: {
    outDir: resolve(import.meta.dirname, "../vendor"),
    emptyOutDir: false,
    minify: true,
    target: "es2020",
    lib: {
      entry: { three: src("three.js"), gsap: src("gsap.js"), lenis: src("lenis.js") },
      formats: ["es"],
      fileName: (_, name) => `${name}.js`,
    },
  },
});
