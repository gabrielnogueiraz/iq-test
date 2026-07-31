import type { Metadata } from "next";
import { WifiOff } from "lucide-react";
import { Marca } from "@/components/marca";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Sem conexão" };

export default function PaginaOffline() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 p-5">
      <Marca comLink={false} />
      <Card className="p-6">
        <WifiOff className="size-6 text-caneta" />
        <h1 className="fonte-titulo mt-3 text-2xl font-bold">Você está offline</h1>
        <p className="mt-2 text-sm text-tinta-suave">
          As telas que você já abriu continuam funcionando sem rede. Para começar um
          simulado novo, salvar respostas ou ver o ranking é preciso reconectar.
        </p>
      </Card>
    </main>
  );
}
