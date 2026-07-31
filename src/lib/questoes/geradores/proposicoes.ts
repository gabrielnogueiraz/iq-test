import { alternativasTexto, montarQuestao, tempoEsperado } from "../helpers";
import type { GeradorCtx, Questao } from "../tipos";

/**
 * Capítulo 5 da apostila — proposições, conectivos e negações.
 *
 * Implementa a tabela de negações completa (E, OU, SE…ENTÃO, todo, nenhum,
 * algum), as equivalências do condicional (contrapositiva e ¬P ∨ Q), as 4
 * regras dos conectivos e a classificação tautologia / contradição /
 * contingência.
 */

interface Sentenca {
  s: string;
  ns: string;
}

const SENTENCAS: Sentenca[] = [
  { s: "Maria estuda", ns: "Maria não estuda" },
  { s: "João trabalha", ns: "João não trabalha" },
  { s: "chove", ns: "não chove" },
  { s: "levo guarda-chuva", ns: "não levo guarda-chuva" },
  { s: "o código compila", ns: "o código não compila" },
  { s: "o deploy sobe", ns: "o deploy não sobe" },
  { s: "Ana viaja", ns: "Ana não viaja" },
  { s: "o time vence", ns: "o time não vence" },
  { s: "o servidor reinicia", ns: "o servidor não reinicia" },
  { s: "o alerta dispara", ns: "o alerta não dispara" },
  { s: "Bruno chega cedo", ns: "Bruno não chega cedo" },
  { s: "a fatura é paga", ns: "a fatura não é paga" },
];

const QUANTIFICADAS = [
  { todo: "Todo aluno passou", grupoSing: "aluno", verbo: "passou", negVerbo: "não passou", plural: "os alunos passaram" },
  { todo: "Todo teste passou", grupoSing: "teste", verbo: "passou", negVerbo: "não passou", plural: "os testes passaram" },
  { todo: "Todo funcionário assinou o contrato", grupoSing: "funcionário", verbo: "assinou o contrato", negVerbo: "não assinou o contrato", plural: "os funcionários assinaram o contrato" },
  { todo: "Todo pedido foi entregue", grupoSing: "pedido", verbo: "foi entregue", negVerbo: "não foi entregue", plural: "os pedidos foram entregues" },
  { todo: "Todo servidor está online", grupoSing: "servidor", verbo: "está online", negVerbo: "não está online", plural: "os servidores estão online" },
];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function questaoNegacaoConectivo(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const [a, b] = rng.shuffle(SENTENCAS).slice(0, 2);
  const tipo = rng.pick(
    nivel === "facil" ? (["e", "ou", "se"] as const) : (["e", "ou", "se", "se"] as const),
  );

  const cenario = {
    e: {
      proposicao: `${cap(a.s)} e ${b.s}.`,
      correta: `${cap(a.ns)} ou ${b.ns}.`,
      distratores: [
        `${cap(a.ns)} e ${b.ns}.`,
        `${cap(a.s)} ou ${b.s}.`,
        `Se ${a.s}, então ${b.ns}.`,
        `${cap(a.ns)} ou ${b.s}.`,
      ],
      subtema: "Negação da conjunção",
      explicacao: `Negação de "A e B" é "não-A OU não-B" (De Morgan). O conectivo troca: E vira OU e cada parte é negada.`,
    },
    ou: {
      proposicao: `${cap(a.s)} ou ${b.s}.`,
      correta: `${cap(a.ns)} e ${b.ns}.`,
      distratores: [
        `${cap(a.ns)} ou ${b.ns}.`,
        `${cap(a.s)} e ${b.s}.`,
        `Se ${a.ns}, então ${b.s}.`,
        `${cap(a.s)} e ${b.ns}.`,
      ],
      subtema: "Negação da disjunção",
      explicacao: `Negação de "A ou B" é "não-A E não-B" (De Morgan). O OU vira E e cada parte é negada.`,
    },
    se: {
      proposicao: `Se ${a.s}, então ${b.s}.`,
      correta: `${cap(a.s)} e ${b.ns}.`,
      distratores: [
        `Se ${a.ns}, então ${b.ns}.`,
        `${cap(a.ns)} e ${b.s}.`,
        `${cap(a.ns)} ou ${b.s}.`,
        `Se ${b.ns}, então ${a.ns}.`,
        `${cap(a.ns)} e ${b.ns}.`,
      ],
      subtema: "Negação do condicional",
      explicacao: `A negação de "Se A, então B" é "A E não-B" — nunca outro "se…então". É a negação mais cobrada em prova: mantém o antecedente e nega o consequente.`,
    },
  }[tipo];

  const alts = alternativasTexto(rng, cenario.correta, cenario.distratores);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "proposicoes",
      subtema: cenario.subtema,
      nivel,
      enunciado: "Qual é a negação da proposição abaixo?",
      suporte: [cenario.proposicao],
      explicacao: cenario.explicacao,
      tempoEsperadoSegundos: tempoEsperado(nivel, -20),
    },
    alts,
  );
}

function questaoNegacaoQuantificador(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const q = rng.pick(QUANTIFICADAS);
  const tipo = rng.pick(["todo", "nenhum", "algum"] as const);

  const cenario = {
    todo: {
      proposicao: `${q.todo}.`,
      correta: `Algum ${q.grupoSing} ${q.negVerbo}.`,
      distratores: [
        `Nenhum ${q.grupoSing} ${q.verbo}.`,
        `Todo ${q.grupoSing} ${q.negVerbo}.`,
        `Algum ${q.grupoSing} ${q.verbo}.`,
        `Nem todo ${q.grupoSing} ${q.negVerbo}.`,
      ],
      subtema: "Negação de 'todo'",
      explicacao: `A negação de "Todo A é B" é "Algum A NÃO é B". Basta um contraexemplo para derrubar o "todo" — negar não é inverter para "nenhum".`,
    },
    nenhum: {
      proposicao: `Nenhum ${q.grupoSing} ${q.verbo}.`,
      correta: `Algum ${q.grupoSing} ${q.verbo}.`,
      distratores: [
        `Todo ${q.grupoSing} ${q.verbo}.`,
        `Algum ${q.grupoSing} ${q.negVerbo}.`,
        `Nenhum ${q.grupoSing} ${q.negVerbo}.`,
        `Todo ${q.grupoSing} ${q.negVerbo}.`,
      ],
      subtema: "Negação de 'nenhum'",
      explicacao: `A negação de "Nenhum A é B" é "Algum A é B" — basta um caso para quebrar o "nenhum".`,
    },
    algum: {
      proposicao: `Algum ${q.grupoSing} ${q.verbo}.`,
      correta: `Nenhum ${q.grupoSing} ${q.verbo}.`,
      distratores: [
        `Algum ${q.grupoSing} ${q.negVerbo}.`,
        `Todo ${q.grupoSing} ${q.verbo}.`,
        `Nem todo ${q.grupoSing} ${q.verbo}.`,
        `Pelo menos um ${q.grupoSing} ${q.verbo}.`,
      ],
      subtema: "Negação de 'algum'",
      explicacao: `A negação de "Algum A é B" é "Nenhum A é B". Note que "Todo A não é B" diz exatamente a mesma coisa, mas a forma padrão de prova é "Nenhum".`,
    },
  }[tipo];

  const alts = alternativasTexto(rng, cenario.correta, cenario.distratores);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "proposicoes",
      subtema: cenario.subtema,
      nivel,
      enunciado: "Qual é a negação da proposição abaixo?",
      suporte: [cenario.proposicao],
      explicacao: cenario.explicacao,
      tempoEsperadoSegundos: tempoEsperado(nivel, -20),
    },
    alts,
  );
}

function questaoEquivalencia(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const [a, b] = rng.shuffle(SENTENCAS).slice(0, 2);
  const viaDisjuncao = rng.bool();

  const correta = viaDisjuncao
    ? `${cap(a.ns)} ou ${b.s}.`
    : `Se ${b.ns}, então ${a.ns}.`;

  const distratores = [
    viaDisjuncao ? `Se ${b.ns}, então ${a.ns}.` : `${cap(a.ns)} ou ${b.s}.`,
    `${cap(a.s)} ou ${b.ns}.`,
    `Se ${a.ns}, então ${b.ns}.`,
    `${cap(a.s)} e ${b.s}.`,
    `Se ${b.s}, então ${a.s}.`,
  ].filter((d) => d !== correta);

  const alts = alternativasTexto(rng, correta, distratores);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "proposicoes",
      subtema: viaDisjuncao ? "Equivalência ¬P ∨ Q" : "Contrapositiva",
      nivel,
      enunciado: `Qual proposição é equivalente à afirmação abaixo${viaDisjuncao ? ", escrita como disjunção" : ""}?`,
      suporte: [`Se ${a.s}, então ${b.s}.`],
      explicacao: `P → Q ≡ ¬Q → ¬P ≡ ¬P ∨ Q. ${
        viaDisjuncao
          ? `Trocando o condicional por disjunção: "${cap(a.ns)} ou ${b.s}".`
          : `A contrapositiva inverte e nega os dois lados: "Se ${b.ns}, então ${a.ns}".`
      } Cuidado: "Se ${b.s}, então ${a.s}" é a recíproca, que NÃO é equivalente.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -10),
    },
    alts,
  );
}

function questaoValorVerdade(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const conectivo = rng.pick(["e", "ou", "se", "sse"] as const);
  const vp = rng.bool();
  const vq = rng.bool();

  const simboloP = vp ? "V" : "F";
  const simboloQ = vq ? "V" : "F";
  const resultado = {
    e: vp && vq,
    ou: vp || vq,
    se: !vp || vq,
    sse: vp === vq,
  }[conectivo];

  const nomeConectivo = {
    e: "p ∧ q  (p E q)",
    ou: "p ∨ q  (p OU q)",
    se: "p → q  (se p, então q)",
    sse: "p ↔ q  (p se e somente se q)",
  }[conectivo];

  const regra = {
    e: "A conjunção é V somente se AMBAS forem V.",
    ou: "A disjunção é F somente se AMBAS forem F.",
    se: "O condicional é F somente no caso V → F. Antecedente falso torna o condicional VERDADEIRO.",
    sse: "A bicondicional é V quando os dois lados têm o MESMO valor.",
  }[conectivo];

  const correta = resultado ? "Verdadeira" : "Falsa";
  const alts = alternativasTexto(
    rng,
    correta,
    [
      resultado ? "Falsa" : "Verdadeira",
      "Depende de outros valores não informados",
      "É uma contradição",
      "É uma tautologia",
    ],
    4,
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "proposicoes",
      subtema: "Valor-verdade de conectivo",
      nivel,
      enunciado: `Sabendo que p é ${simboloP} e q é ${simboloQ}, a proposição composta abaixo é verdadeira ou falsa?`,
      suporte: [nomeConectivo],
      explicacao: `${regra} Com p = ${simboloP} e q = ${simboloQ}, o resultado é ${correta.toUpperCase()}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -25),
    },
    alts,
  );
}

function questaoClassificacao(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const formulas: { texto: string; classe: string; motivo: string }[] = [
    { texto: "p ∨ ¬p", classe: "Tautologia", motivo: "É o princípio do terceiro excluído: uma das duas metades é sempre verdadeira." },
    { texto: "p ∧ ¬p", classe: "Contradição", motivo: "É o princípio da não-contradição: nunca p e ¬p são verdadeiras juntas." },
    { texto: "p ∨ q", classe: "Contingência", motivo: "Depende dos valores: é F quando p e q são ambas F, e V nos demais casos." },
    { texto: "p → p", classe: "Tautologia", motivo: "Qualquer proposição implica ela mesma; nunca ocorre V → F." },
    { texto: "(p ∧ q) → p", classe: "Tautologia", motivo: "Se p e q são ambas V, então p é V — o antecedente nunca é V com o consequente F." },
    { texto: "p ↔ ¬p", classe: "Contradição", motivo: "p e ¬p nunca têm o mesmo valor, então a bicondicional é sempre F." },
    { texto: "p → q", classe: "Contingência", motivo: "É F apenas no caso V → F, e V nos outros três — logo depende dos valores." },
    { texto: "p ∧ (q ∨ ¬q)", classe: "Contingência", motivo: "O segundo fator é sempre V, então a fórmula vale exatamente o que p valer." },
  ];
  const f = rng.pick(formulas);

  const alts = alternativasTexto(
    rng,
    f.classe,
    ["Tautologia", "Contradição", "Contingência", "Não é uma proposição"].filter(
      (c) => c !== f.classe,
    ),
    4,
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "proposicoes",
      subtema: "Tautologia, contradição e contingência",
      nivel,
      enunciado: "Classifique a fórmula abaixo:",
      suporte: [f.texto],
      explicacao: `${f.classe}. ${f.motivo}`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -20),
    },
    alts,
  );
}

function questaoEhProposicao(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const naoProposicoes = [
    { texto: "Que horas são?", motivo: "é uma pergunta" },
    { texto: "Feche a porta!", motivo: "é uma ordem" },
    { texto: "Que dia lindo!", motivo: "é uma exclamação" },
    { texto: "x + 4 = 7", motivo: "é uma sentença aberta, com variável" },
    { texto: "Estude para a prova.", motivo: "é uma ordem" },
  ];
  const proposicoes = [
    "O Brasil fica na América do Sul.",
    "2 + 2 = 5.",
    "Todo número primo é ímpar.",
    "A Lua é um satélite natural.",
    "O deploy subiu às 14h.",
  ];

  const alvo = rng.pick(naoProposicoes);
  const alts = alternativasTexto(rng, alvo.texto, rng.shuffle(proposicoes).slice(0, 4), 5);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "proposicoes",
      subtema: "O que é proposição",
      nivel,
      enunciado: "Qual das sentenças abaixo NÃO é uma proposição lógica?",
      explicacao: `"${alvo.texto}" não é proposição porque ${alvo.motivo} — não pode ser classificada como verdadeira ou falsa. As demais são sentenças declarativas com valor-verdade definido. Atenção ao comando "NÃO": a apostila avisa que ler a palavra de comando com pressa derruba candidato treinado.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -25),
    },
    alts,
  );
}

export function gerarProposicao(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const opcoes: (() => Questao)[] =
    nivel === "facil"
      ? [
          () => questaoNegacaoConectivo(ctx),
          () => questaoNegacaoQuantificador(ctx),
          () => questaoValorVerdade(ctx),
          () => questaoEhProposicao(ctx),
        ]
      : nivel === "medio"
        ? [
            () => questaoNegacaoConectivo(ctx),
            () => questaoNegacaoConectivo(ctx),
            () => questaoNegacaoQuantificador(ctx),
            () => questaoEquivalencia(ctx),
            () => questaoClassificacao(ctx),
          ]
        : [
            () => questaoNegacaoConectivo(ctx),
            () => questaoEquivalencia(ctx),
            () => questaoEquivalencia(ctx),
            () => questaoClassificacao(ctx),
            () => questaoNegacaoQuantificador(ctx),
          ];
  return rng.pick(opcoes)();
}
