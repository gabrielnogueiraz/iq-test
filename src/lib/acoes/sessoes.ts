"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { gerarPratica, gerarSimulado } from "@/lib/questoes";
import { CONFIG_PRATICA, CONFIG_SIMULADO, TEMAS_POR_ID } from "@/lib/questoes/temas";
import type { Dificuldade, Questao, TemaId } from "@/lib/questoes/tipos";
import { criarClienteServidor } from "@/lib/supabase/server";

export interface RespostaEnviada {
  indice: number;
  alternativa: string | null;
  tempoSegundos: number;
}

const NIVEIS_VALIDOS: Dificuldade[] = ["facil", "medio", "dificil"];

/** Cria um simulado completo (20 questões / 90 minutos) e abre a sessão. */
export async function iniciarSimulado(formData: FormData) {
  const nivel = String(formData.get("nivel") ?? "") as Dificuldade;
  if (!NIVEIS_VALIDOS.includes(nivel)) {
    throw new Error("Nível inválido.");
  }

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const questoes = gerarSimulado(nivel, randomUUID());

  const { data, error } = await supabase
    .from("tentativas")
    .insert({
      usuario_id: user.id,
      tipo: "simulado",
      nivel,
      tema: null,
      total_questoes: questoes.length,
      duracao_segundos: CONFIG_SIMULADO.minutos * 60,
      questoes,
      acertos: null,
      pontuacao: null,
      tempo_gasto_segundos: null,
      finalizado_em: null,
    })
    .select("id")
    .single();

  if (error || !data) throw new Error(error?.message ?? "Não foi possível criar o simulado.");

  revalidatePath("/perfil");
  redirect(`/sessao/${data.id}`);
}

/** Cria uma sessão de prática por tema (10 questões / 30 minutos). */
export async function iniciarPratica(formData: FormData) {
  const tema = String(formData.get("tema") ?? "") as TemaId;
  if (!TEMAS_POR_ID[tema]) throw new Error("Tema inválido.");

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const questoes = gerarPratica(tema, randomUUID());

  const { data, error } = await supabase
    .from("tentativas")
    .insert({
      usuario_id: user.id,
      tipo: "pratica",
      nivel: null,
      tema,
      total_questoes: questoes.length,
      duracao_segundos: CONFIG_PRATICA.minutos * 60,
      questoes,
      acertos: null,
      pontuacao: null,
      tempo_gasto_segundos: null,
      finalizado_em: null,
    })
    .select("id")
    .single();

  if (error || !data) throw new Error(error?.message ?? "Não foi possível criar a prática.");

  revalidatePath("/perfil");
  redirect(`/sessao/${data.id}`);
}

/**
 * Encerra a sessão. A correção é feita no servidor a partir do snapshot de
 * questões salvo na tentativa — o cliente envia apenas o que marcou.
 */
export async function finalizarSessao(
  tentativaId: string,
  respostas: RespostaEnviada[],
): Promise<{ ok: true } | { ok: false; erro: string }> {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, erro: "Sessão expirada. Entre novamente." };

  const { data: tentativa, error: erroBusca } = await supabase
    .from("tentativas")
    .select("*")
    .eq("id", tentativaId)
    .single();

  if (erroBusca || !tentativa) {
    return { ok: false, erro: "Sessão não encontrada." };
  }
  if (tentativa.usuario_id !== user.id) {
    return { ok: false, erro: "Sessão de outro usuário." };
  }
  if (tentativa.finalizado_em) {
    return { ok: true }; // já finalizada: reenvio é idempotente
  }

  const questoes = (tentativa.questoes ?? []) as Questao[];
  const porIndice = new Map(respostas.map((r) => [r.indice, r]));

  const linhas = questoes.map((questao, indice) => {
    const enviada = porIndice.get(indice);
    const marcada = enviada?.alternativa ?? null;
    return {
      tentativa_id: tentativaId,
      usuario_id: user.id,
      indice,
      tema: questao.tema,
      subtema: questao.subtema,
      nivel: questao.nivel,
      alternativa_marcada: marcada,
      alternativa_correta: questao.correta,
      correta: marcada === questao.correta,
      tempo_segundos: Math.max(0, Math.round(enviada?.tempoSegundos ?? 0)),
      questao,
    };
  });

  const acertos = linhas.filter((l) => l.correta).length;
  const total = linhas.length || 1;
  const tempoGasto = Math.min(
    tentativa.duracao_segundos,
    Math.max(
      0,
      Math.round((Date.now() - new Date(tentativa.iniciado_em).getTime()) / 1000),
    ),
  );

  const { error: erroRespostas } = await supabase.from("respostas").insert(linhas);
  if (erroRespostas) return { ok: false, erro: erroRespostas.message };

  const { error: erroUpdate } = await supabase
    .from("tentativas")
    .update({
      acertos,
      pontuacao: Number((acertos / total).toFixed(4)),
      tempo_gasto_segundos: tempoGasto,
      finalizado_em: new Date().toISOString(),
    })
    .eq("id", tentativaId);

  if (erroUpdate) return { ok: false, erro: erroUpdate.message };

  revalidatePath("/perfil");
  revalidatePath("/ranking");
  revalidatePath("/pratica");
  revalidatePath(`/resultado/${tentativaId}`);
  return { ok: true };
}

/**
 * Abandona uma sessão não finalizada. Só apaga tentativas do próprio usuário e
 * que ainda não foram entregues — resultado já registrado nunca é removido.
 */
export async function descartarSessao(tentativaId: string) {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  await supabase
    .from("tentativas")
    .delete()
    .eq("id", tentativaId)
    .eq("usuario_id", user.id)
    .is("finalizado_em", null);

  revalidatePath("/perfil");
  redirect("/perfil");
}
