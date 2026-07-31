"use client";

import * as React from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Barra fixa da tela de impressão. Abre o diálogo de impressão automaticamente
 * na primeira montagem — no Chrome, "Destino: Salvar como PDF" gera o arquivo.
 *
 * Usar o motor de impressão do navegador (em vez de uma lib de PDF) mantém o
 * texto selecionável e as figuras vetoriais, que é justamente o que faz o PDF
 * ser legível por uma IA depois.
 */
export function BarraDeImpressao({ nomeArquivo }: { nomeArquivo: string }) {
  const jaAbriu = React.useRef(false);

  React.useEffect(() => {
    if (jaAbriu.current) return;
    jaAbriu.current = true;

    // O nome sugerido do arquivo vem do <title> do documento no Chrome.
    const tituloOriginal = document.title;
    document.title = nomeArquivo;

    // Um quadro de atraso deixa fontes e SVGs assentarem antes do diálogo.
    const timer = window.setTimeout(() => window.print(), 350);

    return () => {
      window.clearTimeout(timer);
      document.title = tituloOriginal;
    };
  }, [nomeArquivo]);

  return (
    <div className="sem-impressao mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border-[1.5px] border-caneta bg-caneta-suave p-3.5">
      <p className="text-sm">
        Na janela de impressão, escolha <strong>Destino: Salvar como PDF</strong>. Se ela
        não abriu sozinha, use o botão ao lado.
      </p>
      <Button size="sm" onClick={() => window.print()}>
        <Printer className="size-4" /> Salvar como PDF
      </Button>
    </div>
  );
}
