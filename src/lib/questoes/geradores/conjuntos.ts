import { alternativasNumericas, montarQuestao, tempoEsperado } from "../helpers";
import type { GeradorCtx, Questao } from "../tipos";

/**
 * Capítulo 6 da apostila — conjuntos e diagramas de Venn.
 *
 * Os valores são sorteados por REGIÃO do diagrama (só A, só B, interseção,
 * nenhum), e os totais do enunciado são derivados delas. Isso garante que
 * todo enunciado gerado é consistente e que nenhuma região fica negativa.
 */

interface Contexto {
  populacao: string;
  a: string;
  b: string;
  c: string;
  verbo: string;
}

const CONTEXTOS: Contexto[] = [
  { populacao: "alunos", a: "inglês", b: "espanhol", c: "francês", verbo: "falam" },
  { populacao: "devs", a: "Node", b: "Python", c: "Go", verbo: "usam" },
  { populacao: "funcionários", a: "Git", b: "Docker", c: "Kubernetes", verbo: "sabem" },
  { populacao: "pessoas", a: "futebol", b: "basquete", c: "vôlei", verbo: "gostam de" },
  { populacao: "clientes", a: "o plano anual", b: "o plano mensal", c: "o plano corporativo", verbo: "assinam" },
  { populacao: "estudantes", a: "cálculo", b: "álgebra", c: "estatística", verbo: "cursam" },
];

function questaoDoisConjuntos(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const c = rng.pick(CONTEXTOS);

  const ambos = rng.int(5, 30);
  const soA = rng.int(10, 45);
  const soB = rng.int(8, 40);
  const nenhum = rng.int(nivel === "facil" ? 5 : 0, 30);

  const A = soA + ambos;
  const B = soB + ambos;
  const peloMenosUm = soA + soB + ambos;
  const total = peloMenosUm + nenhum;

  const pergunta = rng.pick(
    nivel === "facil"
      ? (["nenhum", "peloMenosUm"] as const)
      : (["nenhum", "peloMenosUm", "soA", "total"] as const),
  );

  const dados =
    pergunta === "total"
      ? [
          `${A} ${c.verbo} ${c.a}`,
          `${B} ${c.verbo} ${c.b}`,
          `${ambos} ${c.verbo} os dois`,
          `${nenhum} não ${c.verbo} nenhum dos dois`,
        ]
      : [
          `total de ${total} ${c.populacao}`,
          `${A} ${c.verbo} ${c.a}`,
          `${B} ${c.verbo} ${c.b}`,
          `${ambos} ${c.verbo} os dois`,
        ];

  const alvo = {
    nenhum: {
      valor: nenhum,
      enunciado: `Quantos não ${c.verbo} nenhum dos dois?`,
      explicacao: `|A ∪ B| = ${A} + ${B} − ${ambos} = ${peloMenosUm} ${c.verbo} pelo menos um. Logo ${total} − ${peloMenosUm} = ${nenhum} não ${c.verbo} nenhum.`,
      distratores: [total - A - B, peloMenosUm, total - peloMenosUm + ambos, nenhum + ambos, nenhum - ambos],
    },
    peloMenosUm: {
      valor: peloMenosUm,
      enunciado: `Quantos ${c.verbo} pelo menos um dos dois?`,
      explicacao: `Fórmula da união: |A ∪ B| = |A| + |B| − |A ∩ B| = ${A} + ${B} − ${ambos} = ${peloMenosUm}.`,
      distratores: [A + B, A + B - 2 * ambos, peloMenosUm + ambos, total - nenhum + ambos, peloMenosUm - ambos],
    },
    soA: {
      valor: soA,
      enunciado: `Quantos ${c.verbo} apenas ${c.a}?`,
      explicacao: `Só ${c.a} = |A| − |A ∩ B| = ${A} − ${ambos} = ${soA}. Preencha sempre do centro para fora: primeiro a interseção, depois os exclusivos.`,
      distratores: [A, soB, soA + ambos, A - 2 * ambos, soA + nenhum],
    },
    total: {
      valor: total,
      enunciado: `Quantos ${c.populacao} há no total?`,
      explicacao: `Pelo menos um: ${A} + ${B} − ${ambos} = ${peloMenosUm}. Somando os ${nenhum} que não ${c.verbo} nenhum: ${peloMenosUm} + ${nenhum} = ${total}.`,
      distratores: [A + B + nenhum, peloMenosUm, total - ambos, total + ambos, A + B],
    },
  }[pergunta];

  const alts = alternativasNumericas(rng, alvo.valor, alvo.distratores, { minimo: 0 });

  return montarQuestao(
    {
      id: ctx.id,
      tema: "conjuntos",
      subtema: "União de dois conjuntos",
      nivel,
      enunciado: `Numa pesquisa com ${c.populacao}: ${dados.join("; ")}. ${alvo.enunciado}`,
      visual: {
        kind: "venn",
        rotulos: [c.a, c.b],
        regioes: { A: "?", B: "?", AB: String(ambos) },
        fora: pergunta === "nenhum" ? "?" : String(nenhum),
      },
      explicacao: alvo.explicacao,
      tempoEsperadoSegundos: tempoEsperado(nivel, -5),
    },
    alts,
  );
}

function questaoTresConjuntos(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const c = rng.pick(CONTEXTOS);

  // Sorteia as 7 regiões internas — assim nada fica negativo.
  const abc = rng.int(3, 12);
  const ab = rng.int(2, 15);
  const ac = rng.int(2, 15);
  const bc = rng.int(2, 15);
  const soA = rng.int(8, 30);
  const soB = rng.int(6, 28);
  const soC = rng.int(5, 25);
  const nenhum = rng.int(0, 20);

  const A = soA + ab + ac + abc;
  const B = soB + ab + bc + abc;
  const C = soC + ac + bc + abc;
  const AB = ab + abc;
  const AC = ac + abc;
  const BC = bc + abc;
  const uniao = A + B + C - AB - AC - BC + abc;
  const total = uniao + nenhum;

  const pergunta = rng.pick(["uniao", "nenhum", "soA", "exatamenteUm"] as const);
  const exatamenteUm = soA + soB + soC;

  const alvo = {
    uniao: {
      valor: uniao,
      enunciado: `Quantos ${c.verbo} pelo menos uma das três opções?`,
      explicacao: `|A∪B∪C| = |A|+|B|+|C| − |A∩B| − |A∩C| − |B∩C| + |A∩B∩C| = ${A}+${B}+${C} − ${AB} − ${AC} − ${BC} + ${abc} = ${uniao}.`,
      distratores: [A + B + C, A + B + C - AB - AC - BC, uniao + abc, uniao - abc, total],
    },
    nenhum: {
      valor: nenhum,
      enunciado: `Quantos não ${c.verbo} nenhuma das três?`,
      explicacao: `Primeiro a união: ${A}+${B}+${C} − ${AB} − ${AC} − ${BC} + ${abc} = ${uniao}. Depois: ${total} − ${uniao} = ${nenhum}.`,
      distratores: [total - A - B - C, nenhum + abc, uniao, total - uniao + abc, nenhum + ab],
    },
    soA: {
      valor: soA,
      enunciado: `Quantos ${c.verbo} apenas ${c.a}?`,
      explicacao: `Comece pela interseção tripla (${abc}) e vá subtraindo para fora: só A = |A| − |A∩B| − |A∩C| + |A∩B∩C| = ${A} − ${AB} − ${AC} + ${abc} = ${soA}.`,
      distratores: [A - AB - AC, A - AB, soA + abc, soA - abc, A - abc],
    },
    exatamenteUm: {
      valor: exatamenteUm,
      enunciado: `Quantos ${c.verbo} exatamente uma das três opções?`,
      explicacao: `Só A = ${soA}, só B = ${soB}, só C = ${soC}. Somando as três regiões exclusivas: ${soA} + ${soB} + ${soC} = ${exatamenteUm}.`,
      distratores: [uniao, exatamenteUm + abc, exatamenteUm - abc, uniao - abc, exatamenteUm + ab],
    },
  }[pergunta];

  const alts = alternativasNumericas(rng, alvo.valor, alvo.distratores, { minimo: 0 });

  const dados = [
    `${A} ${c.verbo} ${c.a}`,
    `${B} ${c.verbo} ${c.b}`,
    `${C} ${c.verbo} ${c.c}`,
    `${AB} ${c.verbo} ${c.a} e ${c.b}`,
    `${AC} ${c.verbo} ${c.a} e ${c.c}`,
    `${BC} ${c.verbo} ${c.b} e ${c.c}`,
    `${abc} ${c.verbo} as três`,
  ];
  if (pergunta !== "nenhum") dados.push(`${nenhum} não ${c.verbo} nenhuma`);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "conjuntos",
      subtema: "União de três conjuntos",
      nivel,
      enunciado: `Numa pesquisa com ${total} ${c.populacao}: ${dados.join("; ")}. ${alvo.enunciado}`,
      visual: {
        kind: "venn",
        rotulos: [c.a, c.b, c.c],
        regioes: { A: "?", B: "?", C: "?", AB: "?", AC: "?", BC: "?", ABC: String(abc) },
        fora: pergunta === "nenhum" ? "?" : String(nenhum),
      },
      explicacao: alvo.explicacao,
      tempoEsperadoSegundos: tempoEsperado(nivel, 25),
    },
    alts,
  );
}

function questaoComplemento(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const c = rng.pick(CONTEXTOS);
  const total = rng.int(60, 240);
  const A = rng.int(20, total - 15);
  const correta = total - A;

  const alts = alternativasNumericas(
    rng,
    correta,
    [A, total - A - 1, total - A + 1, total, A - correta],
    { minimo: 0 },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "conjuntos",
      subtema: "Complemento",
      nivel,
      enunciado: `Num grupo de ${total} ${c.populacao}, ${A} ${c.verbo} ${c.a}. Quantos NÃO ${c.verbo} ${c.a}?`,
      explicacao: `O complemento de A é "total − |A|" = ${total} − ${A} = ${correta}. Atenção à palavra de comando "NÃO".`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -30),
    },
    alts,
  );
}

export function gerarConjunto(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const opcoes: (() => Questao)[] =
    nivel === "facil"
      ? [
          () => questaoDoisConjuntos(ctx),
          () => questaoDoisConjuntos(ctx),
          () => questaoComplemento(ctx),
        ]
      : nivel === "medio"
        ? [
            () => questaoDoisConjuntos(ctx),
            () => questaoDoisConjuntos(ctx),
            () => questaoTresConjuntos(ctx),
          ]
        : [() => questaoTresConjuntos(ctx), () => questaoTresConjuntos(ctx), () => questaoDoisConjuntos(ctx)];
  return rng.pick(opcoes)();
}
