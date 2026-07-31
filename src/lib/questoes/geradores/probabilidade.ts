import {
  alternativasNumericas,
  fracao,
  mdc,
  montarAlternativas,
  montarQuestao,
  num,
  tempoEsperado,
} from "../helpers";
import type { GeradorCtx, Questao, Rng } from "../tipos";

/**
 * Capítulo 8 da apostila — probabilidade e estatística básica.
 *
 * Todas as probabilidades são calculadas por contagem exata de casos
 * favoráveis/possíveis (nada de aproximação), e as alternativas são frações
 * já simplificadas.
 */

/** Monta alternativas de fração garantindo que nenhuma se repita após simplificar. */
function alternativasFracao(
  rng: Rng,
  correta: [number, number],
  candidatos: [number, number][],
  quantidade = 5,
) {
  const chave = ([n, d]: [number, number]) => {
    const g = mdc(n, d) || 1;
    return `${n / g}/${d / g}`;
  };
  const vistos = new Set([chave(correta)]);
  const escolhidos: [number, number][] = [];
  for (const c of candidatos) {
    if (escolhidos.length >= quantidade - 1) break;
    if (c[1] === 0 || c[0] < 0 || c[0] > c[1]) continue;
    const k = chave(c);
    if (vistos.has(k)) continue;
    vistos.add(k);
    escolhidos.push(c);
  }
  return montarAlternativas(rng, [
    { texto: fracao(correta[0], correta[1]), correta: true },
    ...escolhidos.map((c) => ({ texto: fracao(c[0], c[1]), correta: false })),
  ]);
}

function questaoSomaDados(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const soma = rng.int(4, 10);
  let favoraveis = 0;
  const pares: string[] = [];
  for (let a = 1; a <= 6; a++) {
    for (let b = 1; b <= 6; b++) {
      if (a + b === soma) {
        favoraveis++;
        pares.push(`(${a},${b})`);
      }
    }
  }
  const alts = alternativasFracao(rng, [favoraveis, 36], [
    [favoraveis + 1, 36],
    [favoraveis - 1, 36],
    [favoraveis, 12],
    [1, 6],
    [favoraveis, 18],
    [6, 36],
  ]);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "probabilidade",
      subtema: "Probabilidade com dois dados",
      nivel,
      enunciado: `Ao lançar dois dados comuns, qual é a probabilidade de a soma das faces ser ${soma}?`,
      explicacao: `Casos possíveis: 6 × 6 = 36. Casos favoráveis à soma ${soma}: ${pares.join(", ")} — ${favoraveis} casos. P = ${favoraveis}/36${
        fracao(favoraveis, 36) === `${favoraveis}/36` ? "" : ` = ${fracao(favoraveis, 36)}`
      }.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -5),
    },
    alts,
  );
}

function questaoUrnaSimples(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const azuis = rng.int(3, 9);
  const vermelhas = rng.int(3, 9);
  const total = azuis + vermelhas;
  const querAzul = rng.bool();
  const fav = querAzul ? azuis : vermelhas;

  const alts = alternativasFracao(rng, [fav, total], [
    [total - fav, total],
    [fav, total - 1],
    [fav + 1, total],
    [fav - 1, total],
    [fav, total + 1],
    [1, 2],
  ]);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "probabilidade",
      subtema: "Probabilidade básica",
      nivel,
      enunciado: `Uma urna tem ${azuis} bolas azuis e ${vermelhas} bolas vermelhas. Retirando uma bola ao acaso, qual é a probabilidade de ela ser ${querAzul ? "azul" : "vermelha"}?`,
      explicacao: `P = casos favoráveis / casos possíveis = ${fav} / ${total} = ${fracao(fav, total)}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -30),
    },
    alts,
  );
}

function questaoSemReposicao(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const azuis = rng.int(3, 7);
  const vermelhas = rng.int(3, 7);
  const total = azuis + vermelhas;
  const querAzul = rng.bool();
  const k = querAzul ? azuis : vermelhas;

  const numerador = k * (k - 1);
  const denominador = total * (total - 1);

  const alts = alternativasFracao(rng, [numerador, denominador], [
    [k * k, total * total],
    [k * (k - 1), total * total],
    [k * (total - k), denominador],
    [(total - k) * (total - k - 1), denominador],
    [k, total],
  ]);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "probabilidade",
      subtema: "Retiradas sem reposição",
      nivel,
      enunciado: `Uma urna tem ${azuis} bolas azuis e ${vermelhas} bolas vermelhas. Retirando duas bolas SEM reposição, qual é a probabilidade de ambas serem ${querAzul ? "azuis" : "vermelhas"}?`,
      explicacao: `Sem reposição, ajuste o total a cada retirada: P = ${k}/${total} × ${k - 1}/${total - 1} = ${numerador}/${denominador} = ${fracao(numerador, denominador)}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 10),
    },
    alts,
  );
}

function questaoMoedas(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const n = nivel === "facil" ? 2 : rng.int(3, 4);
  const modo = rng.pick(["peloMenosUma", "exatamente"] as const);
  const total = Math.pow(2, n);

  if (modo === "peloMenosUma") {
    const fav = total - 1;
    const alts = alternativasFracao(rng, [fav, total], [
      [1, total],
      [total - 2, total],
      [n, total],
      [1, 2],
      [fav - 1, total],
    ]);
    return montarQuestao(
      {
        id: ctx.id,
        tema: "probabilidade",
        subtema: "Evento complementar",
        nivel,
        enunciado: `Lançando uma moeda honesta ${n} vezes, qual é a probabilidade de sair pelo menos uma cara?`,
        explicacao: `É mais fácil pelo complementar: P(nenhuma cara) = (1/2)^${n} = 1/${total}. Logo P(pelo menos uma) = 1 − 1/${total} = ${fracao(fav, total)}.`,
        tempoEsperadoSegundos: tempoEsperado(nivel, -10),
      },
      alts,
    );
  }

  const k = rng.int(1, n - 1);
  let fav = 1;
  for (let i = 1; i <= k; i++) fav = (fav * (n - k + i)) / i;
  fav = Math.round(fav);

  const alts = alternativasFracao(rng, [fav, total], [
    [k, total],
    [fav + 1, total],
    [fav - 1, total],
    [1, total],
    [1, 2],
  ]);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "probabilidade",
      subtema: "Probabilidade com moedas",
      nivel,
      enunciado: `Lançando uma moeda honesta ${n} vezes, qual é a probabilidade de sair exatamente ${k} cara${k > 1 ? "s" : ""}?`,
      explicacao: `Casos possíveis: 2^${n} = ${total}. Casos favoráveis: C(${n},${k}) = ${fav}. P = ${fav}/${total} = ${fracao(fav, total)}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel),
    },
    alts,
  );
}

function questaoBaralho(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const cenario = rng.pick(["asOuCopas", "figura", "naipe", "as"] as const);

  const dados = {
    asOuCopas: {
      fav: 16,
      enunciado: "Retirando uma carta de um baralho de 52, qual é a probabilidade de ela ser um ás OU de copas?",
      explicacao: "Eventos não excludentes: P(A ou B) = P(A) + P(B) − P(A e B) = 4/52 + 13/52 − 1/52 = 16/52 = 4/13.",
      distratores: [
        [17, 52],
        [13, 52],
        [4, 52],
        [15, 52],
        [1, 4],
      ] as [number, number][],
    },
    figura: {
      fav: 12,
      enunciado: "Retirando uma carta de um baralho de 52, qual é a probabilidade de ela ser uma figura (J, Q ou K)?",
      explicacao: "São 3 figuras por naipe × 4 naipes = 12 cartas. P = 12/52 = 3/13.",
      distratores: [
        [13, 52],
        [16, 52],
        [11, 52],
        [4, 52],
        [1, 4],
      ] as [number, number][],
    },
    naipe: {
      fav: 13,
      enunciado: "Retirando uma carta de um baralho de 52, qual é a probabilidade de ela ser de copas?",
      explicacao: "São 13 cartas de copas em 52. P = 13/52 = 1/4.",
      distratores: [
        [12, 52],
        [16, 52],
        [4, 52],
        [14, 52],
        [1, 13],
      ] as [number, number][],
    },
    as: {
      fav: 4,
      enunciado: "Retirando uma carta de um baralho de 52, qual é a probabilidade de ela ser um ás?",
      explicacao: "São 4 ases em 52 cartas. P = 4/52 = 1/13.",
      distratores: [
        [5, 52],
        [3, 52],
        [13, 52],
        [8, 52],
        [1, 4],
      ] as [number, number][],
    },
  }[cenario];

  const alts = alternativasFracao(rng, [dados.fav, 52], dados.distratores);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "probabilidade",
      subtema: "Probabilidade com baralho",
      nivel,
      enunciado: dados.enunciado,
      explicacao: dados.explicacao,
      tempoEsperadoSegundos: tempoEsperado(nivel, -20),
    },
    alts,
  );
}

function questaoEstatistica(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const tamanho = rng.pick([5, 5, 6, 7]);
  const dados: number[] = [];
  const repetido = rng.int(3, 15);
  dados.push(repetido, repetido);
  while (dados.length < tamanho) {
    const v = rng.int(1, 20);
    if (dados.filter((x) => x === v).length < 2) dados.push(v);
  }
  const ordenados = [...dados].sort((a, b) => a - b);
  // Garante moda única.
  const frequencias = new Map<number, number>();
  for (const v of ordenados) frequencias.set(v, (frequencias.get(v) ?? 0) + 1);
  const maxFreq = Math.max(...frequencias.values());
  const modas = [...frequencias.entries()].filter(([, f]) => f === maxFreq).map(([v]) => v);

  const soma = ordenados.reduce((a, b) => a + b, 0);
  const media = soma / ordenados.length;
  const meio = Math.floor(ordenados.length / 2);
  const mediana =
    ordenados.length % 2 === 1 ? ordenados[meio] : (ordenados[meio - 1] + ordenados[meio]) / 2;

  const medida =
    modas.length === 1 ? rng.pick(["media", "mediana", "moda"] as const) : rng.pick(["media", "mediana"] as const);

  const valor = medida === "media" ? media : medida === "mediana" ? mediana : modas[0];
  const nome = { media: "média", mediana: "mediana", moda: "moda" }[medida];

  const alts = alternativasNumericas(
    rng,
    valor,
    [media, mediana, modas[0], ordenados[meio], valor + 1, valor - 1],
    {
      inteiro: Number.isInteger(valor),
      minimo: 0,
      passo: Number.isInteger(valor) ? 1 : 0.5,
      formatar: (v) => num(Number(v.toFixed(2))),
    },
  );

  const explicacoes = {
    media: `Média = soma / quantidade = ${soma} / ${ordenados.length} = ${num(Number(media.toFixed(2)))}.`,
    mediana: `Ordenando: ${ordenados.join(", ")}. ${
      ordenados.length % 2 === 1
        ? `O valor central é ${mediana}.`
        : `Com quantidade par, a mediana é a média dos dois centrais: (${ordenados[meio - 1]} + ${ordenados[meio]}) / 2 = ${mediana}.`
    }`,
    moda: `Moda é o valor mais frequente: ${modas[0]} aparece ${maxFreq} vezes.`,
  };

  return montarQuestao(
    {
      id: ctx.id,
      tema: "probabilidade",
      subtema: `Estatística — ${nome}`,
      nivel,
      enunciado: `Considere o conjunto de dados abaixo. Qual é a ${nome}?`,
      suporte: [ordenados.join(",  ")],
      explicacao: `${explicacoes[medida]} Lembre: a média é sensível a valores extremos; a mediana, não.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -25),
    },
    alts,
  );
}

function questaoCasaDosPombos(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const cores = rng.int(2, 5);
  const quantosIguais = nivel === "dificil" ? rng.int(2, 3) : 2;
  const correta = cores * (quantosIguais - 1) + 1;

  const alts = alternativasNumericas(
    rng,
    correta,
    [cores, cores * quantosIguais, correta + 1, correta - 1, quantosIguais + 1],
    { minimo: 1, inteiro: true },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "probabilidade",
      subtema: "Princípio da casa dos pombos",
      nivel,
      enunciado: `Numa gaveta escura há meias de ${cores} cores diferentes, em grande quantidade. Quantas meias é preciso retirar, no mínimo, para garantir ${quantosIguais === 2 ? "um par da mesma cor" : `${quantosIguais} meias da mesma cor`}?`,
      explicacao: `Pior caso: você tira ${quantosIguais - 1} meia(s) de cada uma das ${cores} cores sem fechar o grupo — são ${cores * (quantosIguais - 1)} meias. A próxima, a de número ${correta}, obrigatoriamente repete alguma cor. Resposta: ${correta}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -10),
    },
    alts,
  );
}

function questaoEouOU(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const excludentes = rng.bool();

  if (excludentes) {
    const faces = rng.shuffle([1, 2, 3, 4, 5, 6]).slice(0, rng.int(2, 3));
    const fav = faces.length;
    const alts = alternativasFracao(rng, [fav, 6], [
      [fav + 1, 6],
      [fav - 1, 6],
      [1, 6],
      [fav, 12],
      [fav, 36],
    ]);
    return montarQuestao(
      {
        id: ctx.id,
        tema: "probabilidade",
        subtema: "Regra do OU (excludentes)",
        nivel,
        enunciado: `Lançando um dado comum, qual é a probabilidade de sair ${faces.slice(0, -1).join(", ")} ou ${faces[faces.length - 1]}?`,
        explicacao: `Eventos mutuamente excludentes se somam: ${faces.map(() => "1/6").join(" + ")} = ${fracao(fav, 6)}.`,
        tempoEsperadoSegundos: tempoEsperado(nivel, -30),
      },
      alts,
    );
  }

  const lancamentos = rng.int(2, 3);
  const fav = 1;
  const den = Math.pow(6, lancamentos);
  const face = rng.int(1, 6);
  const alts = alternativasFracao(rng, [fav, den], [
    [lancamentos, den],
    [1, 6 * lancamentos],
    [1, 6],
    [lancamentos, 6],
    [2, den],
  ]);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "probabilidade",
      subtema: "Regra do E (independentes)",
      nivel,
      enunciado: `Lançando um dado comum ${lancamentos} vezes, qual é a probabilidade de sair ${face} em todos os lançamentos?`,
      explicacao: `Eventos independentes se multiplicam: ${Array.from({ length: lancamentos }, () => "1/6").join(" × ")} = 1/${den}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -20),
    },
    alts,
  );
}

export function gerarProbabilidade(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const opcoes: (() => Questao)[] =
    nivel === "facil"
      ? [
          () => questaoUrnaSimples(ctx),
          () => questaoBaralho(ctx),
          () => questaoEstatistica(ctx),
          () => questaoEouOU(ctx),
          () => questaoSomaDados(ctx),
        ]
      : nivel === "medio"
        ? [
            () => questaoSomaDados(ctx),
            () => questaoMoedas(ctx),
            () => questaoEstatistica(ctx),
            () => questaoCasaDosPombos(ctx),
            () => questaoEouOU(ctx),
          ]
        : [
            () => questaoSemReposicao(ctx),
            () => questaoSemReposicao(ctx),
            () => questaoMoedas(ctx),
            () => questaoCasaDosPombos(ctx),
            () => questaoSomaDados(ctx),
          ];
  return rng.pick(opcoes)();
}
