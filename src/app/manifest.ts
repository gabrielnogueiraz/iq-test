import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rascunho — Treino de Raciocínio Lógico",
    short_name: "Rascunho",
    description:
      "Simulados de 20 questões, prática por tema e análise de desempenho para testes de raciocínio lógico de processo seletivo.",
    id: "/perfil",
    start_url: "/perfil",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#EDE6D3",
    theme_color: "#1C2B4A",
    lang: "pt-BR",
    dir: "ltr",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icones/icone-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icones/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icones/icone-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Novo simulado", url: "/simulado" },
      { name: "Prática por tema", url: "/pratica" },
      { name: "Ranking", url: "/ranking" },
    ],
  };
}
