import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The route indicator would sit on top of the pinned nav bars; compile/runtime errors still surface.
  devIndicators: false,
  cacheComponents: true,
  // v0.1.5: `/battle` hosts Word-Forge Vaults (SPEC §10C); keep `/vaults` links working.
  async redirects() {
    return [
      { source: "/vaults", destination: "/battle", permanent: false },
      // `L1-1` was split into `L1-1a`–`L1-1c`; old deep links start at the first sub-lesson.
      { source: "/learn/L1-1", destination: "/learn/L1-1a", permanent: false },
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
