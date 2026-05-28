import type { NextConfig } from "next";

// GitHub Pages sets this via configure-pages action.
// For a repo at github.com/you/spinz  →  basePath = "/spinz"
// For a user site  github.com/you/you.github.io  →  basePath = ""
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",       // emit static HTML/CSS/JS into ./out
  basePath,
  assetPrefix: basePath ? `${basePath}/` : "",
  trailingSlash: true,    // required for GitHub Pages sub-paths
  images: {
    unoptimized: true,    // next/image isn't supported in static export
  },
};

export default nextConfig;
