import {
  alternativasNumericas,
  alternativasTexto,
  montarAlternativas,
  montarQuestao,
  tempoEsperado,
} from "../helpers";
import type { GeradorCtx, Naipe, Questao } from "../tipos";

/**
 * Seção 3.4 da apostila — dominós, dados e baralho.
 *
 * A regra de ouro é a mesma: parecem imagem, são sequência numérica.
 * Dominós somam ou alternam metades; dados usam faces opostas somando 7;
 * cartas seguem PA no valor e alternância no naipe.
 */

const NAIPES: Naipe[] = ["copas", "ouros", "espadas", "paus"];
const NOME_NAIPE: Record<Naipe, string> = {
  copas: "copas",
  ouros: "ouros",
  espadas: "espadas",
  paus: "paus",
};

function nomeValorCarta(v: number): string {
  if (v === 1) return "Á";
  if (v === 11) return "J";
  if (v === 12) return "Q";
  if (v === 13) return "K";
  return String(v);
}

function questaoDomino(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const modo = rng.pick(
    nivel === "facil"
      ? (["soma-constante", "metade-fixa"] as const)
      : (["soma-constante", "metade-fixa", "ciclica"] as const),
  );

  // Soma constante: cima cresce de 1 em 1 e baixo compensa, tudo dentro de 0–6.
  const somaFixa = rng.int(6, 8);
  const cimaInicial = Math.max(0, somaFixa - 6);

  // Metade fixa: uma metade não muda, a outra é PA de razão ±1 sem estourar 0–6.
  const fixaEmCima = rng.bool();
  const valorFixo = rng.int(0, 6);
  const sentido = rng.bool() ? 1 : -1;
  const inicioMovel = sentido > 0 ? rng.int(0, 2) : rng.int(4, 6);

  // Cíclica: PA módulo 7 nas duas metades (a "volta" faz parte do padrão).
  const t0 = rng.int(0, 6);
  const b0 = rng.int(0, 6);
  const rt = rng.pick([1, 2, 3]);
  const rb = rng.pick([1, 2, 4, 5]);

  const peca = (n: number): [number, number] => {
    if (modo === "soma-constante") {
      const cima = cimaInicial + n;
      return [cima, somaFixa - cima];
    }
    if (modo === "metade-fixa") {
      const movel = inicioMovel + sentido * n;
      return fixaEmCima ? [valorFixo, movel] : [movel, valorFixo];
    }
    return [(t0 + n * rt) % 7, (b0 + n * rb) % 7];
  };

  const visiveis = [0, 1, 2, 3].map(peca);
  const correta = peca(4);

  const candidatos: [number, number][] = [
    [correta[1], correta[0]],
    [(correta[0] + 1) % 7, correta[1]],
    [correta[0], (correta[1] + 1) % 7],
    [(correta[0] + 6) % 7, (correta[1] + 1) % 7],
    [visiveis[3][0], correta[1]],
    [(correta[0] + 2) % 7, (correta[1] + 6) % 7],
  ];
  const usados = new Set([correta.join("-")]);
  const distratores: [number, number][] = [];
  for (const c of candidatos) {
    if (distratores.length >= 4) break;
    const chave = c.join("-");
    if (usados.has(chave)) continue;
    usados.add(chave);
    distratores.push(c);
  }

  const alts = montarAlternativas(rng, [
    { visual: { kind: "dominos", pecas: [correta] }, correta: true },
    ...distratores.map((d) => ({
      visual: { kind: "dominos" as const, pecas: [d] as ([number, number] | null)[] },
      correta: false,
    })),
  ]);

  const explicacaoRegra =
    modo === "soma-constante"
      ? `As duas metades sempre somam ${somaFixa}: a de cima cresce de 1 em 1 e a de baixo compensa.`
      : modo === "metade-fixa"
        ? `A metade ${fixaEmCima ? "de cima" : "de baixo"} fica fixa em ${valorFixo} e a outra forma uma PA de razão ${sentido}.`
        : `As metades formam PAs cíclicas (módulo 7): a de cima com razão ${rt} e a de baixo com razão ${rb} — ao passar de 6, volta para 0.`;

  return montarQuestao(
    {
      id: ctx.id,
      tema: "dominos",
      subtema: "Sequência de dominós",
      nivel,
      enunciado: "Qual peça de dominó completa a sequência?",
      visual: { kind: "dominos", pecas: [...visiveis, null] },
      explicacao: `${explicacaoRegra} Extraindo os números: ${visiveis
        .map((p) => `${p[0]}|${p[1]}`)
        .join(", ")} → a próxima é ${correta[0]}|${correta[1]}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel),
    },
    alts,
  );
}

function questaoDado(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;

  if (nivel === "facil" || rng.bool(0.35)) {
    const face = rng.int(1, 6);
    const correta = 7 - face;
    const alts = alternativasNumericas(
      rng,
      correta,
      [face, correta + 1, correta - 1, 6 - face, correta + 2],
      { minimo: 1, maximo: 6, quantidade: 4, inteiro: true },
    );
    return montarQuestao(
      {
        id: ctx.id,
        tema: "dominos",
        subtema: "Dado — faces opostas",
        nivel,
        enunciado: `Num dado comum, a face de cima mostra ${face}. Quantos pontos há na face de baixo?`,
        visual: { kind: "dado", faces: [face] },
        explicacao: `Num dado comum, faces opostas somam sempre 7. Logo, a face oposta ao ${face} é ${correta}.`,
        tempoEsperadoSegundos: tempoEsperado(nivel, -25),
      },
      alts,
    );
  }

  const quantosDados = nivel === "dificil" ? rng.int(2, 3) : 2;
  const topos: number[] = [];
  for (let i = 0; i < quantosDados; i++) topos.push(rng.int(1, 6));
  const somaTopos = topos.reduce((a, b) => a + b, 0);
  const correta = quantosDados * 7 - somaTopos;

  const alts = alternativasNumericas(
    rng,
    correta,
    [somaTopos, correta + 1, correta - 1, 7 - somaTopos, correta + quantosDados],
    { minimo: quantosDados, maximo: quantosDados * 6, inteiro: true },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "dominos",
      subtema: "Dados — soma de faces ocultas",
      nivel,
      enunciado: `${quantosDados} dados comuns estão sobre a mesa mostrando ${topos.join(", ")} nas faces de cima. Qual é a soma das faces de baixo?`,
      visual: { kind: "dado", faces: topos },
      explicacao: `Faces opostas somam 7, então cada dado contribui com 7 − (face de cima). Total = ${quantosDados}×7 − ${somaTopos} = ${quantosDados * 7} − ${somaTopos} = ${correta}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -5),
    },
    alts,
  );
}

function questaoCartas(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const r = rng.int(1, 3);
  const v0 = rng.int(1, 13 - 4 * r); // garante que a PA cabe em Á..K sem dar a volta
  const passoNaipe = nivel === "dificil" ? rng.pick([1, 2, 3]) : rng.pick([1, 2]);
  const naipe0 = rng.int(0, 3);

  const carta = (n: number) => ({
    valor: v0 + n * r,
    naipe: NAIPES[(naipe0 + n * passoNaipe) % 4],
  });

  const visiveis = [0, 1, 2, 3].map(carta);
  const correta = carta(4);

  const proximos = [correta.valor + r, correta.valor - 1, correta.valor + 1, correta.valor - r]
    .map((v) => Math.min(13, Math.max(1, v)))
    .filter((v) => v !== correta.valor);
  const outrosNaipes = NAIPES.filter((na) => na !== correta.naipe);
  const cand: { valor: number; naipe: (typeof NAIPES)[number] }[] = [];
  for (const na of outrosNaipes) cand.push({ valor: correta.valor, naipe: na });
  for (const v of proximos) cand.push({ valor: v, naipe: correta.naipe });
  for (const v of proximos) {
    for (const na of outrosNaipes) cand.push({ valor: v, naipe: na });
  }
  cand.push({ valor: visiveis[3].valor, naipe: visiveis[3].naipe });
  const usados = new Set([`${correta.valor}${correta.naipe}`]);
  const distratores = [] as typeof cand;
  for (const c of rng.shuffle(cand)) {
    if (distratores.length >= 4) break;
    const chave = `${c.valor}${c.naipe}`;
    if (usados.has(chave)) continue;
    usados.add(chave);
    distratores.push(c);
  }

  const alts = montarAlternativas(rng, [
    { visual: { kind: "cartas", cartas: [correta] }, correta: true },
    ...distratores.map((d) => ({
      visual: { kind: "cartas" as const, cartas: [d] },
      correta: false,
    })),
  ]);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "dominos",
      subtema: "Baralho — valor e naipe",
      nivel,
      enunciado: "Qual carta continua a sequência?",
      visual: { kind: "cartas", cartas: [...visiveis, null] },
      explicacao: `Os valores formam uma PA de razão ${r} (${visiveis
        .map((c) => nomeValorCarta(c.valor))
        .join(", ")} → ${nomeValorCarta(correta.valor)}) e o naipe avança ${passoNaipe} posição(ões) na ordem copas → ouros → espadas → paus a cada carta. A próxima é ${nomeValorCarta(correta.valor)} de ${NOME_NAIPE[correta.naipe]}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel),
    },
    alts,
  );
}

function questaoDadoTexto(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  // Variante textual: quantas faces de um dado satisfazem uma condição.
  const face = rng.int(1, 6);
  const outra = rng.int(1, 6);
  const correta = 7 - face + (7 - outra);
  const alts = alternativasTexto(
    rng,
    `${correta}`,
    [`${correta + 1}`, `${correta - 1}`, `${face + outra}`, `${14 - correta}`, `${correta + 2}`],
    4,
  );
  return montarQuestao(
    {
      id: ctx.id,
      tema: "dominos",
      subtema: "Dados — faces opostas",
      nivel,
      enunciado: `Dois dados comuns mostram ${face} e ${outra} nas faces superiores. Somando as duas faces inferiores, quanto dá?`,
      visual: { kind: "dado", faces: [face, outra] },
      explicacao: `Faces opostas somam 7: (7 − ${face}) + (7 − ${outra}) = ${7 - face} + ${7 - outra} = ${correta}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -20),
    },
    alts,
  );
}

export function gerarDomino(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const opcoes: (() => Questao)[] =
    nivel === "facil"
      ? [() => questaoDomino(ctx), () => questaoDado(ctx), () => questaoDadoTexto(ctx)]
      : [
          () => questaoDomino(ctx),
          () => questaoDomino(ctx),
          () => questaoCartas(ctx),
          () => questaoDado(ctx),
        ];
  return rng.pick(opcoes)();
}
