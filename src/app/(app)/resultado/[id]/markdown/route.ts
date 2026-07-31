import { NextResponse, type NextRequest } from "next/server";
import type { Dificuldade, Questao, TemaId } from "@/lib/questoes/tipos";
import { nomeArquivoRelatorio, relatorioMarkdown } from "@/lib/relatorio";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * Relatório da sessão em Markdown.
 *
 * Serve tanto para download (`?download=1`) quanto para o botão de copiar da
 * tela de resultado. Markdown existe além do PDF porque é o formato que uma IA
 * lê sem perder nada: as figuras vêm descritas em texto e a estrutura de
 * enunciado / alternativas / gabarito fica explícita.
 *
 * A RLS garante que só o dono da tentativa consegue ler as linhas.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new NextResponse("Não autenticado.", { status: 401 });
  }

  const [{ data: tentativa }, { data: respostas }] = await Promise.all([
    supabase.from("tentativas").select("*").eq("id", id).maybeSingle(),
    supabase.from("respostas").select("*").eq("tentativa_id", id).order("indice"),
  ]);

  if (!tentativa) {
    return new NextResponse("Sessão não encontrada.", { status: 404 });
  }
  if (!tentativa.finalizado_em) {
    return new NextResponse("Sessão ainda não finalizada.", { status: 409 });
  }

  const linhas = respostas ?? [];
  const markdown = relatorioMarkdown({
    tipo: tentativa.tipo,
    nivel: tentativa.nivel as Dificuldade | null,
    tema: tentativa.tema as TemaId | null,
    totalQuestoes: tentativa.total_questoes || linhas.length,
    acertos: Number(tentativa.acertos ?? linhas.filter((l) => l.correta).length),
    duracaoSegundos: tentativa.duracao_segundos,
    tempoGastoSegundos: tentativa.tempo_gasto_segundos ?? 0,
    iniciadoEm: tentativa.iniciado_em,
    finalizadoEm: tentativa.finalizado_em,
    respostas: linhas.map((l) => ({
      indice: l.indice,
      questao: l.questao as Questao,
      alternativaMarcada: l.alternativa_marcada,
      alternativaCorreta: l.alternativa_correta,
      correta: l.correta,
      tempoSegundos: l.tempo_segundos,
    })),
  });

  const baixar = request.nextUrl.searchParams.get("download") === "1";
  const nome = nomeArquivoRelatorio({
    tipo: tentativa.tipo,
    nivel: tentativa.nivel as Dificuldade | null,
    tema: tentativa.tema as TemaId | null,
    finalizadoEm: tentativa.finalizado_em,
  });

  return new NextResponse(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "no-store",
      ...(baixar
        ? { "Content-Disposition": `attachment; filename="${nome}.md"` }
        : {}),
    },
  });
}
