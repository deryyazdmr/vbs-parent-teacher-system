import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // Force Turbopack to treat this project folder as root.
    root: __dirname,
  },
};

export default nextConfig;
