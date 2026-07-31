"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

type Tema = "claro" | "escuro";

const CHAVE = "rascunho-tema";
const EVENTO = "rascunho-tema-alterado";

/**
 * O tema vive no DOM (classe `dark` + `data-tema`), aplicado antes da
 * hidratação pelo script inline do layout. Aqui ele é lido como store externo,
 * o que evita estado duplicado e piscada de tema errado.
 */
function assinar(callback: () => void) {
  window.addEventListener(EVENTO, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENTO, callback);
    window.removeEventListener("storage", callback);
  };
}

function lerDoDocumento(): Tema {
  return document.documentElement.classList.contains("dark") ? "escuro" : "claro";
}

export function useTema() {
  const tema = React.useSyncExternalStore(assinar, lerDoDocumento, () => "claro" as Tema);

  const alternar = React.useCallback(() => {
    const novo: Tema = lerDoDocumento() === "escuro" ? "claro" : "escuro";
    document.documentElement.classList.toggle("dark", novo === "escuro");
    document.documentElement.dataset.tema = novo;
    try {
      localStorage.setItem(CHAVE, novo);
    } catch {
      // Modo privado sem armazenamento: o tema vale só para esta aba.
    }
    window.dispatchEvent(new Event(EVENTO));
  }, []);

  return { tema, alternar };
}

export function BotaoTema({ className }: { className?: string }) {
  const { tema, alternar } = useTema();

  return (
    <Button
      variant="fantasma"
      size="icone"
      onClick={alternar}
      className={className}
      aria-label={tema === "escuro" ? "Mudar para o modo caderno" : "Mudar para o modo lousa"}
      title={tema === "escuro" ? "Modo caderno (claro)" : "Modo lousa (escuro)"}
    >
      {tema === "escuro" ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </Button>
  );
}
