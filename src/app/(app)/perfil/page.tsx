import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  Play,
  Target,
  Timer,
  Trash2,
  Trophy,
} from "lucide-react";
import { BarrasTempo, GraficoEvolucao, RadarTemas } from "@/components/graficos";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { descartarSessao } from "@/lib/acoes/sessoes";
import { estatisticasPorTema, resumoDesempenho } from "@/lib/analise";
import { NOME_NIVEL, TEMAS_POR_ID } from "@/lib/questoes/temas";
import type { Dificuldade, TemaId } from "@/lib/questoes/tipos";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { LinhaRanking } from "@/lib/supabase/tipos-banco";
import { formatarSegundos } from "@/lib/utils";

export const metadata: Metadata = { title: "Perfil" };
export const dynamic = "force-dynamic";

function dataCurta(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function dataHora(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function PaginaPerfil() {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: perfil }, { data: respostas }, { data: tentativas }, { data: ranking }] =
    await Promise.all([
      supabase.from("perfis").select("apelido").eq("id", user.id).maybeSingle(),
      supabase
        .from("respostas")
        .select("tema, correta, tempo_segundos")
        .eq("usuario_id", user.id),
      supabase
        .from("tentativas")
        .select(
          "id, tipo, nivel, tema, acertos, total_questoes, pontuacao, tempo_gasto_segundos, iniciado_em, finalizado_em",
        )
        .eq("usuario_id", user.id)
        .order("iniciado_em", { ascending: false })
        .limit(60),
      supabase.rpc("ranking_global", { limite: 500 }),
    ]);

  const apelido = perfil?.apelido ?? user.email?.split("@")[0] ?? "Candidato";
  const estatisticas = estatisticasPorTema(respostas ?? []);
  const resumo = resumoDesempenho(estatisticas);

  const finalizadas = (tentativas ?? []).filter((t) => t.finalizado_em);
  const emAndamento = (tentativas ?? []).find((t) => !t.finalizado_em);
  const simulados = finalizadas.filter((t) => t.tipo === "simulado");

  // `numeric` do Postgres pode chegar como string pelo PostgREST — sempre coagir
  // antes de comparar ou multiplicar.
  const pontuacaoDe = (t: { pontuacao: number | null }) => Number(t.pontuacao ?? 0);

  const melhorSimulado = simulados.reduce<(typeof simulados)[number] | null>(
    (melhor, t) => (!melhor || pontuacaoDe(t) > pontuacaoDe(melhor) ? t : melhor),
    null,
  );

  const linhasRanking = (ranking ?? []) as LinhaRanking[];
  const posicao = linhasRanking.findIndex((l) => l.usuario_id === user.id) + 1;

  const evolucao = [...finalizadas]
    .reverse()
    .map((t) => ({
      rotulo: dataCurta(t.finalizado_em!),
      pontuacao: Math.round(pontuacaoDe(t) * 100),
      acertos: t.acertos ?? 0,
      total: t.total_questoes,
    }));

  const dadosTema = estatisticas.map((e) => ({
    tema: TEMAS_POR_ID[e.tema].curto,
    precisao: Math.round(e.precisao * 100),
    tempoMedio: Math.round(e.tempoMedio),
    total: e.total,
  }));
  const dadosTempo = dadosTema.filter((d) => d.total > 0).sort((a, b) => b.tempoMedio - a.tempoMedio);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="fonte-mono text-xs uppercase tracking-[0.18em] text-tinta-suave">
            Painel de desempenho
          </p>
          <h1 className="fonte-titulo text-3xl font-bold">Olá, {apelido}</h1>
        </div>
        <div className="flex gap-2">
          <Button asChild size="sm">
            <Link href="/simulado">
              <Play className="size-4" /> Novo simulado
            </Link>
          </Button>
          <Button asChild size="sm" variant="contorno">
            <Link href="/pratica">Prática por tema</Link>
          </Button>
        </div>
      </header>

      {emAndamento ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-caneta p-4">
          <div>
            <p className="text-sm font-semibold">
              Você tem uma sessão em andamento
              {emAndamento.tipo === "simulado"
                ? ` — simulado ${NOME_NIVEL[emAndamento.nivel as Dificuldade]}`
                : ` — prática de ${TEMAS_POR_ID[emAndamento.tema as TemaId]?.nome ?? emAndamento.tema}`}
              .
            </p>
            <p className="text-xs text-tinta-suave">
              Iniciada em {dataHora(emAndamento.iniciado_em)}. O cronômetro continua correndo.
            </p>
          </div>
          <div className="flex gap-2">
            <form action={descartarSessao.bind(null, emAndamento.id)}>
              <Button type="submit" size="sm" variant="perigo">
                <Trash2 className="size-4" /> Descartar
              </Button>
            </form>
            <Button asChild size="sm">
              <Link href={`/sessao/${emAndamento.id}`}>
                Retomar <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </Card>
      ) : null}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Cartaozinho
          icone={<Trophy className="size-4" />}
          rotulo="Posição no ranking"
          valor={posicao > 0 ? `${posicao}º` : "—"}
          detalhe={
            posicao > 0
              ? `entre ${linhasRanking.length} candidato${linhasRanking.length > 1 ? "s" : ""}`
              : "faça um simulado completo"
          }
        />
        <Cartaozinho
          icone={<Target className="size-4" />}
          rotulo="Melhor simulado"
          valor={melhorSimulado ? `${Math.round(pontuacaoDe(melhorSimulado) * 100)}%` : "—"}
          detalhe={
            melhorSimulado
              ? `${melhorSimulado.acertos}/${melhorSimulado.total_questoes} · ${NOME_NIVEL[melhorSimulado.nivel as Dificuldade]}`
              : "nenhum simulado concluído"
          }
        />
        <Cartaozinho
          icone={<Timer className="size-4" />}
          rotulo="Precisão geral"
          valor={`${Math.round(resumo.precisaoGeral * 100)}%`}
          detalhe={`${resumo.totalRespondidas} questões respondidas`}
        />
        <Cartaozinho
          icone={<CalendarClock className="size-4" />}
          rotulo="Sessões concluídas"
          valor={String(finalizadas.length)}
          detalhe={`${simulados.length} simulado${simulados.length === 1 ? "" : "s"} completo${simulados.length === 1 ? "" : "s"}`}
        />
      </section>

      <Card className="p-5">
        <h2 className="fonte-titulo text-lg font-semibold">Leitura dos seus números</h2>
        <p className="mt-2 leading-relaxed">{resumo.frase}</p>
        {resumo.fracos.length ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {resumo.fracos.map((f) => (
              <Button key={f.tema} asChild size="sm" variant="suave">
                <Link href={`/pratica?tema=${f.tema}`}>
                  Treinar {TEMAS_POR_ID[f.tema].curto.toLowerCase()}
                  <ChevronRight className="size-3.5" />
                </Link>
              </Button>
            ))}
          </div>
        ) : null}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="fonte-titulo text-lg font-semibold">Evolução das pontuações</h2>
          <p className="mb-3 text-sm text-tinta-suave">
            Todas as sessões concluídas, da mais antiga para a mais recente.
          </p>
          {evolucao.length >= 2 ? (
            <GraficoEvolucao dados={evolucao} />
          ) : (
            <VazioGrafico texto="Conclua pelo menos duas sessões para ver a linha de evolução." />
          )}
        </Card>

        <Card className="p-5">
          <h2 className="fonte-titulo text-lg font-semibold">Precisão por tema</h2>
          <p className="mb-3 text-sm text-tinta-suave">
            Percentual de acerto em todas as questões que você já respondeu.
          </p>
          {resumo.totalRespondidas > 0 ? (
            <RadarTemas dados={dadosTema} />
          ) : (
            <VazioGrafico texto="Nenhuma questão respondida ainda." />
          )}
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="fonte-titulo text-lg font-semibold">Tempo médio por questão</h2>
        <p className="mb-3 text-sm text-tinta-suave">
          Segundos gastos em média, por tema. Numa prova cronometrada a meta é 60–90
          segundos por questão no primeiro passe.
        </p>
        {dadosTempo.length ? (
          <BarrasTempo dados={dadosTempo} />
        ) : (
          <VazioGrafico texto="Sem dados de tempo ainda." />
        )}
      </Card>

      <section>
        <h2 className="fonte-titulo mb-3 text-lg font-semibold">Sessões recentes</h2>
        {finalizadas.length === 0 ? (
          <Card suave className="p-5 text-sm text-tinta-suave">
            Nenhuma sessão concluída ainda. Comece por um{" "}
            <Link href="/simulado" className="text-caneta underline underline-offset-4">
              simulado completo
            </Link>{" "}
            ou por uma{" "}
            <Link href="/pratica" className="text-caneta underline underline-offset-4">
              prática por tema
            </Link>
            .
          </Card>
        ) : (
          <ul className="flex flex-col gap-2">
            {finalizadas.slice(0, 8).map((t) => {
              const pct = Math.round(pontuacaoDe(t) * 100);
              return (
                <li key={t.id}>
                  <Link
                    href={`/resultado/${t.id}`}
                    className="cartao canto-dobrado flex items-center justify-between gap-3 p-4 transition-colors hover:bg-superficie-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {t.tipo === "simulado"
                          ? `Simulado ${NOME_NIVEL[t.nivel as Dificuldade]}`
                          : `Prática — ${TEMAS_POR_ID[t.tema as TemaId]?.nome ?? t.tema}`}
                      </p>
                      <p className="fonte-mono text-xs text-tinta-suave">
                        {dataHora(t.finalizado_em!)} · {formatarSegundos(t.tempo_gasto_segundos ?? 0)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <Badge tom={pct >= 70 ? "acerto" : pct >= 50 ? "destaque" : "erro"}>
                        {t.acertos}/{t.total_questoes} · {pct}%
                      </Badge>
                      <ChevronRight className="size-4 text-tinta-suave" />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function Cartaozinho({
  icone,
  rotulo,
  valor,
  detalhe,
}: {
  icone: React.ReactNode;
  rotulo: string;
  valor: string;
  detalhe: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-1.5 text-tinta-suave">
        {icone}
        <span className="text-xs font-medium">{rotulo}</span>
      </div>
      <p className="fonte-titulo mt-1.5 text-2xl font-bold leading-none">{valor}</p>
      <p className="mt-1.5 text-[11px] leading-tight text-tinta-suave">{detalhe}</p>
    </Card>
  );
}

function VazioGrafico({ texto }: { texto: string }) {
  return (
    <div className="flex h-40 items-center justify-center rounded-[8px] border-[1.5px] border-dashed border-linha px-6 text-center text-sm text-tinta-suave">
      {texto}
    </div>
  );
}
