import { TEMAS, TEMAS_POR_ID } from "@/lib/questoes/temas";
import type { TemaId } from "@/lib/questoes/tipos";

export interface RespostaAgregavel {
  tema: TemaId | string;
  correta: boolean;
  tempo_segundos: number;
}

export interface EstatisticaTema {
  tema: TemaId;
  nome: string;
  total: number;
  acertos: number;
  precisao: number; // 0..1
  tempoMedio: number; // segundos
}

/** Agrega as respostas por tema. Temas sem resposta aparecem zerados. */
export function estatisticasPorTema(
  respostas: RespostaAgregavel[],
): EstatisticaTema[] {
  const mapa = new Map<TemaId, { total: number; acertos: number; tempo: number }>();
  for (const tema of TEMAS) mapa.set(tema.id, { total: 0, acertos: 0, tempo: 0 });

  for (const r of respostas) {
    const chave = r.tema as TemaId;
    const atual = mapa.get(chave);
    if (!atual) continue;
    atual.total += 1;
    if (r.correta) atual.acertos += 1;
    atual.tempo += r.tempo_segundos ?? 0;
  }

  return TEMAS.map((tema) => {
    const dado = mapa.get(tema.id)!;
    return {
      tema: tema.id,
      nome: tema.nome,
      total: dado.total,
      acertos: dado.acertos,
      precisao: dado.total ? dado.acertos / dado.total : 0,
      tempoMedio: dado.total ? dado.tempo / dado.total : 0,
    };
  });
}

export interface ResumoDesempenho {
  fortes: EstatisticaTema[];
  fracos: EstatisticaTema[];
  frase: string;
  totalRespondidas: number;
  precisaoGeral: number;
}

const MINIMO_PARA_DIAGNOSTICO = 4;

function listar(nomes: string[]): string {
  if (nomes.length === 0) return "";
  if (nomes.length === 1) return nomes[0].toLowerCase();
  return `${nomes.slice(0, -1).map((n) => n.toLowerCase()).join(", ")} e ${nomes[
    nomes.length - 1
  ].toLowerCase()}`;
}

/**
 * Resumo textual derivado exclusivamente dos números: os temas citados são os
 * de maior e menor precisão entre os que têm amostra suficiente.
 */
export function resumoDesempenho(estatisticas: EstatisticaTema[]): ResumoDesempenho {
  const comAmostra = estatisticas.filter((e) => e.total >= MINIMO_PARA_DIAGNOSTICO);
  const totalRespondidas = estatisticas.reduce((s, e) => s + e.total, 0);
  const totalAcertos = estatisticas.reduce((s, e) => s + e.acertos, 0);
  const precisaoGeral = totalRespondidas ? totalAcertos / totalRespondidas : 0;

  if (comAmostra.length < 2) {
    const faltam = MINIMO_PARA_DIAGNOSTICO;
    return {
      fortes: [],
      fracos: [],
      totalRespondidas,
      precisaoGeral,
      frase:
        totalRespondidas === 0
          ? "Nenhuma questão respondida ainda. Faça um simulado ou uma prática por tema para o diagnóstico aparecer aqui."
          : `Ainda faltam dados: o diagnóstico por tema começa quando você tiver pelo menos ${faltam} questões respondidas em 2 temas diferentes. Você já respondeu ${totalRespondidas}.`,
    };
  }

  const ordenados = [...comAmostra].sort(
    (a, b) => b.precisao - a.precisao || a.tempoMedio - b.tempoMedio,
  );
  const quantidade = Math.min(3, Math.max(2, Math.floor(ordenados.length / 2)));
  const fortes = ordenados.slice(0, quantidade);
  const fracos = ordenados.slice(-quantidade).reverse();

  const nomesFortes = fortes.map((f) => TEMAS_POR_ID[f.tema].nome);
  const nomesFracos = fracos.map((f) => TEMAS_POR_ID[f.tema].nome);

  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const maisLento = [...comAmostra].sort((a, b) => b.tempoMedio - a.tempoMedio)[0];

  const frase =
    `Você é mais forte em ${listar(nomesFortes)} (${fortes.map((f) => pct(f.precisao)).join(", ")} de acerto); ` +
    `precisa treinar mais ${listar(nomesFracos)} (${fracos.map((f) => pct(f.precisao)).join(", ")}). ` +
    `O tema que mais consome seu tempo é ${TEMAS_POR_ID[maisLento.tema].nome.toLowerCase()}, com ${Math.round(maisLento.tempoMedio)}s por questão. ` +
    `Precisão geral: ${pct(precisaoGeral)} em ${totalRespondidas} questões.`;

  return { fortes, fracos, frase, totalRespondidas, precisaoGeral };
}
