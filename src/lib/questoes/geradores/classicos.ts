import {
  alternativasNumericas,
  alternativasTexto,
  montarQuestao,
  num,
  tempoEsperado,
} from "../helpers";
import type { GeradorCtx, Questao } from "../tipos";

/**
 * Capítulo 9 da apostila — problemas clássicos de raciocínio.
 *
 * Idade, calendário, medições/pesagens, ordenação e correspondência.
 * Os dois últimos são gerados com verificação por força bruta: a lista de
 * pistas só é aceita quando admite exatamente uma solução.
 */

const DIAS = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
];

const NOMES = ["Ana", "Bruno", "Carla", "Diego", "Elisa", "Felipe", "Gabriel", "Helena"];
const PROFISSOES = ["médica", "advogado", "engenheira", "professor", "arquiteta"];
const CIDADES = ["Juiz de Fora", "Belo Horizonte", "Uberlândia", "Viçosa", "Lavras"];

function questaoIdade(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const variante = rng.pick(
    nivel === "facil" ? (["dobro-futuro"] as const) : (["dobro-futuro", "multiplo-passado", "soma-diferenca"] as const),
  );

  if (variante === "dobro-futuro") {
    const fator = nivel === "dificil" ? rng.pick([2, 3]) : 2;
    const filho = rng.int(6, 18);
    const x = rng.int(4, 22); // daqui a quantos anos
    const pai = fator * (filho + x) - x;
    const [n1, n2] = rng.shuffle(NOMES).slice(0, 2);

    const alts = alternativasNumericas(rng, x, [pai - fator * filho, x + 2, x - 2, pai - filho, x + 5], {
      minimo: 1,
      inteiro: true,
    });

    return montarQuestao(
      {
        id: ctx.id,
        tema: "classicos",
        subtema: "Problema de idade",
        nivel,
        enunciado: `Hoje ${n1} tem ${pai} anos e ${n2} tem ${filho} anos. Daqui a quantos anos a idade de ${n1} será exatamente ${fator === 2 ? "o dobro" : "o triplo"} da idade de ${n2}?`,
        explicacao: `Monte a equação: ${pai} + x = ${fator}(${filho} + x) → ${pai} + x = ${fator * filho} + ${fator}x → ${pai - fator * filho} = ${fator - 1}x → x = ${x} anos.`,
        tempoEsperadoSegundos: tempoEsperado(nivel, 5),
      },
      alts,
    );
  }

  if (variante === "multiplo-passado") {
    // "Hoje A tem X anos; há k anos, A tinha o dobro da idade de B."
    const k = rng.int(3, 12);
    const idadeBAntes = rng.int(4, 15);
    const idadeAAntes = 2 * idadeBAntes;
    const idadeA = idadeAAntes + k;
    const idadeB = idadeBAntes + k;
    const [n1, n2] = rng.shuffle(NOMES).slice(0, 2);

    const alts = alternativasNumericas(rng, idadeB, [idadeA / 2, idadeBAntes, idadeB + k, idadeB - k, idadeA - idadeB], {
      minimo: 1,
      inteiro: true,
    });

    return montarQuestao(
      {
        id: ctx.id,
        tema: "classicos",
        subtema: "Problema de idade",
        nivel,
        enunciado: `Hoje ${n1} tem ${idadeA} anos. Há ${k} anos, ${n1} tinha exatamente o dobro da idade que ${n2} tinha na época. Quantos anos ${n2} tem hoje?`,
        explicacao: `Há ${k} anos: ${n1} tinha ${idadeA} − ${k} = ${idadeAAntes} anos. Logo ${n2} tinha ${idadeAAntes} ÷ 2 = ${idadeBAntes}. Hoje ${n2} tem ${idadeBAntes} + ${k} = ${idadeB} anos. (A diferença de idade é constante: ${idadeA - idadeB} anos.)`,
        tempoEsperadoSegundos: tempoEsperado(nivel, 10),
      },
      alts,
    );
  }

  const dif = rng.int(4, 20);
  const menor = rng.int(8, 40);
  const soma = 2 * menor + dif;
  const [n1, n2] = rng.shuffle(NOMES).slice(0, 2);

  const alts = alternativasNumericas(rng, menor + dif, [menor, soma / 2, menor + dif / 2, menor + dif + 1, menor + dif - 1], {
    minimo: 1,
  });

  return montarQuestao(
    {
      id: ctx.id,
      tema: "classicos",
      subtema: "Problema de idade",
      nivel,
      enunciado: `A soma das idades de ${n1} e ${n2} é ${soma} anos e a diferença entre elas é ${dif} anos. Qual é a idade do mais velho?`,
      explicacao: `Sistema: x + y = ${soma} e x − y = ${dif}. Somando as duas equações: 2x = ${soma + dif} → x = ${menor + dif}. O mais velho tem ${menor + dif} anos (o mais novo, ${menor}).`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -10),
    },
    alts,
  );
}

function questaoCalendario(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;

  if (nivel !== "facil" && rng.bool(0.35)) {
    const ano = rng.int(2027, 2040);
    const bissexto = (a: number) => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;
    const diaInicial = rng.int(0, 6);
    // De 1º de março de um ano até 1º de março do seguinte, atravessa 29/02 se o
    // ano seguinte for bissexto.
    const avanco = bissexto(ano + 1) ? 2 : 1;
    const correta = DIAS[(diaInicial + avanco) % 7];

    const alts = alternativasTexto(
      rng,
      correta,
      DIAS.filter((d) => d !== correta),
      5,
    );

    return montarQuestao(
      {
        id: ctx.id,
        tema: "classicos",
        subtema: "Calendário — ano a ano",
        nivel,
        enunciado: `1º de março de ${ano} cai numa ${DIAS[diaInicial]}. Em que dia da semana cairá 1º de março de ${ano + 1}?`,
        explicacao: `Um ano comum tem 365 dias = 52 semanas + 1 dia, então a data avança 1 dia da semana. ${
          bissexto(ano + 1)
            ? `Como ${ano + 1} é bissexto e o intervalo atravessa 29/02, o avanço é de 2 dias.`
            : `${ano + 1} não é bissexto, então o avanço é de 1 dia.`
        } ${DIAS[diaInicial]} + ${avanco} = ${correta}.`,
        tempoEsperadoSegundos: tempoEsperado(nivel, 5),
      },
      alts,
    );
  }

  const diaInicial = rng.int(0, 6);
  const n = nivel === "facil" ? rng.int(20, 80) : rng.int(80, 400);
  const resto = n % 7;
  const correta = DIAS[(diaInicial + resto) % 7];

  const alts = alternativasTexto(
    rng,
    correta,
    DIAS.filter((d) => d !== correta),
    5,
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "classicos",
      subtema: "Calendário — dias da semana",
      nivel,
      enunciado: `Hoje é ${DIAS[diaInicial]}. Que dia da semana será daqui a ${n} dias?`,
      explicacao: `A semana é um ciclo de 7: ${n} ÷ 7 = ${Math.floor(n / 7)} semanas e resto ${resto}. Avance ${resto} dia(s) a partir de ${DIAS[diaInicial]} → ${correta}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -25),
    },
    alts,
  );
}

function questaoTorneio(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const times = rng.pick([16, 32, 64, 128, 24, 48]);
  const correta = times - 1;

  const alts = alternativasNumericas(
    rng,
    correta,
    [times, times / 2, correta - 1, correta + 1, Math.round(times * 0.75)],
    { minimo: 1, inteiro: true },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "classicos",
      subtema: "Torneio de mata-mata",
      nivel,
      enunciado: `Num torneio de mata-mata com ${times} times, quantos jogos são disputados até sair o campeão?`,
      explicacao: `Cada jogo elimina exatamente 1 time. Para sobrar 1 campeão é preciso eliminar ${times} − 1 = ${correta} times, logo são ${correta} jogos.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -25),
    },
    alts,
  );
}

function questaoPesoRecursivo(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const objetos = [
    { nome: "tijolo", unidade: "kg" },
    { nome: "melão", unidade: "kg" },
    { nome: "livro", unidade: "kg" },
    { nome: "balde cheio de areia", unidade: "kg" },
  ];
  const obj = rng.pick(objetos);
  const divisor = rng.pick([2, 3, 4]);
  // base múltiplo de (divisor − 1) mantém a resposta inteira.
  const base = (divisor - 1) * rng.int(1, divisor === 2 ? 6 : 3);
  // P = base + P/divisor → P·(1 − 1/divisor) = base → P = base·divisor/(divisor−1)
  const correta = (base * divisor) / (divisor - 1);
  const fracaoTexto = divisor === 2 ? "meio" : divisor === 3 ? "um terço de" : "um quarto de";

  const alts = alternativasNumericas(
    rng,
    correta,
    [base * 2, base + divisor, base * divisor, correta + 1, correta - 1, base],
    { minimo: 0.5, passo: Number.isInteger(correta) ? 1 : 0.5, inteiro: Number.isInteger(correta) },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "classicos",
      subtema: "Equação disfarçada",
      nivel,
      enunciado: `Um ${obj.nome} pesa ${base} ${obj.unidade} mais ${fracaoTexto} ${obj.nome}. Quanto pesa o ${obj.nome}?`,
      explicacao: `Chame o peso de P: P = ${base} + P/${divisor} → P − P/${divisor} = ${base} → P·${divisor - 1}/${divisor} = ${base} → P = ${num(correta)} ${obj.unidade}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -5),
    },
    alts,
  );
}

function questaoPesagens(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const moedas = rng.pick([9, 27, 12, 8, 81]);
  const correta = Math.ceil(Math.log(moedas) / Math.log(3) - 1e-9);

  const alts = alternativasNumericas(
    rng,
    correta,
    [correta + 1, correta - 1, correta + 2, Math.ceil(Math.log2(moedas)), moedas - 1],
    { minimo: 1, inteiro: true },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "classicos",
      subtema: "Medições e pesagens",
      nivel,
      enunciado: `Você tem ${moedas} moedas idênticas na aparência, sendo exatamente uma mais leve, e uma balança de dois pratos (sem pesos). Qual é o número MÍNIMO de pesagens que garante encontrar a moeda falsa no pior caso?`,
      explicacao: `Cada pesagem tem 3 resultados possíveis (esquerda desce, direita desce, equilíbrio), então divide o grupo em 3 partes. Com k pesagens dá para distinguir até 3^k moedas. Como 3^${correta} = ${Math.pow(3, correta)} ≥ ${moedas} e 3^${correta - 1} = ${Math.pow(3, correta - 1)} < ${moedas}, o mínimo é ${correta} pesagens.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 20),
    },
    alts,
  );
}

function questaoCaixasRotuladas(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const pares = [
    { a: "maçãs", b: "laranjas" },
    { a: "parafusos", b: "pregos" },
    { a: "bolas azuis", b: "bolas vermelhas" },
  ];
  const par = rng.pick(pares);
  const correta = `A caixa rotulada "mistas".`;

  const alts = alternativasTexto(
    rng,
    correta,
    [
      `A caixa rotulada "${par.a}".`,
      `A caixa rotulada "${par.b}".`,
      "Qualquer uma das três resolve.",
      "Nenhuma resolve com uma única retirada.",
    ],
    5,
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "classicos",
      subtema: "Caixas rotuladas erradas",
      nivel,
      enunciado: `Três caixas contêm respectivamente só ${par.a}, só ${par.b} e uma mistura das duas. Os três rótulos ("${par.a}", "${par.b}" e "mistas") estão TODOS errados. De qual caixa você deve retirar UM único item para conseguir corrigir todos os rótulos?`,
      explicacao: `Da caixa rotulada "mistas". Como todos os rótulos estão errados, essa caixa é obrigatoriamente pura — o item retirado revela qual conteúdo ela tem. As outras duas se resolvem por eliminação: a caixa com o rótulo do conteúdo já descoberto não pode ser aquele conteúdo nem o próprio rótulo, então é a mistura, e a última é o que sobrou.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 10),
    },
    alts,
  );
}

// ---------------------------------------------------------------------------
// Ordenação — pistas verificadas por força bruta (solução única garantida)
// ---------------------------------------------------------------------------

function permutacoes<T>(arr: T[]): T[][] {
  if (arr.length <= 1) return [arr];
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i++) {
    const resto = [...arr.slice(0, i), ...arr.slice(i + 1)];
    for (const p of permutacoes(resto)) out.push([arr[i], ...p]);
  }
  return out;
}

function questaoOrdenacao(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const n = nivel === "dificil" ? 5 : 4;
  const nomes = rng.shuffle(NOMES).slice(0, n);
  const alvo = rng.shuffle(nomes);
  const todas = permutacoes(nomes);

  const pos = (perm: string[], nome: string) => perm.indexOf(nome);

  // A posição perguntada é escolhida ANTES das pistas para que nenhuma pista
  // entregue a resposta de graça.
  const posicaoPerguntada = rng.int(1, n);
  const indiceAlvo = posicaoPerguntada - 1;

  type Pista = { texto: string; ok: (p: string[]) => boolean };
  const candidatas: Pista[] = [];
  for (const a of nomes) {
    for (const b of nomes) {
      if (a === b) continue;
      candidatas.push({
        texto: `${a} está em alguma posição à esquerda de ${b}.`,
        ok: (p) => pos(p, a) < pos(p, b),
      });
      candidatas.push({
        texto: `${a} está imediatamente à esquerda de ${b}.`,
        ok: (p) => pos(p, a) + 1 === pos(p, b),
      });
      candidatas.push({
        texto: `${a} e ${b} são vizinhos.`,
        ok: (p) => Math.abs(pos(p, a) - pos(p, b)) === 1,
      });
      for (const c of nomes) {
        if (c === a || c === b) continue;
        candidatas.push({
          texto: `${a} está entre ${b} e ${c}.`,
          ok: (p) =>
            (pos(p, b) < pos(p, a) && pos(p, a) < pos(p, c)) ||
            (pos(p, c) < pos(p, a) && pos(p, a) < pos(p, b)),
        });
      }
    }
    if (indiceAlvo !== 0) {
      candidatas.push({ texto: `${a} é o primeiro da fila.`, ok: (p) => pos(p, a) === 0 });
    }
    if (indiceAlvo !== n - 1) {
      candidatas.push({ texto: `${a} é o último da fila.`, ok: (p) => pos(p, a) === n - 1 });
    }
    candidatas.push({
      texto: `${a} não está em nenhuma das pontas.`,
      ok: (p) => pos(p, a) !== 0 && pos(p, a) !== n - 1,
    });
  }

  const verdadeiras = rng.shuffle(candidatas.filter((c) => c.ok(alvo)));
  const pistas: Pista[] = [];
  let restantes = todas;
  for (const c of verdadeiras) {
    if (restantes.length === 1) break;
    const filtradas = restantes.filter((p) => c.ok(p));
    if (filtradas.length < restantes.length) {
      pistas.push(c);
      restantes = filtradas;
    }
  }

  // Se as pistas não isolaram uma única fila, revela posições de OUTRAS pessoas
  // (nunca a perguntada) até restar uma única ordem.
  for (let i = 0; i < n && restantes.length !== 1; i++) {
    if (i === indiceAlvo) continue;
    const nome = alvo[i];
    const posicao = i;
    pistas.push({
      texto: `${nome} ocupa a ${posicao + 1}ª posição.`,
      ok: (p) => pos(p, nome) === posicao,
    });
    restantes = restantes.filter((p) => pos(p, nome) === posicao);
  }

  const correta = alvo[indiceAlvo];
  const alts = alternativasTexto(rng, correta, nomes.filter((x) => x !== correta), Math.min(5, n));

  return montarQuestao(
    {
      id: ctx.id,
      tema: "classicos",
      subtema: "Ordenação e posições",
      nivel,
      enunciado: `${n} pessoas estão numa fila, numeradas da 1ª à ${n}ª posição da esquerda para a direita. Com base nas pistas, quem ocupa a ${posicaoPerguntada}ª posição?`,
      suporte: pistas.map((p, i) => `${i + 1}) ${p.texto}`),
      explicacao: `Desenhe a reta e posicione um a um, começando pela restrição mais rígida. A única ordem compatível com todas as pistas é: ${alvo.join(" — ")}. Logo, a ${posicaoPerguntada}ª posição é de ${correta}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 35),
    },
    alts,
  );
}

// ---------------------------------------------------------------------------
// Correspondência (quem é quem) — também validada por força bruta
// ---------------------------------------------------------------------------

function questaoCorrespondencia(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const n = 3;
  const nomes = rng.shuffle(NOMES).slice(0, n);
  const profissoes = rng.shuffle(PROFISSOES).slice(0, n);
  const cidades = rng.shuffle(CIDADES).slice(0, n);

  const permProf = permutacoes([0, 1, 2]);
  const permCid = permutacoes([0, 1, 2]);
  const mundos: { prof: number[]; cid: number[] }[] = [];
  for (const p of permProf) for (const c of permCid) mundos.push({ prof: p, cid: c });

  const alvo = { prof: rng.pick(permProf), cid: rng.pick(permCid) };

  // Pergunta escolhida antes das pistas: assim nenhuma pista entrega a resposta.
  const perguntaProfissao = rng.bool();
  const alvoIdx = rng.int(0, n - 1);

  type Pista = { texto: string; ok: (m: { prof: number[]; cid: number[] }) => boolean };
  const candidatas: Pista[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      candidatas.push({
        texto: `${nomes[i]} não é ${profissoes[j]}.`,
        ok: (m) => m.prof[i] !== j,
      });
      candidatas.push({
        texto: `${nomes[i]} não mora em ${cidades[j]}.`,
        ok: (m) => m.cid[i] !== j,
      });
      if (!(perguntaProfissao && i === alvoIdx)) {
        candidatas.push({
          texto: `${nomes[i]} é ${profissoes[j]}.`,
          ok: (m) => m.prof[i] === j,
        });
      }
      if (!(!perguntaProfissao && i === alvoIdx)) {
        candidatas.push({
          texto: `${nomes[i]} mora em ${cidades[j]}.`,
          ok: (m) => m.cid[i] === j,
        });
      }
      candidatas.push({
        texto: `Quem é ${profissoes[j]} mora em ${cidades[i]}.`,
        ok: (m) => {
          const idx = m.prof.indexOf(j);
          return idx >= 0 && m.cid[idx] === i;
        },
      });
      candidatas.push({
        texto: `Quem é ${profissoes[j]} não mora em ${cidades[i]}.`,
        ok: (m) => {
          const idx = m.prof.indexOf(j);
          return idx >= 0 && m.cid[idx] !== i;
        },
      });
    }
  }

  const verdadeiras = rng.shuffle(candidatas.filter((c) => c.ok(alvo)));
  const pistas: Pista[] = [];
  let restantes = mundos;
  for (const c of verdadeiras) {
    if (restantes.length === 1) break;
    const filtradas = restantes.filter((m) => c.ok(m));
    if (filtradas.length < restantes.length) {
      pistas.push(c);
      restantes = filtradas;
    }
  }
  // Fallback: revela dados de OUTRA pessoa até restar uma única configuração.
  for (let i = 0; i < n && restantes.length !== 1; i++) {
    if (i === alvoIdx) continue;
    const profI = alvo.prof[i];
    const cidI = alvo.cid[i];
    pistas.push({
      texto: `${nomes[i]} é ${profissoes[profI]} e mora em ${cidades[cidI]}.`,
      ok: (m) => m.prof[i] === profI && m.cid[i] === cidI,
    });
    restantes = restantes.filter((m) => m.prof[i] === profI && m.cid[i] === cidI);
  }

  const correta = perguntaProfissao
    ? profissoes[alvo.prof[alvoIdx]]
    : cidades[alvo.cid[alvoIdx]];
  const opcoes = perguntaProfissao ? profissoes : cidades;

  const alts = alternativasTexto(
    rng,
    correta,
    [
      ...opcoes.filter((o) => o !== correta),
      "Não é possível determinar com as pistas dadas.",
    ],
    4,
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "classicos",
      subtema: "Correspondência (quem é quem)",
      nivel,
      enunciado: `${nomes.join(", ")} têm profissões diferentes (${profissoes.join(", ")}) e moram em cidades diferentes (${cidades.join(", ")}). Com base nas pistas, ${perguntaProfissao ? `qual é a profissão de ${nomes[alvoIdx]}` : `onde mora ${nomes[alvoIdx]}`}?`,
      suporte: pistas.map((p, i) => `${i + 1}) ${p.texto}`),
      explicacao: `Monte uma tabela de cruzamento e marque X (impossível) e ✓ (confirmado) — cada ✓ elimina uma linha e uma coluna inteiras. A única combinação consistente é: ${nomes
        .map((nm, i) => `${nm} = ${profissoes[alvo.prof[i]]}, ${cidades[alvo.cid[i]]}`)
        .join("; ")}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 40),
    },
    alts,
  );
}

export function gerarClassico(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const opcoes: (() => Questao)[] =
    nivel === "facil"
      ? [
          () => questaoCalendario(ctx),
          () => questaoIdade(ctx),
          () => questaoTorneio(ctx),
          () => questaoPesoRecursivo(ctx),
        ]
      : nivel === "medio"
        ? [
            () => questaoIdade(ctx),
            () => questaoCalendario(ctx),
            () => questaoOrdenacao(ctx),
            () => questaoPesoRecursivo(ctx),
            () => questaoCaixasRotuladas(ctx),
            () => questaoTorneio(ctx),
          ]
        : [
            () => questaoOrdenacao(ctx),
            () => questaoCorrespondencia(ctx),
            () => questaoCorrespondencia(ctx),
            () => questaoPesagens(ctx),
            () => questaoIdade(ctx),
          ];
  return rng.pick(opcoes)();
}
