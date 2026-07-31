import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Há lockfiles em diretórios acima deste; fixar a raiz evita que o Turbopack
  // escolha a pasta errada como workspace root.
  turbopack: {
    root: path.resolve(import.meta.dirname),
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
