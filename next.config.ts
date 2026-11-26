import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The route indicator would sit on top of the pinned nav bars; compile/runtime errors still surface.
  devIndicators: false,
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
