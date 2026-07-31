import { montarAlternativas, montarQuestao, tempoEsperado } from "../helpers";
import type {
  CelulaSpec,
  Forma,
  GeradorCtx,
  Preenchimento,
  Questao,
  Rng,
} from "../tipos";

/**
 * Capítulo 3 da apostila — matrizes e padrões visuais (estilo Raven).
 *
 * As 6 regras da apostila viram transformações declarativas aplicadas sobre
 * uma célula-base. A dificuldade controla quantas regras são combinadas:
 * fácil = 1 regra, médio = 2, difícil = 3.
 *
 * A questão nunca produz imagem pronta — só a estrutura `CelulaSpec`, que o
 * componente de renderização transforma em SVG.
 */

const FORMAS_ROTACIONAVEIS: Forma[] = ["seta", "triangulo"];
const FORMAS_NEUTRAS: Forma[] = ["circulo", "quadrado", "triangulo", "losango", "estrela"];
const PREENCHIMENTOS: Preenchimento[] = ["branco", "cinza", "preto"];

const NOME_ATRIBUTO: Record<string, string> = {
  rotacao: "rotação",
  quantidade: "contagem",
  preenchimento: "alternância de preenchimento",
  forma: "alternância de forma",
  pontoCanto: "translação",
  tamanho: "alternância de tamanho",
};

interface Regra {
  atributo: keyof CelulaSpec;
  descricao: string;
  aplicar: (base: CelulaSpec, i: number, j: number) => void;
  /** Valores alternativos para gerar distratores que violam esta regra. */
  mutar: (celula: CelulaSpec, rng: Rng) => CelulaSpec | null;
}

function clone(c: CelulaSpec): CelulaSpec {
  return { ...c };
}

function regraRotacao(rng: Rng): Regra {
  const passo = rng.pick([45, 90, 90, 135]);
  const sentido = rng.bool(0.75) ? 1 : -1;
  const porLinha = rng.bool(0.6);
  return {
    atributo: "rotacao",
    descricao: `a figura gira ${passo}° no sentido ${sentido > 0 ? "horário" : "anti-horário"} a cada passo ${porLinha ? "da linha" : "da coluna"}`,
    aplicar: (base, i, j) => {
      const k = porLinha ? j + i * 3 : i + j * 3;
      base.rotacao = (((base.rotacao + sentido * passo * k) % 360) + 360) % 360;
    },
    mutar: (c, r) => {
      const delta = r.pick([passo, -passo, 2 * passo, 180]);
      const nova = (((c.rotacao + delta) % 360) + 360) % 360;
      if (nova === c.rotacao) return null;
      return { ...clone(c), rotacao: nova };
    },
  };
}

function regraContagem(rng: Rng): Regra {
  const modo = rng.pick(["linha", "coluna", "soma"] as const);
  const inicio = rng.int(1, 2);
  // Com "soma" o índice chega a 4, então o passo fica em 1 para não estourar 6.
  const passo = modo === "soma" ? 1 : rng.pick([1, 1, 2]);
  return {
    atributo: "quantidade",
    descricao:
      modo === "soma"
        ? `a quantidade de elementos é ${inicio} + ${passo}×(linha + coluna)`
        : `a quantidade de elementos cresce de ${passo} em ${passo} ao longo de cada ${modo}`,
    aplicar: (base, i, j) => {
      const k = modo === "linha" ? j : modo === "coluna" ? i : i + j;
      base.quantidade = inicio + passo * k;
    },
    mutar: (c, r) => {
      const delta = r.pick([1, -1, 2, -2]);
      const q = c.quantidade + delta;
      if (q < 1 || q > 8 || q === c.quantidade) return null;
      return { ...clone(c), quantidade: q };
    },
  };
}

function regraPreenchimento(rng: Rng): Regra {
  const ordem = rng.shuffle(PREENCHIMENTOS);
  const desloca = rng.pick([1, 2]);
  return {
    atributo: "preenchimento",
    descricao: `o preenchimento (branco / cinza / preto) nunca se repete numa mesma linha nem numa mesma coluna`,
    aplicar: (base, i, j) => {
      base.preenchimento = ordem[(j + desloca * i) % 3];
    },
    mutar: (c, r) => {
      const outros = PREENCHIMENTOS.filter((p) => p !== c.preenchimento);
      return { ...clone(c), preenchimento: r.pick(outros) };
    },
  };
}

function regraForma(rng: Rng, permitidas: Forma[]): Regra {
  const ordem = rng.shuffle(permitidas).slice(0, 3);
  const desloca = rng.pick([1, 2]);
  return {
    atributo: "forma",
    descricao: `cada linha e cada coluna contém as três formas sem repetição`,
    aplicar: (base, i, j) => {
      base.forma = ordem[(j + desloca * i) % 3];
    },
    mutar: (c, r) => {
      const outros = ordem.filter((f) => f !== c.forma);
      if (!outros.length) return null;
      return { ...clone(c), forma: r.pick(outros) };
    },
  };
}

function regraTranslacao(rng: Rng): Regra {
  const sentido = rng.bool(0.7) ? 1 : -1;
  return {
    atributo: "pontoCanto",
    descricao: `um ponto marcador percorre os cantos da célula no sentido ${sentido > 0 ? "horário" : "anti-horário"}, um canto por passo`,
    aplicar: (base, i, j) => {
      base.pontoCanto = (((i * 3 + j) * sentido) % 4 + 4) % 4;
    },
    mutar: (c, r) => {
      const atual = c.pontoCanto ?? 0;
      const nova = (atual + r.pick([1, 2, 3])) % 4;
      if (nova === atual) return null;
      return { ...clone(c), pontoCanto: nova };
    },
  };
}

function regraTamanho(rng: Rng): Regra {
  const ordem = rng.shuffle(["p", "m", "g"] as const);
  return {
    atributo: "tamanho",
    descricao: "o tamanho da figura alterna entre pequeno, médio e grande sem repetir na linha",
    aplicar: (base, i, j) => {
      base.tamanho = ordem[(j + i) % 3];
    },
    mutar: (c, r) => {
      const outros = (["p", "m", "g"] as const).filter((t) => t !== c.tamanho);
      return { ...clone(c), tamanho: r.pick(outros) };
    },
  };
}

/** Só formas assimétricas tornam a rotação visível — girar um círculo não muda nada. */
function rotacaoVisivel(forma: Forma): boolean {
  return FORMAS_ROTACIONAVEIS.includes(forma);
}

function celulasIguais(a: CelulaSpec, b: CelulaSpec): boolean {
  return (
    a.forma === b.forma &&
    a.preenchimento === b.preenchimento &&
    a.rotacao === b.rotacao &&
    a.quantidade === b.quantidade &&
    a.tamanho === b.tamanho &&
    (a.pontoCanto ?? -1) === (b.pontoCanto ?? -1)
  );
}

function montarRegras(ctx: GeradorCtx): { regras: Regra[]; base: CelulaSpec } {
  const { rng, nivel } = ctx;
  const quantas = nivel === "facil" ? 1 : nivel === "medio" ? 2 : 3;

  const disponiveis: (() => Regra)[] = [
    () => regraRotacao(rng),
    () => regraContagem(rng),
    () => regraPreenchimento(rng),
    () => regraTranslacao(rng),
    () => regraTamanho(rng),
    () => regraForma(rng, FORMAS_NEUTRAS),
  ];

  const escolhidas: Regra[] = [];
  const usados = new Set<string>();
  for (const criar of rng.shuffle(disponiveis)) {
    if (escolhidas.length >= quantas) break;
    const regra = criar();
    if (usados.has(regra.atributo as string)) continue;
    // Rotação e forma variável são incompatíveis (círculo girado é idêntico).
    if (regra.atributo === "forma" && usados.has("rotacao")) continue;
    if (regra.atributo === "rotacao" && usados.has("forma")) continue;
    usados.add(regra.atributo as string);
    escolhidas.push(regra);
  }

  const temRotacao = usados.has("rotacao");
  const base: CelulaSpec = {
    forma: temRotacao ? rng.pick(FORMAS_ROTACIONAVEIS) : rng.pick(FORMAS_NEUTRAS),
    preenchimento: usados.has("preenchimento") ? "branco" : rng.pick(PREENCHIMENTOS),
    rotacao: 0,
    quantidade: 1,
    tamanho: "m",
  };
  return { regras: escolhidas, base };
}

function questaoMatriz(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const { regras, base } = montarRegras(ctx);

  const construir = (i: number, j: number): CelulaSpec => {
    const c = clone(base);
    for (const r of regras) r.aplicar(c, i, j);
    return c;
  };

  const celulas: (CelulaSpec | null)[] = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      celulas.push(i === 2 && j === 2 ? null : construir(i, j));
    }
  }
  const correta = construir(2, 2);

  // Distratores: cada um viola exatamente uma das regras em jogo.
  const distratores: CelulaSpec[] = [];
  const tentar = (c: CelulaSpec | null) => {
    if (!c) return;
    if (celulasIguais(c, correta)) return;
    if (distratores.some((d) => celulasIguais(d, c))) return;
    distratores.push(c);
  };
  for (let volta = 0; volta < 12 && distratores.length < 4; volta++) {
    for (const r of rng.shuffle(regras)) {
      if (distratores.length >= 4) break;
      tentar(r.mutar(correta, rng));
    }
    // Complementos: violações de atributos fixos também são erros válidos.
    if (distratores.length < 4) {
      tentar(regraPreenchimento(rng).mutar(correta, rng));
      tentar(regraContagem(rng).mutar(correta, rng));
      tentar(regraTamanho(rng).mutar(correta, rng));
      if (correta.pontoCanto !== undefined) {
        tentar(regraTranslacao(rng).mutar(correta, rng));
      }
      if (rotacaoVisivel(correta.forma)) {
        tentar(regraRotacao(rng).mutar(correta, rng));
      }
    }
  }

  const alts = montarAlternativas(rng, [
    { visual: { kind: "celula", celula: correta }, correta: true },
    ...distratores.slice(0, 4).map((d) => ({
      visual: { kind: "celula" as const, celula: d },
      correta: false,
    })),
  ]);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "matrizes",
      subtema:
        regras.length === 1
          ? `Regra única — ${NOME_ATRIBUTO[regras[0].atributo as string] ?? regras[0].atributo}`
          : `Regras combinadas (${regras.length})`,
      nivel,
      enunciado:
        "Observe a matriz 3×3 e escolha a figura que completa a célula em branco.",
      visual: { kind: "matriz", linhas: 3, colunas: 3, celulas },
      explicacao: `${regras.length === 1 ? "A regra em jogo" : `São ${regras.length} regras simultâneas`}: ${regras
        .map((r) => r.descricao)
        .join("; ")}. Aplicando à última célula (3ª linha, 3ª coluna) chega-se à alternativa correta. Protocolo da apostila: analise um atributo de cada vez e elimine toda alternativa que viole a primeira regra identificada.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 15),
    },
    alts,
  );
}

function questaoSequenciaFiguras(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const { regras, base } = montarRegras(ctx);

  const construir = (k: number): CelulaSpec => {
    const c = clone(base);
    for (const r of regras) r.aplicar(c, 0, k);
    return c;
  };

  const visiveis = [0, 1, 2, 3].map(construir);
  const correta = construir(4);

  const distratores: CelulaSpec[] = [];
  const tentar = (c: CelulaSpec | null) => {
    if (!c) return;
    if (celulasIguais(c, correta)) return;
    if (distratores.some((d) => celulasIguais(d, c))) return;
    distratores.push(c);
  };
  for (let volta = 0; volta < 12 && distratores.length < 4; volta++) {
    for (const r of rng.shuffle(regras)) tentar(r.mutar(correta, rng));
    tentar(construir(3)); // erro clássico: repetir a figura anterior
    tentar(regraContagem(rng).mutar(correta, rng));
    tentar(regraPreenchimento(rng).mutar(correta, rng));
    tentar(regraTamanho(rng).mutar(correta, rng));
    if (rotacaoVisivel(correta.forma)) {
      tentar(regraRotacao(rng).mutar(correta, rng));
    }
  }

  const alts = montarAlternativas(rng, [
    { visual: { kind: "celula", celula: correta }, correta: true },
    ...distratores.slice(0, 4).map((d) => ({
      visual: { kind: "celula" as const, celula: d },
      correta: false,
    })),
  ]);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "matrizes",
      subtema: "Sequência de figuras",
      nivel,
      enunciado: "Qual figura continua a sequência?",
      visual: { kind: "sequencia-figuras", celulas: [...visiveis, null] },
      explicacao: `Transformação por passo: ${regras.map((r) => r.descricao).join("; ")}. Aplicando ao 5º elemento chega-se à alternativa correta.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 5),
    },
    alts,
  );
}

function questaoContagem(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  // Variante da apostila 3.3: figura visual cuja quantidade esconde uma
  // sequência numérica (triangulares, quadrados ou PG).
  const tipo = rng.pick(["triangular", "quadrado", "pg", "pa"] as const);
  const serie = (n: number) => {
    switch (tipo) {
      case "triangular":
        return (n * (n + 1)) / 2;
      case "quadrado":
        return n * n;
      case "pg":
        return Math.pow(2, n - 1);
      default:
        return 2 * n;
    }
  };
  const nomeSerie = {
    triangular: "números triangulares (1, 3, 6, 10, 15…)",
    quadrado: "quadrados perfeitos (1, 4, 9, 16…)",
    pg: "PG de razão 2",
    pa: "PA de razão 2",
  }[tipo];

  const forma = rng.pick(FORMAS_NEUTRAS);
  const preenchimento = rng.pick(PREENCHIMENTOS);
  const visiveis: CelulaSpec[] = [1, 2, 3, 4].map((n) => ({
    forma,
    preenchimento,
    rotacao: 0,
    quantidade: serie(n),
    tamanho: "p",
  }));
  const qtdCorreta = serie(5);

  const candidatos = new Set<number>([qtdCorreta]);
  const preferidos = [
    serie(4) + (serie(4) - serie(3)),
    qtdCorreta + 1,
    qtdCorreta - 1,
    qtdCorreta + 2,
    qtdCorreta - 2,
    serie(6),
  ];
  const valores: number[] = [qtdCorreta];
  for (const p of preferidos) {
    if (valores.length >= 5) break;
    if (p > 0 && !candidatos.has(p)) {
      candidatos.add(p);
      valores.push(p);
    }
  }

  const alts = montarAlternativas(
    rng,
    valores.map((v) => ({
      texto: `${v} elementos`,
      correta: v === qtdCorreta,
    })),
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "matrizes",
      subtema: "Contagem em figuras",
      nivel,
      enunciado:
        "As figuras abaixo seguem um padrão na quantidade de elementos. Quantos elementos terá a próxima figura?",
      visual: { kind: "sequencia-figuras", celulas: [...visiveis, null] },
      explicacao: `As quantidades são ${[1, 2, 3, 4].map(serie).join(", ")} — ${nomeSerie}. O próximo valor da série é ${qtdCorreta}. Quando a questão é visual mas envolve quantidade, converta para números e trate como sequência (Cap. 1).`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -10),
    },
    alts,
  );
}

export function gerarMatriz(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const opcoes: (() => Questao)[] =
    nivel === "facil"
      ? [
          () => questaoMatriz(ctx),
          () => questaoSequenciaFiguras(ctx),
          () => questaoContagem(ctx),
        ]
      : [
          () => questaoMatriz(ctx),
          () => questaoMatriz(ctx),
          () => questaoSequenciaFiguras(ctx),
          () => questaoContagem(ctx),
        ];
  return rng.pick(opcoes)();
}
