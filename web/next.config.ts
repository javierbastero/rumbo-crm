import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Las pruebas automáticas compilan aparte para no pisar el servidor de desarrollo.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
