import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { RotateCw, Target, Timer } from "lucide-react";
import { Carimbo } from "@/components/marcas";
import { AcoesExportar } from "@/components/resultado/acoes-exportar";
import { Revisao, type ItemRevisao } from "@/components/sessao/revisao";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/primitivos";
import { estatisticasPorTema } from "@/lib/analise";
import { NOME_NIVEL, TEMAS_POR_ID } from "@/lib/questoes/temas";
import type { Dificuldade, Questao, TemaId } from "@/lib/questoes/tipos";
import { criarClienteServidor } from "@/lib/supabase/server";
import { formatarSegundos } from "@/lib/utils";

export const metadata: Metadata = { title: "Resultado" };
export const dynamic = "force-dynamic";

/**
 * A linha de corte da prova real é 70% (14 de 20 acertos). Acima de 85% a
 * aprovação vem com folga; entre 70% e 85% ela passa, mas por pouco.
 */
function veredito(pct: number): { texto: string; tom: "acerto" | "erro" | "destaque"; frase: string } {
  if (pct >= 85) {
    return {
      texto: "APROVADO",
      tom: "acerto",
      frase:
        "Nível de aprovação com folga. Mantenha o ritmo e foque em não perder pontos por desatenção.",
    };
  }
  if (pct >= 70) {
    return {
      texto: "APROVADO",
      tom: "destaque",
      frase:
        "Acima da linha de corte de 70%, mas com pouca margem: 2 questões decidem. Revise os erros abaixo antes do próximo simulado.",
    };
  }
  return {
    texto: "REVISAR",
    tom: "erro",
    frase:
      "Abaixo da linha de corte. Vale voltar aos temas mais fracos na prática por tema antes de repetir o simulado.",
  };
}

export default async function PaginaResultado({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const [{ data: tentativa }, { data: respostas }] = await Promise.all([
    supabase.from("tentativas").select("*").eq("id", id).maybeSingle(),
    supabase.from("respostas").select("*").eq("tentativa_id", id).order("indice"),
  ]);

  if (!tentativa) notFound();
  if (!tentativa.finalizado_em) redirect(`/sessao/${id}`);

  const linhas = respostas ?? [];
  const total = tentativa.total_questoes || linhas.length || 1;
  const acertos = Number(tentativa.acertos ?? linhas.filter((l) => l.correta).length);
  const pct = Math.round((acertos / total) * 100);
  const v = veredito(pct);

  const ehSimulado = tentativa.tipo === "simulado";
  const titulo = ehSimulado
    ? `Simulado ${NOME_NIVEL[tentativa.nivel as Dificuldade]}`
    : `Prática — ${TEMAS_POR_ID[tentativa.tema as TemaId]?.nome ?? tentativa.tema}`;

  const estatSessao = estatisticasPorTema(
    linhas.map((l) => ({
      tema: l.tema,
      correta: l.correta,
      tempo_segundos: l.tempo_segundos,
    })),
  ).filter((e) => e.total > 0);

  const emBranco = linhas.filter((l) => l.alternativa_marcada === null).length;
  const tempoGasto = tentativa.tempo_gasto_segundos ?? 0;
  const tempoMedio = linhas.length
    ? Math.round(linhas.reduce((s, l) => s + l.tempo_segundos, 0) / linhas.length)
    : 0;

  const itens: ItemRevisao[] = linhas.map((l) => ({
    indice: l.indice,
    questao: l.questao as Questao,
    alternativaMarcada: l.alternativa_marcada,
    alternativaCorreta: l.alternativa_correta,
    correta: l.correta,
    tempoSegundos: l.tempo_segundos,
  }));

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="fonte-mono text-xs uppercase tracking-[0.18em] text-tinta-suave">
          Resultado
        </p>
        <h1 className="fonte-titulo text-3xl font-bold">{titulo}</h1>
        <p className="fonte-mono text-xs text-tinta-suave">
          Concluído em{" "}
          {new Date(tentativa.finalizado_em).toLocaleString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </header>

      <Card className="canto-dobrado flex flex-col items-center gap-6 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col items-center gap-1 sm:items-start">
          <p className="fonte-titulo text-6xl font-bold leading-none">{pct}%</p>
          <p className="fonte-mono text-sm text-tinta-suave">
            {acertos} de {total} questões
          </p>
          <div className="mt-3 w-full max-w-xs">
            <Progress
              value={pct}
              corBarra={pct >= 85 ? "bg-acerto" : pct >= 70 ? "bg-destaque" : "bg-erro"}
              aria-label="Pontuação"
            />
          </div>
          <p className="mt-3 max-w-sm text-center text-sm text-tinta-suave sm:text-left">
            {v.frase}
          </p>
        </div>
        <Carimbo texto={v.texto} legenda={`${pct}%`} tom={v.tom} className="shrink-0" />
      </Card>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metrica icone={<Timer className="size-4" />} rotulo="Tempo usado" valor={formatarSegundos(tempoGasto)} />
        <Metrica icone={<Timer className="size-4" />} rotulo="Média por questão" valor={`${tempoMedio}s`} />
        <Metrica icone={<Target className="size-4" />} rotulo="Erros" valor={String(total - acertos - emBranco)} />
        <Metrica icone={<Target className="size-4" />} rotulo="Em branco" valor={String(emBranco)} />
      </section>

      <Card className="p-5">
        <h2 className="fonte-titulo text-lg font-semibold">Desempenho por tema nesta sessão</h2>
        <ul className="mt-4 flex flex-col gap-3">
          {estatSessao.map((e) => {
            const p = Math.round(e.precisao * 100);
            return (
              <li key={e.tema} className="flex items-center gap-3">
                <span className="w-28 shrink-0 truncate text-sm sm:w-40">
                  {TEMAS_POR_ID[e.tema].nome}
                </span>
                <Progress
                  value={p}
                  corBarra={p >= 70 ? "bg-acerto" : p >= 50 ? "bg-destaque" : "bg-erro"}
                />
                <span className="fonte-mono w-20 shrink-0 text-right text-xs text-tinta-suave">
                  {e.acertos}/{e.total} · {p}%
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="p-5">
        <h2 className="fonte-titulo text-lg font-semibold">Exportar este resultado</h2>
        <p className="mb-4 mt-1 text-sm text-tinta-suave">
          O relatório leva tudo o que está nesta tela: enunciado, alternativas, o que
          você marcou, o gabarito comentado e o tempo de cada questão. As figuras
          (matriz, dominó, relógio, Venn) vão descritas em texto — é o que permite a uma
          IA analisar também as questões visuais.
        </p>
        <AcoesExportar tentativaId={id} />
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link href={ehSimulado ? "/simulado" : "/pratica"}>
            <RotateCw className="size-4" />
            {ehSimulado ? "Fazer outro simulado" : "Praticar outro tema"}
          </Link>
        </Button>
        <Button asChild variant="contorno">
          <Link href="/perfil">Ver painel de desempenho</Link>
        </Button>
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="fonte-titulo text-lg font-semibold">Revisão questão a questão</h2>
          <div className="flex gap-1.5">
            <Badge tom="acerto">{acertos} certas</Badge>
            <Badge tom="erro">{total - acertos - emBranco} erradas</Badge>
            {emBranco > 0 ? <Badge>{emBranco} em branco</Badge> : null}
          </div>
        </div>
        <Revisao itens={itens} />
      </section>
    </div>
  );
}

function Metrica({
  icone,
  rotulo,
  valor,
}: {
  icone: React.ReactNode;
  rotulo: string;
  valor: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-1.5 text-tinta-suave">
        {icone}
        <span className="text-xs font-medium">{rotulo}</span>
      </div>
      <p className="fonte-mono mt-1.5 text-xl font-bold">{valor}</p>
    </Card>
  );
}
