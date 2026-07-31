import { Terminal } from "lucide-react";
import { Marca } from "@/components/marca";
import { Card } from "@/components/ui/card";

/**
 * Mostrada quando NEXT_PUBLIC_SUPABASE_URL / ANON_KEY não estão definidas.
 * Evita um erro críptico de runtime na primeira execução do projeto.
 */
export function ConfiguracaoPendente() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-6 p-6">
      <Marca comLink={false} />
      <Card className="p-6">
        <h1 className="fonte-titulo text-2xl font-bold">Falta configurar o Supabase</h1>
        <p className="mt-3 text-sm text-tinta-suave">
          O app usa Supabase para autenticação e banco de dados. Crie um arquivo{" "}
          <code className="fonte-mono text-tinta">.env.local</code> na raiz do projeto com:
        </p>
        <pre className="mt-4 overflow-x-auto rounded-[8px] border-[1.5px] border-linha bg-superficie-2 p-4 fonte-mono text-xs leading-relaxed">
{`NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key`}
        </pre>
        <p className="mt-4 flex items-start gap-2 text-sm text-tinta-suave">
          <Terminal className="mt-0.5 size-4 shrink-0" />
          <span>
            Depois rode a migração <code className="fonte-mono text-tinta">supabase/migrations/0001_esquema_inicial.sql</code>{" "}
            no SQL Editor do projeto e reinicie o <code className="fonte-mono text-tinta">npm run dev</code>.
          </span>
        </p>
      </Card>
    </main>
  );
}
