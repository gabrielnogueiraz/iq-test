import { Suspense } from "react";
import type { Metadata } from "next";
import { FormularioAuth } from "@/components/auth/formulario-auth";
import { ConfiguracaoPendente } from "@/components/configuracao-pendente";
import { Marca } from "@/components/marca";
import { BotaoTema } from "@/components/tema";
import { Card } from "@/components/ui/card";
import { supabaseConfigurado } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Entrar" };

export default function PaginaEntrar() {
  if (!supabaseConfigurado()) return <ConfiguracaoPendente />;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 p-5">
      <div className="flex items-center justify-between">
        <Marca comLink={false} />
        <BotaoTema />
      </div>

      <Card className="p-6">
        <h1 className="fonte-titulo text-2xl font-bold">Entrar</h1>
        <p className="mt-1 mb-6 text-sm text-tinta-suave">
          Continue de onde parou no treino para o teste da Levty.
        </p>
        <Suspense fallback={<div className="h-72" />}>
          <FormularioAuth modo="entrar" />
        </Suspense>
      </Card>
    </main>
  );
}
