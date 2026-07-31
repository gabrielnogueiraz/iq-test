import { Suspense } from "react";
import type { Metadata } from "next";
import { PainelVerificacao } from "./painel";
import { Marca } from "@/components/marca";
import { BotaoTema } from "@/components/tema";

export const metadata: Metadata = { title: "Verifique seu e-mail" };

export default function PaginaVerificarEmail() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 p-5">
      <div className="flex items-center justify-between">
        <Marca comLink={false} />
        <BotaoTema />
      </div>
      <Suspense fallback={<div className="h-64" />}>
        <PainelVerificacao />
      </Suspense>
    </main>
  );
}
