"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import type { QuestaoEmProva } from "./executor";

/**
 * A prova é renderizada só no cliente: o rascunho salvo em localStorage e o
 * cronômetro dependem do relógio e do armazenamento do aparelho, então
 * renderizar no servidor só produziria um HTML que seria descartado.
 */
const ExecutorSessao = dynamic(
  () => import("./executor").then((m) => m.ExecutorSessao),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-tinta-suave">
        <Loader2 className="size-6 animate-spin" />
        <p className="fonte-mono text-xs uppercase tracking-wide">Carregando a prova…</p>
      </div>
    ),
  },
);

export function ExecutorSessaoCliente(props: {
  tentativaId: string;
  questoes: QuestaoEmProva[];
  iniciadoEm: string;
  duracaoSegundos: number;
  titulo: string;
  subtitulo: string;
}) {
  return <ExecutorSessao {...props} />;
}
