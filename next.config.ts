import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fixa a raiz do projeto (evita aviso de múltiplos lockfiles no Next 16).
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
