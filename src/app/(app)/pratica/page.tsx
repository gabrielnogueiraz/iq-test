import type { Metadata } from "next";
import { Clock, ListChecks, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/primitivos";
import { iniciarPratica } from "@/lib/acoes/sessoes";
import { estatisticasPorTema } from "@/lib/analise";
import { CONFIG_PRATICA, TEMAS_POR_ID } from "@/lib/questoes/temas";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Prática por tema" };
export const dynamic = "force-dynamic";

export default async function PaginaPratica({
  searchParams,
}: {
  searchParams: Promise<{ tema?: string }>;
}) {
  const { tema: temaDestacado } = await searchParams;

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: respostas } = await supabase
    .from("respostas")
    .select("tema, correta, tempo_segundos")
    .eq("usuario_id", user!.id);

  const estatisticas = estatisticasPorTema(respostas ?? []);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="fonte-mono text-xs uppercase tracking-[0.18em] text-tinta-suave">
          Treino dirigido
        </p>
        <h1 className="fonte-titulo text-3xl font-bold">Prática por tema</h1>
        <p className="mt-2 max-w-2xl text-sm text-tinta-suave">
          {CONFIG_PRATICA.questoes} questões em {CONFIG_PRATICA.minutos} minutos, com
          dificuldade crescente (3 fáceis, 4 médias, 3 difíceis) e gabarito comentado no
          fim. A precisão que aparece em cada cartão é a sua, em todas as questões já
          respondidas daquele tema.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {estatisticas.map((estat) => {
          const tema = TEMAS_POR_ID[estat.tema];
          const destacado = temaDestacado === tema.id;
          const pct = Math.round(estat.precisao * 100);

          return (
            <Card
              key={tema.id}
              id={tema.id}
              className={destacado ? "border-caneta p-5" : "flex flex-col p-5"}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="fonte-titulo text-lg font-semibold leading-tight">
                    {tema.nome}
                  </h2>
                  <p className="fonte-mono text-[11px] uppercase tracking-wide text-tinta-suave">
                    {tema.capitulo}
                  </p>
                </div>
                {estat.total > 0 ? (
                  <Badge tom={pct >= 70 ? "acerto" : pct >= 50 ? "destaque" : "erro"}>
                    {pct}%
                  </Badge>
                ) : (
                  <Badge>sem dados</Badge>
                )}
              </div>

              <p className="mt-2 flex-1 text-sm text-tinta-suave">{tema.descricao}</p>

              <div className="mt-4">
                <Progress
                  value={estat.total ? pct : 0}
                  corBarra={pct >= 70 ? "bg-acerto" : pct >= 50 ? "bg-destaque" : "bg-erro"}
                  aria-label={`Precisão em ${tema.nome}`}
                />
                <p className="fonte-mono mt-1.5 flex flex-wrap gap-x-3 text-[11px] text-tinta-suave">
                  <span>
                    <ListChecks className="mr-1 inline size-3" />
                    {estat.acertos}/{estat.total} acertos
                  </span>
                  {estat.total > 0 ? (
                    <span>
                      <Clock className="mr-1 inline size-3" />
                      {Math.round(estat.tempoMedio)}s por questão
                    </span>
                  ) : null}
                </p>
              </div>

              <form action={iniciarPratica} className="mt-4">
                <input type="hidden" name="tema" value={tema.id} />
                <Button type="submit" variant={destacado ? "primario" : "contorno"} className="w-full">
                  <Play className="size-4" /> Praticar {CONFIG_PRATICA.questoes} questões
                </Button>
              </form>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
