import { criarRng } from "./rng";
import { gerarArgumento } from "./geradores/argumentos";
import { gerarClassico } from "./geradores/classicos";
import { gerarCombinatoria } from "./geradores/combinatoria";
import { gerarConjunto } from "./geradores/conjuntos";
import { gerarDomino } from "./geradores/dominos";
import { gerarMatriz } from "./geradores/matrizes";
import { gerarProbabilidade } from "./geradores/probabilidade";
import { gerarProposicao } from "./geradores/proposicoes";
import { gerarRelogio } from "./geradores/relogios";
import { gerarSequencia } from "./geradores/sequencias";
import { CONFIG_PRATICA, CONFIG_SIMULADO, TEMAS } from "./temas";
import type { Dificuldade, Gerador, Questao, TemaId } from "./tipos";

export const GERADORES: Record<TemaId, Gerador> = {
  sequencias: gerarSequencia,
  relogios: gerarRelogio,
  matrizes: gerarMatriz,
  dominos: gerarDomino,
  argumentos: gerarArgumento,
  proposicoes: gerarProposicao,
  conjuntos: gerarConjunto,
  combinatoria: gerarCombinatoria,
  probabilidade: gerarProbabilidade,
  classicos: gerarClassico,
};

export function gerarQuestao(
  tema: TemaId,
  nivel: Dificuldade,
  seed: string,
): Questao {
  return GERADORES[tema]({ nivel, rng: criarRng(seed), id: seed });
}

/** Chave usada para detectar questões repetidas dentro da mesma sessão. */
function assinatura(q: Questao): string {
  // Duas questões com o mesmo enunciado (mesmo com distratores diferentes)
  // não podem coexistir numa sessão — o que identifica a questão é o problema
  // apresentado, não o conjunto de alternativas.
  return [
    q.enunciado,
    (q.suporte ?? []).join("~"),
    JSON.stringify(q.visual ?? null),
  ].join("|");
}

function gerarSemRepetir(
  tema: TemaId,
  nivel: Dificuldade,
  seedBase: string,
  vistas: Set<string>,
): Questao {
  let questao = gerarQuestao(tema, nivel, seedBase);
  for (let tentativa = 1; tentativa < 25 && vistas.has(assinatura(questao)); tentativa++) {
    questao = gerarQuestao(tema, nivel, `${seedBase}#${tentativa}`);
  }
  vistas.add(assinatura(questao));
  return questao;
}

/**
 * Simulado completo: 40 questões, distribuídas entre os 10 temas na proporção
 * declarada em `TEMAS` (sequências e argumentos com mais peso, conforme a
 * frequência relatada na prova real da Levty).
 */
export function gerarSimulado(nivel: Dificuldade, seed: string): Questao[] {
  const rng = criarRng(`simulado:${seed}:${nivel}`);
  const vistas = new Set<string>();
  const questoes: Questao[] = [];

  for (const tema of TEMAS) {
    for (let i = 0; i < tema.questoesNoSimulado; i++) {
      questoes.push(
        gerarSemRepetir(tema.id, nivel, `${seed}:${nivel}:${tema.id}:${i}`, vistas),
      );
    }
  }

  // Embaralha para que os temas não venham em blocos, como na prova real.
  const embaralhadas = rng.shuffle(questoes).slice(0, CONFIG_SIMULADO.questoes);
  return embaralhadas.map((q, i) => ({ ...q, id: `q${i + 1}` }));
}

/**
 * Prática por tema: 10 questões do mesmo tema, com dificuldade crescente
 * (3 fáceis, 4 médias, 3 difíceis) para cobrir todas as variações.
 */
export function gerarPratica(tema: TemaId, seed: string): Questao[] {
  const vistas = new Set<string>();
  const plano: Dificuldade[] = [
    "facil",
    "facil",
    "facil",
    "medio",
    "medio",
    "medio",
    "medio",
    "dificil",
    "dificil",
    "dificil",
  ];
  const questoes = plano
    .slice(0, CONFIG_PRATICA.questoes)
    .map((nivel, i) => gerarSemRepetir(tema, nivel, `${seed}:${tema}:${nivel}:${i}`, vistas));
  return questoes.map((q, i) => ({ ...q, id: `q${i + 1}` }));
}

export * from "./tipos";
export * from "./temas";
