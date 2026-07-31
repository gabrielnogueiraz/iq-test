import { NOME_NIVEL, TEMAS_POR_ID } from "@/lib/questoes/temas";
import type {
  CelulaSpec,
  Dificuldade,
  Forma,
  Naipe,
  Questao,
  TemaId,
  VisualSpec,
} from "@/lib/questoes/tipos";
import { estatisticasPorTema } from "@/lib/analise";
import { formatarSegundos } from "@/lib/utils";

/**
 * Descrição textual das questões visuais.
 *
 * Existe porque o relatório precisa ser legível por quem NÃO vê a figura —
 * seja um leitor de tela, seja uma IA lendo o PDF exportado. Sem isso, metade
 * das questões de matriz e dominó chegariam ao analisador como um retângulo
 * vazio.
 */

const NOME_FORMA: Record<Forma, string> = {
  circulo: "círculo",
  quadrado: "quadrado",
  triangulo: "triângulo",
  losango: "losango",
  seta: "seta",
  estrela: "estrela",
};

const NOME_CANTO = [
  "superior esquerdo",
  "superior direito",
  "inferior direito",
  "inferior esquerdo",
];

const NOME_TAMANHO = { p: "pequeno", m: "médio", g: "grande" } as const;

const NOME_NAIPE: Record<Naipe, string> = {
  copas: "copas",
  ouros: "ouros",
  espadas: "espadas",
  paus: "paus",
};

export function descreverCelula(c: CelulaSpec): string {
  const partes = [
    `${c.quantidade} ${NOME_FORMA[c.forma]}${c.quantidade > 1 ? "s" : ""}`,
    `preenchimento ${c.preenchimento}`,
    `tamanho ${NOME_TAMANHO[c.tamanho]}`,
  ];
  if (c.rotacao !== 0) partes.push(`girado ${c.rotacao}°`);
  if (c.pontoCanto !== undefined) {
    partes.push(`ponto marcador no canto ${NOME_CANTO[c.pontoCanto % 4]}`);
  }
  return partes.join(", ");
}

function valorCarta(v: number): string {
  if (v === 1) return "Ás";
  if (v === 11) return "Valete";
  if (v === 12) return "Dama";
  if (v === 13) return "Rei";
  return String(v);
}

/** Uma linha de texto por elemento da figura. */
export function descreverVisual(visual: VisualSpec): string[] {
  switch (visual.kind) {
    case "matriz": {
      const linhas: string[] = [
        `Matriz ${visual.linhas}×${visual.colunas}, lida da esquerda para a direita, de cima para baixo:`,
      ];
      visual.celulas.forEach((celula, i) => {
        const linha = Math.floor(i / visual.colunas) + 1;
        const coluna = (i % visual.colunas) + 1;
        linhas.push(
          `  linha ${linha}, coluna ${coluna}: ${celula ? descreverCelula(celula) : "CÉLULA EM BRANCO (é a que deve ser preenchida)"}`,
        );
      });
      return linhas;
    }
    case "celula":
      return [descreverCelula(visual.celula)];
    case "sequencia-figuras": {
      const linhas = ["Sequência de figuras:"];
      visual.celulas.forEach((celula, i) => {
        linhas.push(
          `  figura ${i + 1}: ${celula ? descreverCelula(celula) : "INCÓGNITA (é a que deve ser descoberta)"}`,
        );
      });
      return linhas;
    }
    case "dominos": {
      const pecas = visual.pecas.map((p, i) =>
        p ? `peça ${i + 1}: ${p[0]}|${p[1]}` : `peça ${i + 1}: INCÓGNITA`,
      );
      return [`Sequência de dominós (cima|baixo) — ${pecas.join("; ")}`];
    }
    case "dado":
      return [
        `${visual.faces.length} dado(s) comum(ns), faces visíveis: ${visual.faces.join(", ")}`,
      ];
    case "cartas": {
      const cartas = visual.cartas.map((c, i) =>
        c
          ? `carta ${i + 1}: ${valorCarta(c.valor)} de ${NOME_NAIPE[c.naipe]}`
          : `carta ${i + 1}: INCÓGNITA`,
      );
      return [cartas.join("; ")];
    }
    case "relogio": {
      const h = String(visual.horas).padStart(2, "0");
      const m = String(visual.minutos).padStart(2, "0");
      return [
        `Relógio analógico marcando ${h}h${m}${visual.espelhado ? " (imagem vista no espelho)" : ""}.`,
      ];
    }
    case "venn": {
      const regioes = Object.entries(visual.regioes)
        .map(([chave, valor]) => `${chave} = ${valor}`)
        .join("; ");
      return [
        `Diagrama de Venn com os conjuntos ${visual.rotulos.join(", ")}. Regiões: ${regioes}.` +
          (visual.fora !== undefined ? ` Fora de todos: ${visual.fora}.` : ""),
      ];
    }
  }
}

/**
 * Versão de uma linha, para alternativas. Uma alternativa carrega UM elemento,
 * então descrevê-la como "sequência de dominós — peça 1: 4|2" só atrapalha.
 */
export function descreverVisualCompacto(visual: VisualSpec): string {
  switch (visual.kind) {
    case "celula":
      return descreverCelula(visual.celula);
    case "dominos": {
      const peca = visual.pecas[0];
      return peca ? `dominó ${peca[0]}|${peca[1]}` : "dominó incógnito";
    }
    case "cartas": {
      const carta = visual.cartas[0];
      return carta
        ? `${valorCarta(carta.valor)} de ${NOME_NAIPE[carta.naipe]}`
        : "carta incógnita";
    }
    case "dado":
      return `dado mostrando ${visual.faces.join(", ")}`;
    default:
      return descreverVisual(visual).join(" ");
  }
}

/* -------------------------------------------------------------------------- */
/* Relatório em Markdown                                                       */
/* -------------------------------------------------------------------------- */

export interface DadosRelatorio {
  tipo: "simulado" | "pratica";
  nivel: Dificuldade | null;
  tema: TemaId | null;
  totalQuestoes: number;
  acertos: number;
  duracaoSegundos: number;
  tempoGastoSegundos: number;
  iniciadoEm: string;
  finalizadoEm: string;
  respostas: {
    indice: number;
    questao: Questao;
    alternativaMarcada: string | null;
    alternativaCorreta: string;
    correta: boolean;
    tempoSegundos: number;
  }[];
}

export function tituloDaSessao(d: {
  tipo: "simulado" | "pratica";
  nivel: Dificuldade | null;
  tema: TemaId | null;
}): string {
  return d.tipo === "simulado"
    ? `Simulado ${NOME_NIVEL[d.nivel as Dificuldade]}`
    : `Prática — ${TEMAS_POR_ID[d.tema as TemaId]?.nome ?? d.tema}`;
}

function dataLegivel(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Relatório completo em Markdown, pensado para ser colado num chat de IA:
 * inclui enunciado, todas as alternativas, o que foi marcado, o gabarito, a
 * explicação, o tempo gasto e a descrição textual de toda figura.
 */
export function relatorioMarkdown(d: DadosRelatorio): string {
  const pct = Math.round((d.acertos / (d.totalQuestoes || 1)) * 100);
  const emBranco = d.respostas.filter((r) => r.alternativaMarcada === null).length;
  const erros = d.totalQuestoes - d.acertos - emBranco;
  const tempoMedio = d.respostas.length
    ? Math.round(d.respostas.reduce((s, r) => s + r.tempoSegundos, 0) / d.respostas.length)
    : 0;

  const linhas: string[] = [];

  linhas.push(`# Resultado — ${tituloDaSessao(d)}`);
  linhas.push("");
  linhas.push(
    "Relatório de uma sessão de treino de raciocínio lógico (teste de processo seletivo).",
    "Contém todas as questões, o que foi marcado, o gabarito e o tempo gasto em cada uma.",
    "Questões visuais (matriz, dominó, carta, dado, relógio, Venn) não têm imagem aqui:",
    "a figura vem descrita em texto no bloco citado logo abaixo do enunciado.",
  );
  linhas.push("");
  linhas.push("## Resumo");
  linhas.push("");
  linhas.push(`- **Pontuação:** ${d.acertos}/${d.totalQuestoes} (${pct}%)`);
  linhas.push(`- **Erros:** ${erros} · **Em branco:** ${emBranco}`);
  linhas.push(
    `- **Tempo usado:** ${formatarSegundos(d.tempoGastoSegundos)} de ${formatarSegundos(d.duracaoSegundos)} disponíveis`,
  );
  linhas.push(`- **Tempo médio por questão:** ${tempoMedio}s`);
  linhas.push(`- **Início:** ${dataLegivel(d.iniciadoEm)} · **Fim:** ${dataLegivel(d.finalizadoEm)}`);
  linhas.push("");

  const estatisticas = estatisticasPorTema(
    d.respostas.map((r) => ({
      tema: r.questao.tema,
      correta: r.correta,
      tempo_segundos: r.tempoSegundos,
    })),
  ).filter((e) => e.total > 0);

  linhas.push("## Desempenho por tema");
  linhas.push("");
  linhas.push("| Tema | Acertos | Precisão | Tempo médio |");
  linhas.push("| --- | --- | --- | --- |");
  for (const e of estatisticas) {
    linhas.push(
      `| ${TEMAS_POR_ID[e.tema].nome} | ${e.acertos}/${e.total} | ${Math.round(e.precisao * 100)}% | ${Math.round(e.tempoMedio)}s |`,
    );
  }
  linhas.push("");

  linhas.push("## Questões");
  linhas.push("");

  for (const r of d.respostas) {
    const q = r.questao;
    const marcador = r.correta ? "ACERTOU" : r.alternativaMarcada === null ? "EM BRANCO" : "ERROU";

    linhas.push(
      `### Questão ${r.indice + 1} — ${marcador}`,
    );
    linhas.push("");
    linhas.push(
      `- Tema: ${TEMAS_POR_ID[q.tema].nome} · Subtema: ${q.subtema} · Dificuldade: ${NOME_NIVEL[q.nivel]}`,
    );
    linhas.push(
      `- Tempo gasto: ${r.tempoSegundos}s (esperado ~${q.tempoEsperadoSegundos}s)`,
    );
    linhas.push("");
    linhas.push(`**Enunciado:** ${q.enunciado}`);
    linhas.push("");

    if (q.suporte?.length) {
      linhas.push("```");
      for (const s of q.suporte) linhas.push(s);
      linhas.push("```");
      linhas.push("");
    }

    if (q.visual) {
      linhas.push("**Figura (descrita em texto):**");
      linhas.push("");
      for (const l of descreverVisual(q.visual)) linhas.push(`> ${l}`);
      linhas.push("");
    }

    linhas.push("**Alternativas:**");
    linhas.push("");
    for (const a of q.alternativas) {
      const conteudo = a.texto ?? (a.visual ? descreverVisualCompacto(a.visual) : "");
      const marcas: string[] = [];
      if (a.id === r.alternativaCorreta) marcas.push("GABARITO");
      if (a.id === r.alternativaMarcada) marcas.push("SUA RESPOSTA");
      linhas.push(
        `- **${a.id})** ${conteudo}${marcas.length ? `  ← ${marcas.join(" / ")}` : ""}`,
      );
    }
    if (r.alternativaMarcada === null) {
      linhas.push("- _(deixada em branco)_");
    }
    linhas.push("");
    linhas.push(`**Gabarito comentado:** ${q.explicacao}`);
    linhas.push("");
    linhas.push("---");
    linhas.push("");
  }

  return linhas.join("\n");
}

/** Nome de arquivo estável e sem acento, para download. */
export function nomeArquivoRelatorio(d: {
  tipo: "simulado" | "pratica";
  nivel: Dificuldade | null;
  tema: TemaId | null;
  finalizadoEm: string;
}): string {
  const rotulo =
    d.tipo === "simulado" ? `simulado-${d.nivel}` : `pratica-${d.tema}`;
  const data = new Date(d.finalizadoEm)
    .toISOString()
    .slice(0, 16)
    .replace("T", "_")
    .replace(":", "h");
  return `rascunho-${rotulo}-${data}`;
}
