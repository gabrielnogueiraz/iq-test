import {
  ALFABETO,
  alternativasNumericas,
  alternativasTexto,
  fatorial,
  letraDaPosicao,
  montarQuestao,
  num,
  tempoEsperado,
} from "../helpers";
import type { Dificuldade, GeradorCtx, Questao, Rng } from "../tipos";

/**
 * Capítulo 1 da apostila — sequências numéricas e de letras.
 *
 * Cada família implementa a regra literal descrita na apostila (PA, PG,
 * Fibonacci, triangulares, quadrados, cubos, diferença variável, recursiva
 * composta, intercaladas, primos, fatoriais) e sabe produzir tanto os termos
 * quanto os erros típicos que viram distratores.
 */

interface Familia {
  subtema: string;
  /** Termos visíveis na questão. */
  termos: number[];
  /** Termo de índice n (1-based). */
  termo: (n: number) => number;
  /** Explicação da regra, já com números concretos. */
  regra: string;
  /** Erros clássicos que geram distratores plausíveis. */
  distratores: (proximoIdx: number) => number[];
  /** Permite perguntar o n-ésimo termo distante (fórmula fechada). */
  formulaFechada?: boolean;
  /**
   * Maior n aceitável para a pergunta de "n-ésimo termo". Sem isso, PG e
   * fatoriais estourariam a precisão de ponto flutuante e produziriam
   * alternativas impossíveis de calcular na prova.
   */
  maxN?: number;
}

const PRIMOS = [
  2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71,
];

function pa(rng: Rng, nivel: Dificuldade): Familia {
  const decrescente = nivel !== "facil" && rng.bool(0.3);
  const r = decrescente
    ? -rng.int(2, 9)
    : rng.int(2, nivel === "facil" ? 7 : 13);
  const a1 = decrescente ? rng.int(60, 140) : rng.int(2, nivel === "facil" ? 12 : 40);
  const termo = (n: number) => a1 + (n - 1) * r;
  return {
    subtema: "Progressão aritmética",
    termos: [1, 2, 3, 4, 5].map(termo),
    termo,
    regra: `PA de razão r = ${num(r)}: aₙ = ${num(a1)} + (n − 1) × ${num(r)}.`,
    distratores: (i) => [termo(i) + r, termo(i) - r, termo(i) + 1, termo(i) - 1, termo(i) + 2 * r],
    formulaFechada: true,
  };
}

function pg(rng: Rng, nivel: Dificuldade): Familia {
  const q = nivel === "facil" ? rng.pick([2, 3]) : rng.pick([2, 3, 4, 2, 3]);
  const a1 = rng.int(1, nivel === "facil" ? 5 : 9);
  const termo = (n: number) => a1 * Math.pow(q, n - 1);
  return {
    subtema: "Progressão geométrica",
    termos: [1, 2, 3, 4, 5].map(termo),
    termo,
    maxN: Math.max(6, Math.floor(Math.log(60000 / a1) / Math.log(q)) + 1),
    regra: `PG de razão q = ${q}: aₙ = ${a1} × ${q}^(n−1).`,
    distratores: (i) => [
      termo(i - 1) * (q + 1),
      termo(i - 1) + (termo(i - 1) - termo(i - 2)),
      termo(i) + termo(i - 1),
      termo(i) - termo(i - 1),
      termo(i) + q,
    ],
    formulaFechada: true,
  };
}

function fibonacci(rng: Rng): Familia {
  const a = rng.int(1, 4);
  const b = rng.int(a, a + 4);
  const cache = [a, b];
  const termo = (n: number) => {
    while (cache.length < n) cache.push(cache[cache.length - 1] + cache[cache.length - 2]);
    return cache[n - 1];
  };
  return {
    subtema: "Fibonacci",
    termos: [1, 2, 3, 4, 5, 6].map(termo),
    termo,
    regra: "Cada termo é a soma dos dois anteriores (padrão de Fibonacci).",
    distratores: (i) => [
      termo(i - 1) * 2,
      termo(i) + termo(i - 1),
      termo(i) - termo(i - 2),
      termo(i) + 1,
      termo(i) - 1,
    ],
  };
}

function triangulares(rng: Rng): Familia {
  const k = rng.int(0, 3);
  const termo = (n: number) => ((n + k) * (n + k + 1)) / 2;
  return {
    subtema: "Números triangulares",
    termos: [1, 2, 3, 4, 5].map(termo),
    termo,
    regra: `Números triangulares: as diferenças crescem de 1 em 1 (aₙ = m(m+1)/2, com m = n + ${k}).`,
    distratores: (i) => [
      termo(i - 1) + (termo(i - 1) - termo(i - 2)),
      termo(i) + 1,
      termo(i) - 1,
      termo(i) + (i + k),
      termo(i) - (i + k),
    ],
    formulaFechada: true,
  };
}

function quadrados(rng: Rng): Familia {
  const k = rng.int(0, 3);
  const c = rng.pick([0, 0, 1, -1, 2]);
  const termo = (n: number) => Math.pow(n + k, 2) + c;
  return {
    subtema: c === 0 ? "Quadrados perfeitos" : "Quadrados deslocados",
    termos: [1, 2, 3, 4, 5].map(termo),
    termo,
    regra:
      c === 0
        ? `Quadrados perfeitos: aₙ = (n + ${k})².`
        : `Padrão n² deslocado: aₙ = (n + ${k})² ${c > 0 ? "+" : "−"} ${Math.abs(c)}.`,
    distratores: (i) => [
      termo(i - 1) + (termo(i - 1) - termo(i - 2)),
      termo(i) + 1,
      termo(i) - 1,
      termo(i) + 2,
      Math.pow(i + k + 1, 2) + c,
    ],
    formulaFechada: true,
  };
}

function cubos(rng: Rng): Familia {
  const k = rng.int(0, 1);
  const termo = (n: number) => Math.pow(n + k, 3);
  return {
    subtema: "Cubos perfeitos",
    termos: [1, 2, 3, 4].map(termo),
    termo,
    maxN: 20 - k,
    regra: `Cubos perfeitos: aₙ = (n + ${k})³.`,
    distratores: (i) => [
      termo(i) - Math.pow(i + k, 2),
      termo(i) + Math.pow(i + k, 2),
      termo(i - 1) * 2,
      termo(i) + 1,
      termo(i) - 1,
    ],
    formulaFechada: true,
  };
}

function diferencaVariavel(rng: Rng): Familia {
  const a1 = rng.int(60, 140);
  const d0 = rng.int(8, 14);
  const termo = (n: number) => {
    let v = a1;
    for (let i = 1; i < n; i++) v -= d0 - (i - 1);
    return v;
  };
  return {
    subtema: "Diferença variável",
    termos: [1, 2, 3, 4, 5].map(termo),
    termo,
    regra: `As diferenças diminuem de 1 em 1: −${d0}, −${d0 - 1}, −${d0 - 2}, …`,
    distratores: (i) => [
      termo(i - 1) - (d0 - (i - 2)),
      termo(i) - 1,
      termo(i) + 1,
      termo(i) - 2,
      termo(i) + 2,
    ],
  };
}

function recursivaComposta(rng: Rng): Familia {
  const k = rng.pick([2, 2, 3]);
  const c = rng.pick([1, 1, 2, -1, 3]);
  const a1 = rng.int(1, 4);
  const cache = [a1];
  const termo = (n: number) => {
    while (cache.length < n) cache.push(cache[cache.length - 1] * k + c);
    return cache[n - 1];
  };
  return {
    subtema: "Recursiva composta",
    termos: [1, 2, 3, 4, 5].map(termo),
    termo,
    regra: `Cada termo = ${k === 2 ? "dobro" : "triplo"} do anterior ${c >= 0 ? "+" : "−"} ${Math.abs(c)}.`,
    distratores: (i) => [
      termo(i - 1) * k,
      termo(i - 1) * k + 2 * c,
      termo(i) + c,
      termo(i) - c,
      termo(i - 1) * (k + 1) + c,
    ],
  };
}

function intercaladas(rng: Rng): Familia {
  const a1 = rng.int(2, 10);
  const r1 = rng.int(2, 6);
  const b1 = rng.int(a1 + 3, a1 + 20);
  const r2 = rng.bool(0.35) ? -rng.int(1, 4) : rng.int(2, 8);
  const termo = (n: number) => {
    const i = Math.floor((n - 1) / 2);
    return n % 2 === 1 ? a1 + i * r1 : b1 + i * r2;
  };
  return {
    subtema: "Sequências intercaladas",
    termos: [1, 2, 3, 4, 5, 6].map(termo),
    termo,
    regra: `Duas sequências alternadas: posições ímpares formam PA de razão ${num(r1)} e posições pares, PA de razão ${num(r2)}.`,
    distratores: (i) => [
      termo(i - 1) + r1,
      termo(i - 2) + r2,
      termo(i) + 1,
      termo(i) - 1,
      termo(i) + r1,
    ],
  };
}

function primos(rng: Rng): Familia {
  const inicio = rng.int(0, 6);
  const termo = (n: number) => PRIMOS[inicio + n - 1];
  return {
    subtema: "Números primos",
    termos: [1, 2, 3, 4, 5].map(termo),
    termo,
    regra: "A sequência lista números primos consecutivos.",
    distratores: (i) => [
      termo(i) - 1,
      termo(i) + 1,
      termo(i - 1) + (termo(i - 1) - termo(i - 2)),
      termo(i) + 2,
      termo(i) - 2,
    ],
  };
}

function fatoriais(rng: Rng): Familia {
  const k = rng.int(0, 1);
  const termo = (n: number) => fatorial(n + k);
  return {
    subtema: "Fatoriais",
    termos: [1, 2, 3, 4, 5].map(termo),
    termo,
    maxN: 9 - k,
    regra: `Fatoriais: aₙ = (n + ${k})!  — cada termo é o anterior multiplicado por n crescente.`,
    distratores: (i) => [
      termo(i - 1) * (i + k - 1),
      termo(i - 1) * (i + k + 1),
      termo(i) - termo(i - 1),
      termo(i) + termo(i - 1),
      termo(i - 1) * 2,
    ],
    formulaFechada: true,
  };
}

function quadradoMaisLinear(rng: Rng): Familia {
  const b = rng.pick([1, 1, 2, 3]);
  const termo = (n: number) => n * n + b * n;
  return {
    subtema: "Padrão n² + kn",
    termos: [1, 2, 3, 4, 5].map(termo),
    termo,
    regra: `Padrão aₙ = n² + ${b}n — as diferenças crescem em PA de razão 2.`,
    distratores: (i) => [
      termo(i - 1) + (termo(i - 1) - termo(i - 2)),
      termo(i) + 1,
      termo(i) - 1,
      termo(i) + 2,
      termo(i) - 2,
    ],
    formulaFechada: true,
  };
}

const FAMILIAS: Record<Dificuldade, ((rng: Rng, nivel: Dificuldade) => Familia)[]> = {
  facil: [pa, pg, quadrados, triangulares, (r) => cubos(r)],
  medio: [
    pa,
    pg,
    (r) => fibonacci(r),
    (r) => triangulares(r),
    (r) => quadradoMaisLinear(r),
    (r) => diferencaVariavel(r),
    (r) => primos(r),
  ],
  dificil: [
    (r) => recursivaComposta(r),
    (r) => intercaladas(r),
    (r) => fatoriais(r),
    (r) => fibonacci(r),
    (r) => diferencaVariavel(r),
    pg,
  ],
};

function questaoNumerica(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const familia = rng.pick(FAMILIAS[nivel])(rng, nivel);
  const visiveis = familia.termos;
  const proximoIdx = visiveis.length + 1;

  // Modo da pergunta: próximo termo, n-ésimo termo distante ou posição de um termo.
  const modos: ("proximo" | "nesimo" | "posicao")[] =
    nivel === "facil"
      ? ["proximo", "proximo", "proximo", "nesimo"]
      : nivel === "medio"
        ? ["proximo", "proximo", "nesimo"]
        : ["proximo", "nesimo", "posicao"];
  let modo = rng.pick(modos);
  if ((modo === "nesimo" || modo === "posicao") && !familia.formulaFechada) modo = "proximo";
  if (modo === "posicao" && familia.subtema !== "Progressão aritmética") modo = "nesimo";

  const suporte = [`${visiveis.map(num).join(",  ")},  ...`];

  if (modo === "nesimo") {
    const desejado =
      nivel === "facil" ? rng.int(9, 16) : nivel === "medio" ? rng.int(18, 30) : rng.int(28, 45);
    const n = Math.max(7, Math.min(desejado, familia.maxN ?? 60));
    const correta = familia.termo(n);
    const alts = alternativasNumericas(rng, correta, [
      familia.termo(n + 1),
      familia.termo(n - 1),
      correta + 1,
      correta - 1,
      familia.termo(n) + (familia.termo(2) - familia.termo(1)),
    ]);
    return montarQuestao(
      {
        id: ctx.id,
        tema: "sequencias",
        subtema: familia.subtema,
        nivel,
        enunciado: `Considere a sequência abaixo. Qual é o ${n}º termo?`,
        suporte,
        explicacao: `${familia.regra} Aplicando para n = ${n}: a${n} = ${num(correta)}.`,
        tempoEsperadoSegundos: tempoEsperado(nivel, 10),
      },
      alts,
    );
  }

  if (modo === "posicao") {
    const n = rng.int(20, 45);
    const alvo = familia.termo(n);
    const alts = alternativasNumericas(rng, n, [n + 1, n - 1, n + 2, n - 2, n + 5], {
      minimo: 1,
    });
    return montarQuestao(
      {
        id: ctx.id,
        tema: "sequencias",
        subtema: `${familia.subtema} — posição do termo`,
        nivel,
        enunciado: `Na sequência abaixo, qual é a posição do termo ${num(alvo)}?`,
        suporte,
        explicacao: `${familia.regra} Resolvendo aₙ = ${num(alvo)} obtém-se n = ${n}.`,
        tempoEsperadoSegundos: tempoEsperado(nivel, 15),
      },
      alts,
    );
  }

  const correta = familia.termo(proximoIdx);
  const alts = alternativasNumericas(rng, correta, familia.distratores(proximoIdx));
  return montarQuestao(
    {
      id: ctx.id,
      tema: "sequencias",
      subtema: familia.subtema,
      nivel,
      enunciado: "Qual é o próximo termo da sequência?",
      suporte,
      explicacao: `${familia.regra} Logo, o próximo termo é ${num(correta)}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel),
    },
    alts,
  );
}

/**
 * Converte posições candidatas em letras válidas, descartando o que sai do
 * alfabeto (1–26) ou coincide com a resposta. Sem esse filtro, um distrator em
 * 27 daria a volta e viraria "A", podendo colidir com a própria série.
 */
function posicoesDeDistratores(corretaPos: number, candidatas: number[]): string[] {
  const vistos = new Set<number>([corretaPos]);
  const saida: string[] = [];
  for (const p of candidatas) {
    if (p < 1 || p > 26 || vistos.has(p)) continue;
    vistos.add(p);
    saida.push(letraDaPosicao(p));
  }
  return saida;
}

function questaoLetras(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;

  if (nivel === "dificil" && rng.bool(0.55)) {
    // Duas séries de letras intercaladas: uma sobe, outra desce.
    // Limites: a série ímpar vai até p1 + 3·r1 (a resposta) e a par até
    // p2 + 2·r2 — ambos precisam ficar dentro de 1–26.
    const r1 = rng.int(1, 3);
    const p1 = rng.int(3, Math.min(10, 26 - 3 * r1));
    const r2 = -rng.int(1, 3);
    const p2 = rng.int(Math.max(18, 1 - 2 * r2), 24);
    const posicao = (n: number) => {
      const i = Math.floor((n - 1) / 2);
      return n % 2 === 1 ? p1 + i * r1 : p2 + i * r2;
    };
    const visiveis = [1, 2, 3, 4, 5, 6].map((n) => letraDaPosicao(posicao(n)));
    const corretaPos = posicao(7);
    const correta = letraDaPosicao(corretaPos);
    const alts = alternativasTexto(
      rng,
      correta,
      posicoesDeDistratores(corretaPos, [
        corretaPos + 1,
        corretaPos - 1,
        posicao(6) + r2,
        corretaPos + r1,
        corretaPos + 2,
        corretaPos - 2,
        corretaPos + 3,
      ]),
    );
    return montarQuestao(
      {
        id: ctx.id,
        tema: "sequencias",
        subtema: "Letras intercaladas",
        nivel,
        enunciado: "Qual é a próxima letra da série?",
        suporte: [`${visiveis.join(",  ")},  ...`],
        explicacao: `Convertendo para posições no alfabeto (A=1 … Z=26): ${visiveis
          .map((l, i) => `${l}=${posicao(i + 1)}`)
          .join(", ")}. São duas séries alternadas — posições ímpares somam ${r1} e posições pares somam ${r2}. A próxima ocupa a posição ${corretaPos} → ${correta}.`,
        tempoEsperadoSegundos: tempoEsperado(nivel),
      },
      alts,
    );
  }

  // Série única de letras: PA de posições, ou salto crescente (triangular).
  //
  // As faixas são escolhidas para que TODA a série — os 5 termos visíveis e a
  // resposta — caiba em A–Z. Sem isso a série passaria de 26 e daria a volta no
  // alfabeto, produzindo uma questão sem resposta correta.
  const usaTriangular = nivel !== "facil" && rng.bool(0.4);
  // Triangular: posicao(6) = inicio + 15 → inicio ≤ 11.
  // PA: posicao(6) = inicio + 5r → inicio ≤ 26 − 5r.
  const razao = usaTriangular ? 0 : rng.int(2, nivel === "facil" ? 4 : 5);
  const inicio = usaTriangular ? rng.int(1, 11) : rng.int(1, 26 - 5 * razao);
  const posicao = (n: number) =>
    usaTriangular ? inicio + ((n - 1) * n) / 2 : inicio + (n - 1) * razao;

  const visiveis = [1, 2, 3, 4, 5].map((n) => letraDaPosicao(posicao(n)));
  const corretaPos = posicao(6);
  const correta = letraDaPosicao(corretaPos);
  const alts = alternativasTexto(
    rng,
    correta,
    posicoesDeDistratores(corretaPos, [
      corretaPos + 1,
      corretaPos - 1,
      corretaPos + 2,
      corretaPos - 2,
      posicao(5) + (usaTriangular ? 5 : razao - 1),
      corretaPos + 3,
      corretaPos - 3,
    ]),
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "sequencias",
      subtema: usaTriangular ? "Letras com salto crescente" : "Letras em PA",
      nivel,
      enunciado: "Qual letra continua a série?",
      suporte: [`${visiveis.join(",  ")},  ...`],
      explicacao: `Convertendo para posições no alfabeto: ${visiveis
        .map((l, i) => `${l}=${posicao(i + 1)}`)
        .join(", ")}. ${
        usaTriangular
          ? "Os saltos crescem 1, 2, 3, 4, 5 (números triangulares)."
          : `É uma PA de razão ${razao}.`
      } A próxima posição é ${corretaPos} → ${correta} (alfabeto: ${ALFABETO}).`,
      tempoEsperadoSegundos: tempoEsperado(nivel),
    },
    alts,
  );
}

export function gerarSequencia(ctx: GeradorCtx): Questao {
  return ctx.rng.bool(0.27) ? questaoLetras(ctx) : questaoNumerica(ctx);
}
