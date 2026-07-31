"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, FileDown, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/**
 * Exportação do resultado.
 *
 * - PDF: abre a tela de impressão dedicada, que dispara o diálogo do navegador
 *   ("Salvar como PDF"). Mantém texto selecionável e figuras vetoriais.
 * - Markdown: mesmo conteúdo em texto puro, com as figuras descritas — é o que
 *   uma IA consegue analisar sem perder as questões visuais.
 */
export function AcoesExportar({ tentativaId }: { tentativaId: string }) {
  const router = useRouter();
  const [copiando, setCopiando] = React.useState(false);
  const [copiado, setCopiado] = React.useState(false);

  async function copiarMarkdown() {
    setCopiando(true);
    try {
      const resposta = await fetch(`/resultado/${tentativaId}/markdown`);
      if (!resposta.ok) throw new Error(await resposta.text());
      const texto = await resposta.text();

      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      toast.success("Relatório copiado. Cole no chat da IA.");
      window.setTimeout(() => setCopiado(false), 2500);
    } catch (e) {
      toast.error(
        e instanceof Error && e.message
          ? `Não foi possível copiar: ${e.message}`
          : "Não foi possível copiar o relatório.",
      );
    } finally {
      setCopiando(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => router.push(`/resultado/${tentativaId}/imprimir`)}>
        <FileDown className="size-4" /> Exportar PDF
      </Button>
      <Button variant="contorno" onClick={copiarMarkdown} disabled={copiando}>
        {copiando ? (
          <Loader2 className="size-4 animate-spin" />
        ) : copiado ? (
          <Check className="size-4" />
        ) : (
          <Copy className="size-4" />
        )}
        {copiado ? "Copiado" : "Copiar para IA"}
      </Button>
      <Button variant="fantasma" asChild>
        <a href={`/resultado/${tentativaId}/markdown?download=1`} download>
          <FileText className="size-4" /> Baixar .md
        </a>
      </Button>
    </div>
  );
}
