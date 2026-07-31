import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BarraDeImpressao } from "@/components/resultado/barra-impressao";
import { VisualQuestao } from "@/components/questao/visual";
import { Button } from "@/components/ui/button";
import { Logotipo } from "@/components/marca";
import { estatisticasPorTema } from "@/lib/analise";
import { NOME_NIVEL, TEMAS_POR_ID } from "@/lib/questoes/temas";
import type { Dificuldade, Questao, TemaId } from "@/lib/questoes/tipos";
import {
  descreverVisual,
  descreverVisualCompacto,
  nomeArquivoRelatorio,
  tituloDaSessao,
} from "@/lib/relatorio";
import { criarClienteServidor } from "@/lib/supabase/server";
import { formatarSegundos } from "@/lib/utils";

export const metadata: Metadata = { title: "Relatório para impressão" };
export const dynamic = "force-dynamic";

export default async function PaginaImprimirResultado({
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

  const { data: perfil } = await supabase
    .from("perfis")
    .select("apelido")
    .eq("id", user.id)
    .maybeSingle();

  const linhas = respostas ?? [];
  const total = tentativa.total_questoes || linhas.length || 1;
  const acertos = Number(tentativa.acertos ?? linhas.filter((l) => l.correta).length);
  const pct = Math.round((acertos / total) * 100);
  const emBranco = linhas.filter((l) => l.alternativa_marcada === null).length;
  const erros = total - acertos - emBranco;
  const tempoMedio = linhas.length
    ? Math.round(linhas.reduce((s, l) => s + l.tempo_segundos, 0) / linhas.length)
    : 0;

  const titulo = tituloDaSessao({
    tipo: tentativa.tipo,
    nivel: tentativa.nivel as Dificuldade | null,
    tema: tentativa.tema as TemaId | null,
  });

  const estatisticas = estatisticasPorTema(
    linhas.map((l) => ({
      tema: l.tema,
      correta: l.correta,
      tempo_segundos: l.tempo_segundos,
    })),
  ).filter((e) => e.total > 0);

  const nomeArquivo = nomeArquivoRelatorio({
    tipo: tentativa.tipo,
    nivel: tentativa.nivel as Dificuldade | null,
    tema: tentativa.tema as TemaId | null,
    finalizadoEm: tentativa.finalizado_em,
  });

  const dataLegivel = new Date(tentativa.finalizado_em).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="relatorio-impressao">
      <BarraDeImpressao nomeArquivo={nomeArquivo} />

      <div className="sem-impressao mb-6 flex flex-wrap items-center gap-2">
        <Button asChild variant="fantasma" size="sm">
          <Link href={`/resultado/${id}`}>
            <ArrowLeft className="size-4" /> Voltar ao resultado
          </Link>
        </Button>
      </div>

      {/* ------------------------------------------------------------ capa */}
      <header className="mb-6 flex items-start justify-between gap-4 border-b-[1.75px] border-tinta pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Logotipo className="size-7" />
            <span className="fonte-mono text-[11px] uppercase tracking-[0.18em] text-tinta-suave">
              Levty Treino · relatório de sessão
            </span>
          </div>
          <h1 className="fonte-titulo mt-2 text-2xl font-bold">{titulo}</h1>
          <p className="fonte-mono mt-1 text-xs text-tinta-suave">
            {perfil?.apelido ?? user.email} · concluído em {dataLegivel}
          </p>
        </div>
        <div className="text-right">
          <p className="fonte-titulo text-4xl font-bold leading-none">{pct}%</p>
          <p className="fonte-mono text-xs text-tinta-suave">
            {acertos}/{total} acertos
          </p>
        </div>
      </header>

      {/* --------------------------------------------------------- resumo */}
      <section className="quebra-evitar mb-6">
        <h2 className="fonte-titulo mb-2 text-lg font-semibold">Resumo</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
          <LinhaResumo rotulo="Acertos" valor={`${acertos} de ${total}`} />
          <LinhaResumo rotulo="Erros" valor={String(erros)} />
          <LinhaResumo rotulo="Em branco" valor={String(emBranco)} />
          <LinhaResumo rotulo="Pontuação" valor={`${pct}%`} />
          <LinhaResumo
            rotulo="Tempo usado"
            valor={`${formatarSegundos(tentativa.tempo_gasto_segundos ?? 0)} de ${formatarSegundos(tentativa.duracao_segundos)}`}
          />
          <LinhaResumo rotulo="Média por questão" valor={`${tempoMedio}s`} />
          <LinhaResumo
            rotulo="Modalidade"
            valor={tentativa.tipo === "simulado" ? "Simulado completo" : "Prática por tema"}
          />
          <LinhaResumo
            rotulo="Nível"
            valor={
              tentativa.nivel
                ? NOME_NIVEL[tentativa.nivel as Dificuldade]
                : "Misto (fácil → difícil)"
            }
          />
        </dl>
      </section>

      {/* ------------------------------------------------ tabela por tema */}
      <section className="quebra-evitar mb-6">
        <h2 className="fonte-titulo mb-2 text-lg font-semibold">Desempenho por tema</h2>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b-[1.5px] border-tinta text-left">
              <th className="py-1.5 pr-3 font-semibold">Tema</th>
              <th className="py-1.5 pr-3 font-semibold">Acertos</th>
              <th className="py-1.5 pr-3 font-semibold">Precisão</th>
              <th className="py-1.5 font-semibold">Tempo médio</th>
            </tr>
          </thead>
          <tbody>
            {estatisticas.map((e) => (
              <tr key={e.tema} className="border-b border-linha">
                <td className="py-1.5 pr-3">{TEMAS_POR_ID[e.tema].nome}</td>
                <td className="fonte-mono py-1.5 pr-3">
                  {e.acertos}/{e.total}
                </td>
                <td className="fonte-mono py-1.5 pr-3">{Math.round(e.precisao * 100)}%</td>
                <td className="fonte-mono py-1.5">{Math.round(e.tempoMedio)}s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* ------------------------------------------------------- questões */}
      <section>
        <h2 className="fonte-titulo mb-3 text-lg font-semibold">Questão a questão</h2>
        <ol className="flex flex-col gap-4">
          {linhas.map((l) => {
            const q = l.questao as Questao;
            const semResposta = l.alternativa_marcada === null;
            const situacao = l.correta ? "ACERTOU" : semResposta ? "EM BRANCO" : "ERROU";

            return (
              <li
                key={l.indice}
                className="quebra-evitar rounded-[8px] border-[1.5px] border-linha p-4"
              >
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 border-b border-linha pb-2">
                  <span className="fonte-mono text-sm font-bold">
                    Questão {l.indice + 1} — {situacao}
                  </span>
                  <span className="fonte-mono text-[11px] text-tinta-suave">
                    {TEMAS_POR_ID[q.tema].nome} · {q.subtema} · {NOME_NIVEL[q.nivel]} ·{" "}
                    {l.tempo_segundos}s (esperado ~{q.tempoEsperadoSegundos}s)
                  </span>
                </div>

                <p className="text-sm leading-relaxed">{q.enunciado}</p>

                {q.suporte?.length ? (
                  <div className="fonte-mono mt-2 border-l-2 border-linha pl-3 text-sm">
                    {q.suporte.map((s, i) => (
                      <div key={i}>{s}</div>
                    ))}
                  </div>
                ) : null}

                {q.visual ? (
                  <>
                    <VisualQuestao visual={q.visual} className="my-3" />
                    {/* Descrição textual: é o que permite a uma IA (ou a um leitor
                        de tela) entender a figura a partir do PDF. */}
                    <div className="fonte-mono mt-2 border-l-2 border-caneta pl-3 text-[11px] leading-relaxed text-tinta-suave">
                      <p className="font-semibold uppercase tracking-wide">
                        Figura descrita em texto
                      </p>
                      {descreverVisual(q.visual).map((linha, i) => (
                        <div key={i}>{linha}</div>
                      ))}
                    </div>
                  </>
                ) : null}

                <ul className="mt-3 flex flex-col gap-1 text-sm">
                  {q.alternativas.map((a) => {
                    const ehCorreta = a.id === l.alternativa_correta;
                    const ehMarcada = a.id === l.alternativa_marcada;
                    const conteudo =
                      a.texto ?? (a.visual ? descreverVisualCompacto(a.visual) : "");
                    return (
                      <li
                        key={a.id}
                        className={
                          ehCorreta
                            ? "font-semibold text-acerto"
                            : ehMarcada
                              ? "font-semibold text-erro"
                              : ""
                        }
                      >
                        <span className="fonte-mono">{a.id})</span> {conteudo}
                        {ehCorreta ? " ← GABARITO" : ""}
                        {ehMarcada ? " ← SUA RESPOSTA" : ""}
                      </li>
                    );
                  })}
                  {semResposta ? (
                    <li className="text-tinta-suave">(deixada em branco)</li>
                  ) : null}
                </ul>

                <div className="mt-3 border-l-2 border-caneta pl-3 text-sm leading-relaxed">
                  <span className="fonte-mono text-[11px] font-semibold uppercase tracking-wide text-caneta">
                    Gabarito comentado
                  </span>
                  <p>{q.explicacao}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <footer className="mt-8 border-t border-linha pt-3 text-[11px] text-tinta-suave">
        Levty Treino — relatório gerado a partir das respostas registradas na sessão.
        Questões geradas proceduralmente; a pontuação é acertos ÷ total.
      </footer>
    </div>
  );
}

function LinhaResumo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <dt className="fonte-mono text-[11px] uppercase tracking-wide text-tinta-suave">
        {rotulo}
      </dt>
      <dd className="font-semibold">{valor}</dd>
    </div>
  );
}
