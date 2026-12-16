import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The route indicator would sit on top of the pinned nav bars; compile/runtime errors still surface.
  devIndicators: false,
  cacheComponents: true,
  // v0.1.5: `/battle` hosts Word-Forge Vaults (SPEC §10C); keep `/vaults` links working.
  async redirects() {
    return [
      { source: "/vaults", destination: "/battle", permanent: false },
      // v0.1.7 rebuilt Chapter 1 as L1-1, L1-2, L1-3, L1-P; old sub-lesson / L1-4 deep links land on the new nodes.
      { source: "/learn/:id(L1-1a|L1-1b|L1-1c)", destination: "/learn/L1-1", permanent: false },
      { source: "/learn/L1-4", destination: "/learn/L1-3", permanent: false },
      // v0.1.8 retired the front-loaded intro: fresh players start in L1-1, which ends with the root reveal.
      { source: "/learn/intro", destination: "/learn/L1-1", permanent: false },
    ];
  },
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
