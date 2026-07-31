import {
  alternativasNumericas,
  arranjo,
  combinacao,
  fatorial,
  montarQuestao,
  num,
  tempoEsperado,
} from "../helpers";
import type { GeradorCtx, Questao } from "../tipos";

/**
 * Capítulo 7 da apostila — análise combinatória.
 *
 * A árvore de decisão da apostila vira os cinco casos gerados aqui:
 * combinação, permutação, arranjo, permutação com repetição e permutação
 * circular — mais o Princípio Fundamental da Contagem.
 */

const PALAVRAS_DISTINTAS = ["MARTE", "LIVRO", "PLANTA", "JUSTO", "CAMPO", "VERBO", "FILTRO"];
const PALAVRAS_REPETIDAS = [
  "BANANA",
  "ARARA",
  "MATEMATICA",
  "PARALELA",
  "SUCESSO",
  "ABACAXI",
  "CADEIRA",
  "ESTATUTO",
];

function contarLetras(palavra: string): Record<string, number> {
  const mapa: Record<string, number> = {};
  for (const l of palavra) mapa[l] = (mapa[l] ?? 0) + 1;
  return mapa;
}

function questaoPermutacaoSimples(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const usaPalavra = rng.bool();
  const palavra = rng.pick(PALAVRAS_DISTINTAS);
  const n = usaPalavra ? palavra.length : rng.int(4, nivel === "facil" ? 6 : 8);
  const correta = fatorial(n);

  const alts = alternativasNumericas(
    rng,
    correta,
    [fatorial(n - 1), fatorial(n) / n, arranjo(n, n - 1), combinacao(n, 2), Math.pow(n, 2)],
    { minimo: 1 },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "combinatoria",
      subtema: "Permutação simples",
      nivel,
      enunciado: usaPalavra
        ? `Quantos anagramas distintos tem a palavra ${palavra}?`
        : `De quantas maneiras diferentes ${n} pessoas podem formar uma fila?`,
      explicacao: usaPalavra
        ? `${palavra} tem ${n} letras, todas distintas → permutação simples: ${n}! = ${num(correta)}.`
        : `Ordem importa e todos os elementos são usados → permutação: ${n}! = ${num(correta)}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -25),
    },
    alts,
  );
}

function questaoPermutacaoRepeticao(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const palavra = rng.pick(PALAVRAS_REPETIDAS);
  const n = palavra.length;
  const contagem = contarLetras(palavra);
  const repetidas = Object.entries(contagem).filter(([, q]) => q > 1);
  const divisor = repetidas.reduce((acc, [, q]) => acc * fatorial(q), 1);
  const correta = fatorial(n) / divisor;

  const alts = alternativasNumericas(
    rng,
    correta,
    [
      fatorial(n),
      fatorial(n) / fatorial(repetidas[0]?.[1] ?? 2),
      correta * 2,
      Math.round(correta / 2),
      fatorial(n - 1) / divisor,
    ],
    { minimo: 1 },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "combinatoria",
      subtema: "Permutação com repetição",
      nivel,
      enunciado: `Quantos anagramas distintos tem a palavra ${palavra}?`,
      explicacao: `${palavra} tem ${n} letras com repetições: ${repetidas
        .map(([l, q]) => `${l}×${q}`)
        .join(", ")}. Permutação com repetição = ${n}! / (${repetidas
        .map(([, q]) => `${q}!`)
        .join(" · ")}) = ${num(fatorial(n))} / ${num(divisor)} = ${num(correta)}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 10),
    },
    alts,
  );
}

function questaoArranjo(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const p = nivel === "facil" ? 3 : rng.int(3, 4);
  const n = rng.int(p + 2, nivel === "facil" ? 10 : 13);
  const correta = arranjo(n, p);

  const cenarios: string[] = [
    `De ${n} funcionários, ${p} receberão prêmios diferentes (um para cada colocação). Quantas distribuições são possíveis?`,
    `De ${n} candidatos, quantas escolhas ordenadas de ${p} nomes (cada um para um cargo distinto) existem?`,
  ];
  if (p === 3) {
    cenarios.push(`De ${n} atletas, quantos pódios diferentes (ouro, prata e bronze) podem ser formados?`);
  }
  if (n <= 9) {
    cenarios.push(`Quantos números de ${p} algarismos distintos podem ser formados usando os dígitos de 1 a ${n}?`);
  }

  const alts = alternativasNumericas(
    rng,
    correta,
    [combinacao(n, p), arranjo(n, p - 1), arranjo(n - 1, p), Math.pow(n, p), correta + n],
    { minimo: 1 },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "combinatoria",
      subtema: "Arranjo",
      nivel,
      enunciado: rng.pick(cenarios),
      explicacao: `A ordem importa (posições diferentes) e usa-se apenas parte dos elementos → arranjo: A(${n},${p}) = ${Array.from({ length: p }, (_, i) => n - i).join(" × ")} = ${num(correta)}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -10),
    },
    alts,
  );
}

function questaoCombinacao(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const n = rng.int(6, nivel === "facil" ? 10 : 14);
  const p = rng.int(2, Math.min(5, n - 2));
  const correta = combinacao(n, p);

  const cenarios = [
    `De ${n} funcionários, quantas comissões de ${p} pessoas podem ser formadas?`,
    `Um aluno deve escolher ${p} questões entre ${n} de uma prova. Quantas escolhas são possíveis?`,
    `Quantos subconjuntos de ${p} elementos tem um conjunto de ${n} elementos?`,
    `De ${n} jogadores, quantos times de ${p} pessoas (sem posições definidas) podem ser montados?`,
  ];

  const alts = alternativasNumericas(
    rng,
    correta,
    [arranjo(n, p), combinacao(n, p + 1), combinacao(n - 1, p), combinacao(n, p) * 2, correta + n],
    { minimo: 1 },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "combinatoria",
      subtema: "Combinação",
      nivel,
      enunciado: rng.pick(cenarios),
      explicacao: `A ordem NÃO importa (trocar dois elementos de lugar não gera caso novo) → combinação: C(${n},${p}) = ${n}! / [${p}!·${n - p}!] = ${num(correta)}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel),
    },
    alts,
  );
}

function questaoCircular(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const n = rng.int(4, 8);
  const correta = fatorial(n - 1);

  const alts = alternativasNumericas(
    rng,
    correta,
    [fatorial(n), fatorial(n - 2), fatorial(n) / 2, correta * n, correta / (n - 1)],
    { minimo: 1 },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "combinatoria",
      subtema: "Permutação circular",
      nivel,
      enunciado: `De quantas maneiras ${n} pessoas podem se sentar ao redor de uma mesa redonda? (Rotações da mesma disposição contam como uma só.)`,
      explicacao: `Permutação circular = (n − 1)! = ${n - 1}! = ${num(correta)}. Fixa-se uma pessoa como referência e permutam-se as demais.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -15),
    },
    alts,
  );
}

function questaoPFC(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const usaRotas = rng.bool();
  const a = rng.int(3, 7);
  const b = rng.int(3, 8);
  const c = nivel === "dificil" ? rng.int(2, 5) : 1;
  const correta = a * b * c;

  const enunciado = usaRotas
    ? `Há ${a} rotas de A para B, ${b} rotas de B para C${c > 1 ? ` e ${c} rotas de C para D` : ""}. Quantos caminhos diferentes existem de A até ${c > 1 ? "D" : "C"}?`
    : `Um cardápio tem ${a} entradas, ${b} pratos principais${c > 1 ? ` e ${c} sobremesas` : ""}. Quantas refeições diferentes podem ser montadas escolhendo um item de cada?`;

  const alts = alternativasNumericas(
    rng,
    correta,
    [a + b + c, a * b, correta + a, correta - b, (a + b) * c],
    { minimo: 1 },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "combinatoria",
      subtema: "Princípio Fundamental da Contagem",
      nivel,
      enunciado,
      explicacao: `Decisões independentes se multiplicam ("e"): ${a} × ${b}${c > 1 ? ` × ${c}` : ""} = ${num(correta)}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -25),
    },
    alts,
  );
}

function questaoSenha(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const digitos = rng.int(3, 5);
  const distintos = rng.bool(0.6);
  const correta = distintos ? arranjo(10, digitos) : Math.pow(10, digitos);

  const alts = alternativasNumericas(
    rng,
    correta,
    [
      distintos ? Math.pow(10, digitos) : arranjo(10, digitos),
      arranjo(9, digitos),
      combinacao(10, digitos),
      correta / 10,
      correta - 100,
    ],
    { minimo: 1 },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "combinatoria",
      subtema: "Senhas e códigos",
      nivel,
      enunciado: `Quantas senhas de ${digitos} dígitos ${distintos ? "distintos " : ""}podem ser formadas com os algarismos de 0 a 9?`,
      explicacao: distintos
        ? `Ordem importa e não há repetição → arranjo: ${Array.from({ length: digitos }, (_, i) => 10 - i).join(" × ")} = ${num(correta)}.`
        : `Cada posição tem 10 opções independentes → 10^${digitos} = ${num(correta)}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -15),
    },
    alts,
  );
}

export function gerarCombinatoria(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const opcoes: (() => Questao)[] =
    nivel === "facil"
      ? [
          () => questaoPermutacaoSimples(ctx),
          () => questaoPFC(ctx),
          () => questaoCombinacao(ctx),
          () => questaoArranjo(ctx),
        ]
      : nivel === "medio"
        ? [
            () => questaoCombinacao(ctx),
            () => questaoArranjo(ctx),
            () => questaoPermutacaoRepeticao(ctx),
            () => questaoCircular(ctx),
            () => questaoSenha(ctx),
          ]
        : [
            () => questaoPermutacaoRepeticao(ctx),
            () => questaoPermutacaoRepeticao(ctx),
            () => questaoCircular(ctx),
            () => questaoArranjo(ctx),
            () => questaoCombinacao(ctx),
            () => questaoSenha(ctx),
          ];
  return rng.pick(opcoes)();
}
