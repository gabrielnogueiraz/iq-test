import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Source_Serif_4 } from "next/font/google";
import { Toaster } from "sonner";
import { RegistrarServiceWorker } from "@/components/pwa";
import "./globals.css";

const serif = Source_Serif_4({
  variable: "--fonte-serif",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

const sans = Inter({
  variable: "--fonte-sans",
  subsets: ["latin"],
  display: "swap",
});

const mono = IBM_Plex_Mono({
  variable: "--fonte-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Rascunho — Treino de Raciocínio Lógico",
    template: "%s · Rascunho",
  },
  description:
    "Treino para testes de raciocínio lógico de processo seletivo: simulados de 40 questões, prática por tema e análise de desempenho.",
  applicationName: "Rascunho",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Rascunho",
    statusBarStyle: "default",
  },
  icons: {
    icon: [{ url: "/icones/icone.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icones/icone-180.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EDE6D3" },
    { media: "(prefers-color-scheme: dark)", color: "#1B2B22" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Evita piscar o tema errado antes da hidratação.
const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem("rascunho-tema");var s=window.matchMedia("(prefers-color-scheme: dark)").matches;var d=t==="escuro"||(!t&&s);document.documentElement.classList.toggle("dark",d);document.documentElement.dataset.tema=d?"escuro":"claro";}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className={`${serif.variable} ${sans.variable} ${mono.variable} antialiased`}>
        <div className="relative z-10">{children}</div>
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "var(--superficie)",
              color: "var(--tinta)",
              border: "1.75px solid var(--tinta)",
              borderRadius: "9px",
              fontFamily: "var(--fonte-sans), sans-serif",
            },
          }}
        />
        <RegistrarServiceWorker />
      </body>
    </html>
  );
}
