import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ExecutorSessaoCliente } from "@/components/sessao/executor-cliente";
import type { QuestaoEmProva } from "@/components/sessao/executor";
import { CONFIG_PRATICA, CONFIG_SIMULADO, NOME_NIVEL, TEMAS_POR_ID } from "@/lib/questoes/temas";
import type { Dificuldade, Questao, TemaId } from "@/lib/questoes/tipos";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Sessão em andamento" };
export const dynamic = "force-dynamic";

export default async function PaginaSessao({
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

  const { data: tentativa } = await supabase
    .from("tentativas")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!tentativa) notFound();
  if (tentativa.finalizado_em) redirect(`/resultado/${id}`);

  const questoes = (tentativa.questoes ?? []) as Questao[];

  // O gabarito e a explicação ficam no servidor até a entrega: a questão é
  // remontada campo a campo, em vez de "tirar" propriedades do objeto salvo.
  const questoesEmProva: QuestaoEmProva[] = questoes.map((q) => ({
    id: q.id,
    tema: q.tema,
    subtema: q.subtema,
    nivel: q.nivel,
    enunciado: q.enunciado,
    suporte: q.suporte,
    visual: q.visual,
    alternativas: q.alternativas,
    tempoEsperadoSegundos: q.tempoEsperadoSegundos,
  }));

  const ehSimulado = tentativa.tipo === "simulado";
  const titulo = ehSimulado
    ? `Simulado ${NOME_NIVEL[tentativa.nivel as Dificuldade]}`
    : `Prática — ${TEMAS_POR_ID[tentativa.tema as TemaId]?.nome ?? tentativa.tema}`;
  const config = ehSimulado ? CONFIG_SIMULADO : CONFIG_PRATICA;
  const subtitulo = `${questoes.length} questões · ${config.minutos} minutos`;

  return (
    <ExecutorSessaoCliente
      tentativaId={tentativa.id}
      questoes={questoesEmProva}
      iniciadoEm={tentativa.iniciado_em}
      duracaoSegundos={tentativa.duracao_segundos}
      titulo={titulo}
      subtitulo={subtitulo}
    />
  );
}
