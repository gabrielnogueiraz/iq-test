import type { Metadata } from "next";
import { Medal, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/primitivos";
import { NOME_NIVEL } from "@/lib/questoes/temas";
import type { Dificuldade } from "@/lib/questoes/tipos";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { LinhaRanking } from "@/lib/supabase/tipos-banco";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Ranking" };
export const dynamic = "force-dynamic";

export default async function PaginaRanking() {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase.rpc("ranking_global", { limite: 100 });
  const linhas = (data ?? []) as LinhaRanking[];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="fonte-mono text-xs uppercase tracking-[0.18em] text-tinta-suave">
          Leaderboard
        </p>
        <h1 className="fonte-titulo text-3xl font-bold">Ranking global</h1>
        <p className="mt-2 max-w-2xl text-sm text-tinta-suave">
          Melhor pontuação de cada pessoa em simulado completo. Práticas por tema não
          entram — só a prova de 40 questões conta.
        </p>
      </header>

      {error ? (
        <Card className="border-erro p-5 text-sm text-erro">
          Não foi possível carregar o ranking: {error.message}
        </Card>
      ) : linhas.length === 0 ? (
        <Card suave className="p-6 text-center text-sm text-tinta-suave">
          Ninguém concluiu um simulado completo ainda. Seja o primeiro do quadro.
        </Card>
      ) : (
        <ol className="flex flex-col gap-2">
          {linhas.map((linha, i) => {
            const posicao = i + 1;
            const euMesmo = linha.usuario_id === user?.id;
            const pct = Math.round(Number(linha.melhor_pontuacao) * 100);

            return (
              <li key={linha.usuario_id}>
                <Card
                  className={cn(
                    "flex items-center gap-3 p-3.5",
                    euMesmo && "border-caneta bg-caneta-suave",
                  )}
                >
                  <span
                    className={cn(
                      "fonte-mono flex size-9 shrink-0 items-center justify-center rounded-[7px] border-[1.75px] text-sm font-bold",
                      posicao === 1
                        ? "border-destaque text-destaque"
                        : posicao <= 3
                          ? "border-tinta text-tinta"
                          : "border-linha text-tinta-suave",
                    )}
                  >
                    {posicao <= 3 ? (
                      posicao === 1 ? (
                        <Trophy className="size-4" />
                      ) : (
                        <Medal className="size-4" />
                      )
                    ) : (
                      posicao
                    )}
                  </span>

                  <Avatar className="size-9 shrink-0">
                    {linha.avatar_url ? <AvatarImage src={linha.avatar_url} alt="" /> : null}
                    <AvatarFallback>{linha.apelido.slice(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {linha.apelido}
                      {euMesmo ? (
                        <span className="fonte-mono ml-2 text-[10px] uppercase tracking-wide text-caneta">
                          você
                        </span>
                      ) : null}
                    </p>
                    <p className="fonte-mono text-[11px] text-tinta-suave">
                      {linha.melhor_acertos}/40 acertos · {linha.total_simulados} simulado
                      {linha.total_simulados === 1 ? "" : "s"}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="fonte-titulo text-xl font-bold leading-none">{pct}%</span>
                    <Badge
                      tom={
                        linha.melhor_nivel === "dificil"
                          ? "erro"
                          : linha.melhor_nivel === "medio"
                            ? "caneta"
                            : "acerto"
                      }
                    >
                      {NOME_NIVEL[linha.melhor_nivel as Dificuldade]}
                    </Badge>
                  </div>
                </Card>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
