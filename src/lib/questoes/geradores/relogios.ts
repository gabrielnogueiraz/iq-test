import {
  alternativasNumericas,
  alternativasTexto,
  montarQuestao,
  num,
  tempoEsperado,
} from "../helpers";
import type { GeradorCtx, Questao } from "../tipos";

/**
 * Capítulo 2 da apostila — relógios.
 *
 * Fórmula central: ângulo = |30·H − 5,5·M|, corrigindo para o menor ângulo
 * (subtrair de 360 quando passa de 180). O ponteiro dos minutos ganha
 * 5,5°/min sobre o das horas — daí saem sobreposição, oposição e ângulo reto.
 */

export function anguloRelogio(h: number, m: number): number {
  const hh = h % 12;
  const bruto = Math.abs(30 * hh - 5.5 * m);
  return bruto > 180 ? 360 - bruto : bruto;
}

function hhmm(h: number, m: number): string {
  const hh = ((h - 1 + 12) % 12) + 1;
  return `${hh}h${String(m).padStart(2, "0")}`;
}

/** Converte minutos decimais em "XhYYminZZs". */
function horaExata(h: number, minutosDecimais: number): string {
  let minutos = Math.floor(minutosDecimais + 1e-9);
  let segundos = Math.round((minutosDecimais - minutos) * 60);
  if (segundos === 60) {
    segundos = 0;
    minutos += 1;
  }
  const hh = ((h - 1 + 12) % 12) + 1;
  return `${hh}h${String(minutos).padStart(2, "0")}min${String(segundos).padStart(2, "0")}s`;
}

function grausTexto(g: number): string {
  return `${num(g)}°`;
}

function questaoAngulo(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const h = rng.int(1, 12);
  const m =
    nivel === "facil"
      ? rng.pick([0, 10, 20, 30, 40, 50])
      : nivel === "medio"
        ? rng.int(1, 11) * 5
        : rng.int(1, 59);

  const menor = anguloRelogio(h, m);
  const semCorrecao = (() => {
    const b = Math.abs(30 * (h % 12) - 6 * m);
    return b > 180 ? 360 - b : b;
  })();

  const pedeMaior = nivel === "dificil" && rng.bool(0.25) && menor < 180;
  const correta = pedeMaior ? 360 - menor : menor;

  const alts = alternativasNumericas(
    rng,
    correta,
    [
      semCorrecao,
      pedeMaior ? menor : 360 - menor,
      correta + 15,
      correta - 15,
      Math.abs(30 * (h % 12) - 5.5 * m),
      correta + 5,
      correta - 5,
      correta + 30,
    ],
    {
      minimo: 0,
      maximo: pedeMaior ? 360 : 180,
      inteiro: Number.isInteger(correta),
      passo: Number.isInteger(correta) ? 1 : 0.5,
      formatar: grausTexto,
    },
  );

  return montarQuestao(
    {
      id: ctx.id,
      tema: "relogios",
      subtema: pedeMaior ? "Maior ângulo entre ponteiros" : "Ângulo entre ponteiros",
      nivel,
      enunciado: `Qual é o ${pedeMaior ? "maior" : "menor"} ângulo formado pelos ponteiros de um relógio às ${hhmm(h, m)}?`,
      visual: { kind: "relogio", horas: h, minutos: m },
      explicacao: `Ângulo = |30×H − 5,5×M| = |30×${h % 12} − 5,5×${m}| = |${num(30 * (h % 12))} − ${num(5.5 * m)}| = ${num(Math.abs(30 * (h % 12) - 5.5 * m))}°.${
        Math.abs(30 * (h % 12) - 5.5 * m) > 180
          ? ` Como passou de 180°, o menor ângulo é 360 − ${num(Math.abs(30 * (h % 12) - 5.5 * m))} = ${num(menor)}°.`
          : ""
      }${pedeMaior ? ` O maior ângulo é o replemento: 360 − ${num(menor)} = ${num(correta)}°.` : ""} Atenção: o ponteiro das horas anda 0,5° por minuto — quem esquece isso responde ${num(semCorrecao)}°.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -10),
    },
    alts,
  );
}

function questaoSobreposicao(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const h = rng.int(1, 11);
  // Às h horas o ponteiro das horas está 30h graus à frente; os minutos ganham 5,5°/min.
  const minutos = (30 * h) / 5.5;
  const correta = horaExata(h, minutos);

  const alts = alternativasTexto(rng, correta, [
    horaExata(h, 5 * h), // erro: ignorar o avanço do ponteiro das horas
    horaExata(h, minutos + 1),
    horaExata(h, minutos - 1),
    horaExata(h, (30 * h) / 6),
    horaExata(h, minutos + 5),
    horaExata(h + 1, minutos),
  ]);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "relogios",
      subtema: "Sobreposição de ponteiros",
      nivel,
      enunciado: `Entre ${h}h e ${h + 1}h, a que horas os ponteiros do relógio se sobrepõem?`,
      explicacao: `Às ${h}h o ponteiro das horas está ${30 * h}° à frente. O ponteiro dos minutos ganha 5,5° por minuto, então precisa de ${30 * h} ÷ 5,5 = ${minutos.toFixed(2)} min. Resposta: ${correta}. (Confere com a regra geral: as sobreposições ocorrem a cada 720/11 ≈ 65min27s.)`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 20),
    },
    alts,
  );
}

function questaoOposicaoOuReto(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const alvo = rng.bool(0.5) ? 180 : 90;

  // Procura uma hora h para a qual exista solução M dentro de [0, 60).
  const candidatos: { h: number; m: number }[] = [];
  for (let h = 1; h <= 12; h++) {
    for (const sinal of [1, -1]) {
      const m = (30 * (h % 12) + sinal * alvo) / 5.5;
      if (m >= 0.5 && m < 59.5) candidatos.push({ h, m });
    }
  }
  const escolha = rng.pick(candidatos);
  const correta = horaExata(escolha.h, escolha.m);

  const alts = alternativasTexto(rng, correta, [
    horaExata(escolha.h, escolha.m + 1),
    horaExata(escolha.h, escolha.m - 1),
    horaExata(escolha.h, (30 * (escolha.h % 12) + alvo) / 6),
    horaExata(escolha.h, escolha.m + 3),
    horaExata(escolha.h, escolha.m - 3),
    horaExata(escolha.h, (30 * (escolha.h % 12) - alvo) / 5.5 + 60),
  ]);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "relogios",
      subtema: alvo === 180 ? "Oposição de ponteiros" : "Ângulo reto entre ponteiros",
      nivel,
      enunciado: `Entre ${escolha.h}h e ${escolha.h + 1}h, a que horas os ponteiros formam um ângulo de ${alvo}°?`,
      explicacao: `Use |30×H − 5,5×M| = ${alvo} com H = ${escolha.h % 12}: 5,5M = ${num(30 * (escolha.h % 12))} ${escolha.m * 5.5 > 30 * (escolha.h % 12) ? "+" : "−"} ${alvo} → M = ${escolha.m.toFixed(2)} min. Resposta: ${correta}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 25),
    },
    alts,
  );
}

function questaoEspelho(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const h = rng.int(1, 11);
  const m = rng.int(1, 11) * 5;
  const realH = 11 - h === 0 ? 12 : 11 - h;
  const realM = 60 - m;
  const correta = hhmm(realM === 60 ? realH + 1 : realH, realM === 60 ? 0 : realM);

  const desloca = (hh: number, dh: number) => ((hh - 1 + dh + 24) % 12) + 1;
  const alts = alternativasTexto(rng, correta, [
    hhmm(12 - h, m),
    hhmm(realH, m),
    hhmm(h, realM),
    hhmm(desloca(realH, 1), realM),
    hhmm(desloca(realH, -1), realM),
    hhmm(desloca(realH, 1), m),
    hhmm(desloca(realH, -1), m),
    hhmm(desloca(realH, 2), realM),
    hhmm(realH, (realM + 5) % 60),
    hhmm(realH, (realM + 55) % 60),
    hhmm(desloca(12 - h, 1), m),
  ]);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "relogios",
      subtema: "Horário no espelho",
      nivel,
      enunciado: `Um relógio analógico visto no espelho mostra ${hhmm(h, m)}. Que horas são de verdade?`,
      visual: { kind: "relogio", horas: h, minutos: m, espelhado: true },
      explicacao: `Horário real + horário refletido = 12h. Atalho: 11h60 − ${hhmm(h, m)} = ${correta}.`,
      tempoEsperadoSegundos: tempoEsperado(nivel, -15),
    },
    alts,
  );
}

function questaoAtrasoAdianto(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const adianta = rng.bool();
  const k = rng.int(2, 6);
  const horaInicial = rng.pick([6, 8, 12, 14, 18]);
  const horasReais = rng.int(5, 12);

  const minutosMarcados = horasReais * (60 + (adianta ? k : -k));
  const totalMin = horaInicial * 60 + minutosMarcados;
  const hFinal = Math.floor(totalMin / 60) % 24;
  const mFinal = Math.round(totalMin % 60);
  const fmt = (hh: number, mm: number) =>
    `${String(((hh % 24) + 24) % 24).padStart(2, "0")}h${String(((mm % 60) + 60) % 60).padStart(2, "0")}`;
  const correta = fmt(hFinal, mFinal);

  const horaRealFinal = (horaInicial + horasReais) % 24;
  const alts = alternativasTexto(rng, correta, [
    fmt(horaRealFinal, 0),
    fmt(horaRealFinal, adianta ? -k * horasReais : k * horasReais),
    fmt(hFinal, mFinal + 10),
    fmt(hFinal, mFinal - 10),
    fmt(horaRealFinal, adianta ? k : -k),
  ]);

  return montarQuestao(
    {
      id: ctx.id,
      tema: "relogios",
      subtema: adianta ? "Relógio adiantado" : "Relógio atrasado",
      nivel,
      enunciado: `Um relógio ${adianta ? "adianta" : "atrasa"} ${k} minutos por hora. Ele foi acertado às ${fmt(horaInicial, 0)}. Que horas ele marcará quando tiverem se passado ${horasReais} horas reais?`,
      explicacao: `Regra de três: a cada hora real o relógio conta ${60 + (adianta ? k : -k)} minutos. Em ${horasReais} horas reais: ${horasReais} × ${60 + (adianta ? k : -k)} = ${minutosMarcados} min = ${Math.floor(minutosMarcados / 60)}h${String(minutosMarcados % 60).padStart(2, "0")}. Somando a ${fmt(horaInicial, 0)}: ${correta}. (O horário real seria ${fmt(horaRealFinal, 0)}.)`,
      tempoEsperadoSegundos: tempoEsperado(nivel, 15),
    },
    alts,
  );
}

export function gerarRelogio(ctx: GeradorCtx): Questao {
  const { rng, nivel } = ctx;
  const pesos: (() => Questao)[] =
    nivel === "facil"
      ? [
          () => questaoAngulo(ctx),
          () => questaoAngulo(ctx),
          () => questaoAngulo(ctx),
          () => questaoEspelho(ctx),
        ]
      : nivel === "medio"
        ? [
            () => questaoAngulo(ctx),
            () => questaoAngulo(ctx),
            () => questaoEspelho(ctx),
            () => questaoAtrasoAdianto(ctx),
            () => questaoSobreposicao(ctx),
          ]
        : [
            () => questaoAngulo(ctx),
            () => questaoSobreposicao(ctx),
            () => questaoOposicaoOuReto(ctx),
            () => questaoOposicaoOuReto(ctx),
            () => questaoAtrasoAdianto(ctx),
          ];
  return rng.pick(pesos)();
}
