import { alternativasTexto, montarQuestao, tempoEsperado } from "../helpers";
import type { GeradorCtx, Questao, Rng } from "../tipos";

/**
 * Capítulo 4 da apostila — argumentos lógicos e dedução.
 *
 * Cobre as duas formas válidas (Modus Ponens e Modus Tollens), as duas
 * falácias-espelho (afirmação do consequente e negação do antecedente),
 * cadeias com contrapositiva, proposições categóricas e os problemas de
 * verdade/mentira — estes últimos resolvidos por força bruta sobre todas as
 * atribuições possíveis, o que garante gabarito correto e solução única.
 */

export interface Par {
  p: string;
  np: string;
  q: string;
  nq: string;
}

export const PARES: Par[] = [
  { p: "chove", np: "não chove", q: "a rua fica molhada", nq: "a rua não fica molhada" },
  { p: "o teste passa", np: "o teste não passa", q: "o deploy sobe", nq: "o deploy não sobe" },
  { p: "o servidor cai", np: "o servidor não cai", q: "o alerta dispara", nq: "o alerta não dispara" },
  { p: "Ana estuda", np: "Ana não estuda", q: "Ana passa na prova", nq: "Ana não passa na prova" },
  { p: "o código compila", np: "o código não compila", q: "a build é publicada", nq: "a build não é publicada" },
  { p: "o pedido é aprovado", np: "o pedido não é aprovado", q: "a nota fiscal é emitida", nq: "a nota fiscal não é emitida" },
  { p: "o time treina", np: "o time não treina", q: "o time vence", nq: "o time não vence" },
  { p: "o alarme toca", np: "o alarme não toca", q: "Bruno acorda cedo", nq: "Bruno não acorda cedo" },
  { p: "a chave é válida", np: "a chave não é válida", q: "o acesso é liberado", nq: "o acesso não é liberado" },
  { p: "o cache expira", np: "o cache não expira", q: "a consulta vai ao banco", nq: "a consulta não vai ao banco" },
];

const NOMES = [
  "João", "Pedro", "Maria", "Carla", "Bruno", "Lucas", "Ana", "Rafael", "Sofia", "Marcos",
];

const CATEGORIAS = [
  { grupo: "engenheiro", plural: "engenheiros", prop: "sabe matemática" },
  { grupo: "dev", plural: "devs", prop: "sabe lógica" },
  { grupo: "réptil", plural: "répteis", prop: "tem penas" },
  { grupo: "pássaro", plural: "pássaros", prop: "voa" },
  { grupo: "gerente", plural: "gerentes", prop: "usa planilha" },
  { grupo: "atleta", plural: "atletas", prop: "faz dieta" },
];

const NADA = "Nada se pode concluir com certeza.";

function condicional(par: Par): string {
  return `Se ${par.p}, então ${par.q}.`;
}

function questaoFormaLogica(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const par = rng.pick(PARES);
  const forma = rng.pick(
    nivel === "facil"
      ? (["ponens", "tollens", "consequente"] as const)
      : (["ponens", "tollens", "consequente", "antecedente"] as const),
  );

  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  const cenarios = {
    ponens: {
      premissa2: `${cap(par.p)}.`,
      correta: `${cap(par.q)}.`,
      subtema: "Modus Ponens",
      explicacao: `Modus Ponens (VÁLIDO): "Se P então Q" mais "P ocorre" garante Q. Como ${par.p}, conclui-se que ${par.q}.`,
      distratores: [`${cap(par.nq)}.`, `${cap(par.np)}.`, NADA, `${cap(par.q)} apenas se ${par.p}.`],
    },
    tollens: {
      premissa2: `${cap(par.nq)}.`,
      correta: `${cap(par.np)}.`,
      subtema: "Modus Tollens",
      explicacao: `Modus Tollens (VÁLIDO): "Se P então Q" mais "não Q" garante "não P". Como ${par.nq}, conclui-se que ${par.np}. Âncora da apostila: rua seca prova que não choveu.`,
      distratores: [`${cap(par.p)}.`, `${cap(par.q)}.`, NADA, `${cap(par.np)} e ${par.q}.`],
    },
    consequente: {
      premissa2: `${cap(par.q)}.`,
      correta: NADA,
      subtema: "Falácia da afirmação do consequente",
      explicacao: `Afirmação do consequente é FALÁCIA. "Se P então Q" mais "Q ocorre" não prova P — ${par.q} pode ter outra causa (a mangueira da apostila). Nada se conclui sobre ${par.p}.`,
      distratores: [
        `${cap(par.p)}.`,
        `${cap(par.np)}.`,
        `${cap(par.nq)}.`,
        `${cap(par.p)} e ${par.q}.`,
      ],
    },
    antecedente: {
      premissa2: `${cap(par.np)}.`,
      correta: NADA,
      subtema: "Falácia da negação do antecedente",
      explicacao: `Negação do antecedente é FALÁCIA. "Se P então Q" mais "não P" não prova "não Q" — ${par.q} pode ocorrer por outro motivo. Nada se conclui sobre ${par.q}.`,
      distratores: [
        `${cap(par.nq)}.`,
        `${cap(par.q)}.`,
        `${cap(par.np)} e ${par.nq}.`,
        `${cap(par.p)}.`,
      ],
    },
  }[forma];

  const alts = alternativasTexto(rng, cenarios.correta, cenarios.distratores);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "argumentos",
      subtema: cenarios.subtema,
      nivel,
      enunciado: "Considere as premissas abaixo. O que se conclui validamente?",
      suporte: [`1) ${condicional(par)}`, `2) ${cenarios.premissa2}`],
      explicacao: cenarios.explicacao,
      tempoEsperadoSegundos: tempoEsperado(nivel, -15),
    },
    alts,
  );
}

function questaoCadeia(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const [a, b] = rng.shuffle(PARES).slice(0, 2);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  // A → B, B → C. Depois afirma-se A (Ponens em cadeia) ou nega-se C (Tollens em cadeia).
  const viaPonens = rng.bool(0.5);
  const P = a.p;
  const nP = a.np;
  const Q = a.q;
  const nQ = a.nq;
  const R = b.q;
  const nR = b.nq;

  const premissas = [
    `1) Se ${P}, então ${Q}.`,
    `2) Se ${Q}, então ${R}.`,
    viaPonens ? `3) ${cap(P)}.` : `3) ${cap(nR)}.`,
  ];

  const correta = viaPonens ? `${cap(R)}.` : `${cap(nP)}.`;
  const distratores = viaPonens
    ? [`${cap(nR)}.`, `${cap(nQ)}.`, NADA, `${cap(R)} somente se ${Q}.`, `${cap(nP)}.`]
    : [`${cap(P)}.`, `${cap(Q)}.`, NADA, `${cap(R)}.`, `${cap(nR)} e ${P}.`];

  const alts = alternativasTexto(rng, correta, distratores);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "argumentos",
      subtema: viaPonens ? "Cadeia de Modus Ponens" : "Cadeia com contrapositiva",
      nivel,
      enunciado: "Considere as premissas abaixo. Qual conclusão é válida?",
      suporte: premissas,
      explicacao: viaPonens
        ? `Cadeia de Modus Ponens: ${P} → ${Q} → ${R}. Como ${P}, conclui-se ${Q} e, em seguida, ${R}.`
        : `Use a contrapositiva para emendar as condicionais: ${nR} → ${nQ} (Tollens na premissa 2) → ${nP} (Tollens na premissa 1). Conclusão: ${nP}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 5),
    },
    alts,
  );
}

function questaoPremissaSimples(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const [a, b] = rng.shuffle(PARES).slice(0, 2);

  // Estrutura 4.3 da apostila: um fato seco que se propaga por três condicionais.
  const premissas = [
    `1) Se ${a.p}, então ${a.q}.`,
    `2) Se ${a.nq}, então ${b.q}.`,
    `3) Se ${a.q}, então ${b.p}.`,
    `4) ${cap(b.np)}.`,
  ];

  const correta = `${cap(a.np)} e ${b.q}.`;
  const distratores = [
    `${cap(a.p)} e ${b.q}.`,
    `${cap(a.np)} e ${b.np}.`,
    `${cap(a.q)} e ${b.p}.`,
    NADA,
    `${cap(a.np)} apenas.`,
  ];

  const alts = alternativasTexto(rng, correta, distratores);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "argumentos",
      subtema: "Técnica da premissa simples",
      nivel,
      enunciado:
        "Comece pela premissa que é um fato seco e propague. O que se conclui?",
      suporte: premissas,
      explicacao: `Comece pela premissa 4 (fato). Por Modus Tollens na 3: ${a.nq}. Por Modus Ponens na 2: ${b.q}. Por Modus Tollens na 1: ${a.np}. Conclusão: ${a.np} e ${b.q}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 25),
    },
    alts,
  );
}

function questaoCategorica(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const cat = rng.pick(CATEGORIAS);
  const nome = rng.pick(NOMES);
  const tipo = rng.pick(["todo-valido", "todo-conversao", "nenhum", "algum"] as const);

  const cenario = {
    "todo-valido": {
      premissas: [`1) Todo ${cat.grupo} ${cat.prop}.`, `2) ${nome} é ${cat.grupo}.`],
      correta: `${nome} ${cat.prop}.`,
      distratores: [
        `${nome} não ${cat.prop}.`,
        NADA,
        `Só ${cat.plural} ${cat.prop}.`,
        `Algum ${cat.grupo} não ${cat.prop}.`,
      ],
      subtema: "Categórica — todo (válido)",
      explicacao: `"Todo A é B" significa que A está contido em B. Como ${nome} é ${cat.grupo}, ${nome} ${cat.prop}. Argumento válido.`,
    },
    "todo-conversao": {
      premissas: [`1) Todo ${cat.grupo} ${cat.prop}.`, `2) ${nome} ${cat.prop}.`],
      correta: NADA,
      distratores: [
        `${nome} é ${cat.grupo}.`,
        `${nome} não é ${cat.grupo}.`,
        `Todo quem ${cat.prop} é ${cat.grupo}.`,
        `Algum ${cat.grupo} não ${cat.prop}.`,
      ],
      subtema: "Categórica — conversão indevida",
      explicacao: `"Todo A é B" NÃO implica "todo B é A". Outras pessoas podem ${cat.prop} sem ser ${cat.grupo}. Nada se conclui sobre ${nome}.`,
    },
    nenhum: {
      premissas: [`1) Nenhum ${cat.grupo} ${cat.prop}.`, `2) ${nome} é ${cat.grupo}.`],
      correta: `${nome} não ${cat.prop}.`,
      distratores: [
        `${nome} ${cat.prop}.`,
        NADA,
        `Algum ${cat.grupo} ${cat.prop}.`,
        `${nome} não é ${cat.grupo}.`,
      ],
      subtema: "Categórica — nenhum",
      explicacao: `"Nenhum A é B" separa completamente os conjuntos. Como ${nome} é ${cat.grupo}, ${nome} não ${cat.prop}. Argumento válido.`,
    },
    algum: {
      premissas: [`1) Alguns ${cat.plural} ${cat.prop}.`, `2) ${nome} é ${cat.grupo}.`],
      correta: NADA,
      distratores: [
        `${nome} ${cat.prop}.`,
        `${nome} não ${cat.prop}.`,
        `Todo ${cat.grupo} ${cat.prop}.`,
        `Nenhum ${cat.grupo} ${cat.prop}.`,
      ],
      subtema: "Categórica — algum",
      explicacao: `"Algum A é B" garante apenas que existe interseção — nada se conclui sobre um indivíduo específico. É a pegadinha do pinguim: "alguns pássaros voam; pinguim é pássaro" não permite concluir que o pinguim voa.`,
    },
  }[tipo];

  const alts = alternativasTexto(rng, cenario.correta, cenario.distratores);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "argumentos",
      subtema: cenario.subtema,
      nivel,
      enunciado: "Considere as premissas. Qual conclusão é válida?",
      suporte: cenario.premissas,
      explicacao: cenario.explicacao,
      tempoEsperadoSegundos: tempoEsperado(nivel, -20),
    },
    alts,
  );
}

// ---------------------------------------------------------------------------
// Verdade e mentira — resolvido por força bruta (garante solução única)
// ---------------------------------------------------------------------------

type Afirmacao = {
  texto: (nomes: string[], eu: number) => string;
  avaliar: (verdadeiros: boolean[], eu: number) => boolean;
  alvo?: number;
};

function afirmacoesPossiveis(n: number, rng: Rng): ((alvo: number) => Afirmacao)[] {
  const base: ((alvo: number) => Afirmacao)[] = [
    (alvo) => ({
      alvo,
      texto: (nomes) => `${nomes[alvo]} mente.`,
      avaliar: (v) => !v[alvo],
    }),
    (alvo) => ({
      alvo,
      texto: (nomes) => `${nomes[alvo]} fala a verdade.`,
      avaliar: (v) => v[alvo],
    }),
    (alvo) => ({
      alvo,
      texto: (nomes) => `Eu e ${nomes[alvo]} mentimos.`,
      avaliar: (v, eu) => !v[eu] && !v[alvo],
    }),
    (alvo) => ({
      alvo,
      texto: (nomes) => `Eu e ${nomes[alvo]} falamos a verdade.`,
      avaliar: (v, eu) => v[eu] && v[alvo],
    }),
    () => ({
      texto: () => `Pelo menos um de nós mente.`,
      avaliar: (v) => v.some((x) => !x),
    }),
    () => ({
      texto: () => `Todos nós mentimos.`,
      avaliar: (v) => v.every((x) => !x),
    }),
    () => ({
      texto: () => `Exatamente um de nós fala a verdade.`,
      avaliar: (v) => v.filter(Boolean).length === 1,
    }),
  ];
  return rng.shuffle(base).slice(0, n === 2 ? 5 : 7);
}

function questaoVerdadeMentira(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const n = nivel === "dificil" ? 3 : 2;
  const nomes = rng.shuffle(NOMES).slice(0, n);

  let falas: Afirmacao[] | null = null;
  let solucao: boolean[] | null = null;

  for (let tentativa = 0; tentativa < 200 && !solucao; tentativa++) {
    const construtores = afirmacoesPossiveis(n, rng);
    const candidato: Afirmacao[] = [];
    for (let i = 0; i < n; i++) {
      const outros = [...Array(n).keys()].filter((k) => k !== i);
      const alvo = rng.pick(outros);
      candidato.push(rng.pick(construtores)(alvo));
    }

    const consistentes: boolean[][] = [];
    for (let mask = 0; mask < 1 << n; mask++) {
      const v = [...Array(n).keys()].map((i) => Boolean(mask & (1 << i)));
      const ok = candidato.every((f, i) => f.avaliar(v, i) === v[i]);
      if (ok) consistentes.push(v);
    }
    if (consistentes.length === 1) {
      falas = candidato;
      solucao = consistentes[0];
    }
  }

  // Fallback determinístico: o exemplo canônico da apostila, sempre solúvel.
  if (!falas || !solucao) {
    falas = [
      { texto: (nm) => `${nm[1]} mente.`, avaliar: (v) => !v[1] },
      { texto: () => `Nós dois falamos a verdade.`, avaliar: (v) => v[0] && v[1] },
    ];
    solucao = [true, false];
  }

  const nomesUsados = nomes.slice(0, falas.length);
  const suporte = falas.map(
    (f, i) => `${nomesUsados[i]} diz: "${f.texto(nomesUsados, i)}"`,
  );

  const dupla = nomesUsados.length === 2;
  const descreve = (v: boolean[]) => {
    const verdadeiros = nomesUsados.filter((_, i) => v[i]);
    if (verdadeiros.length === 0) return dupla ? "Ambos mentem." : "Todos mentem.";
    if (verdadeiros.length === nomesUsados.length) {
      return dupla ? "Ambos falam a verdade." : "Todos falam a verdade.";
    }
    return `Apenas ${verdadeiros.join(" e ")} ${verdadeiros.length === 1 ? "fala" : "falam"} a verdade.`;
  };

  const correta = descreve(solucao);
  const outras: string[] = [];
  for (let mask = 0; mask < 1 << nomesUsados.length; mask++) {
    const v = [...Array(nomesUsados.length).keys()].map((i) => Boolean(mask & (1 << i)));
    const d = descreve(v);
    if (d !== correta) outras.push(d);
  }
  outras.push("A situação é contraditória: não existe atribuição possível.");

  const alts = alternativasTexto(rng, correta, outras, Math.min(5, outras.length + 1));

  return montarQuestao(
    {
      id: ctx.id,
      tema: "argumentos",
      subtema: "Verdade e mentira",
      nivel,
      enunciado: `Cada pessoa abaixo ou sempre fala a verdade, ou sempre mente. Quem fala a verdade?`,
      suporte,
      explicacao: `Teste as hipóteses uma a uma e propague. A única atribuição sem contradição é: ${nomesUsados
        .map((nm, i) => `${nm} ${solucao![i] ? "fala a verdade" : "mente"}`)
        .join("; ")}. Qualquer outra combinação faz uma das falas contradizer o próprio status de quem falou.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 25),
    },
    alts,
  );
}

export function gerarArgumento(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const opcoes: (() => Questao)[] =
    nivel === "facil"
      ? [
          () => questaoFormaLogica(ctx),
          () => questaoFormaLogica(ctx),
          () => questaoCategorica(ctx),
        ]
      : nivel === "medio"
        ? [
            () => questaoFormaLogica(ctx),
            () => questaoCategorica(ctx),
            () => questaoCadeia(ctx),
            () => questaoVerdadeMentira(ctx),
          ]
        : [
            () => questaoCadeia(ctx),
            () => questaoPremissaSimples(ctx),
            () => questaoVerdadeMentira(ctx),
            () => questaoVerdadeMentira(ctx),
            () => questaoFormaLogica(ctx),
          ];
  return rng.pick(opcoes)();
}
