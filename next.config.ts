import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The route indicator would sit on top of the pinned nav bars; compile/runtime errors still surface.
  devIndicators: false,
  cacheComponents: true,
  // v0.1.5: the auto-battler became Word-Forge Vaults (SPEC §10C); keep old links working.
  async redirects() {
    return [{ source: "/battle", destination: "/vaults", permanent: false }];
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
