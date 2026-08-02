import type {
  Alternativa,
  Dificuldade,
  Questao,
  Rng,
  TemaId,
  VisualSpec,
} from "./tipos";

export const LETRAS = ["A", "B", "C", "D", "E"] as const;

export const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function letraDaPosicao(pos: number): string {
  // 1 = A ... 26 = Z, com volta cíclica.
  const i = ((pos - 1) % 26 + 26) % 26;
  return ALFABETO[i];
}

export function posicaoDaLetra(letra: string): number {
  return ALFABETO.indexOf(letra.toUpperCase()) + 1;
}

export function mdc(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export function fracao(num: number, den: number): string {
  if (den === 0) return "—";
  const sinal = num * den < 0 ? "-" : "";
  const n = Math.abs(num);
  const d = Math.abs(den);
  const g = mdc(n, d) || 1;
  const nn = n / g;
  const dd = d / g;
  if (dd === 1) return `${sinal}${nn}`;
  return `${sinal}${nn}/${dd}`;
}

export function fatorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

export function combinacao(n: number, p: number): number {
  if (p < 0 || p > n) return 0;
  let r = 1;
  for (let i = 1; i <= p; i++) r = (r * (n - p + i)) / i;
  return Math.round(r);
}

export function arranjo(n: number, p: number): number {
  let r = 1;
  for (let i = 0; i < p; i++) r *= n - i;
  return r;
}

/** Formata número com separador de milhar pt-BR e no máximo 2 casas. */
export function num(n: number): string {
  if (Number.isInteger(n)) return n.toLocaleString("pt-BR");
  return n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

/**
 * Tempo médio esperado por questão, no ritmo da prova real: 90 minutos para 20
 * questões, ou seja 270s por questão em média.
 *
 * Os valores mantêm a proporção fácil : médio : difícil que já existia
 * (55 : 85 : 125 no ritmo antigo de 90min/40q), dobrada para o ritmo atual.
 */
const TEMPO_BASE: Record<Dificuldade, number> = {
  facil: 110,
  medio: 170,
  dificil: 250,
};

/**
 * Os ajustes por subtema espalhados pelos geradores foram escritos na escala
 * antiga, então são escalados pelo mesmo fator do ritmo — assim o peso relativo
 * de cada subtema dentro do seu nível continua igual.
 */
const ESCALA_AJUSTE = 2;

export function tempoEsperado(nivel: Dificuldade, ajuste = 0): number {
  return TEMPO_BASE[nivel] + ajuste * ESCALA_AJUSTE;
}

/**
 * Constrói as alternativas de uma questão numérica.
 *
 * Os distratores nunca podem ser descartáveis por ordem de grandeza: todos
 * ficam dentro de uma faixa próxima da resposta correta (entre 40% e 250% do
 * valor, ou a ±(k) unidades quando o valor é pequeno).
 */
export function alternativasNumericas(
  rng: Rng,
  correta: number,
  distratoresPreferidos: number[],
  opcoes: {
    quantidade?: number;
    formatar?: (n: number) => string;
    inteiro?: boolean;
    minimo?: number;
    maximo?: number;
    /** Passo mínimo entre alternativas (evita distratores colados). */
    passo?: number;
  } = {},
): { alternativas: Alternativa[]; correta: string } {
  const qtd = opcoes.quantidade ?? 5;
  const formatar = opcoes.formatar ?? num;
  const inteiro = opcoes.inteiro ?? Number.isInteger(correta);
  const minimo = opcoes.minimo ?? Number.NEGATIVE_INFINITY;
  const maximo = opcoes.maximo ?? Number.POSITIVE_INFINITY;
  // Sem passo explícito: 1 para inteiros, 5% da grandeza (mínimo 0,5) para reais.
  const passo =
    opcoes.passo ?? (inteiro ? 1 : Math.max(Math.abs(correta) * 0.05, 0.5));

  const valores: number[] = [correta];
  const aceita = (v: number) => {
    if (!Number.isFinite(v)) return false;
    if (v < minimo || v > maximo) return false;
    if (valores.some((x) => Math.abs(x - v) < passo - 1e-9)) return false;
    if (inteiro && !Number.isInteger(v)) return false;
    if (valores.some((x) => Math.abs(x - v) < 1e-9)) return false;
    // Proximidade de grandeza: nada absurdamente longe da resposta.
    const escala = Math.max(Math.abs(correta), 1);
    if (Math.abs(v - correta) > escala * 1.6 && Math.abs(v - correta) > 12) {
      return false;
    }
    return true;
  };

  for (const d of distratoresPreferidos) {
    if (valores.length >= qtd) break;
    if (aceita(d)) valores.push(d);
  }

  let tentativas = 0;
  while (valores.length < qtd && tentativas < 600) {
    tentativas++;
    const escala = Math.max(Math.abs(correta), 4);
    const delta = (rng.next() * 0.5 + 0.02) * escala * (rng.bool() ? 1 : -1);
    let cand = correta + delta;
    if (inteiro) cand = Math.round(cand);
    else cand = Math.round(cand / passo) * passo;
    if (aceita(cand)) valores.push(cand);
  }
  // Fallback determinístico: passos a partir da correta, alternando o sinal.
  let k = 1;
  while (valores.length < qtd && k <= 400) {
    const cand = correta + Math.ceil(k / 2) * passo * (k % 2 === 0 ? 1 : -1);
    if (aceita(cand)) valores.push(cand);
    k++;
  }

  return montarAlternativas(
    rng,
    valores.map((v) => ({ texto: formatar(v), correta: v === correta })),
  );
}

export function montarAlternativas(
  rng: Rng,
  itens: { texto?: string; visual?: VisualSpec; correta: boolean }[],
): { alternativas: Alternativa[]; correta: string } {
  const embaralhado = rng.shuffle(itens);
  const alternativas: Alternativa[] = embaralhado.map((item, i) => ({
    id: LETRAS[i],
    texto: item.texto,
    visual: item.visual,
  }));
  const idx = embaralhado.findIndex((i) => i.correta);
  return { alternativas, correta: LETRAS[Math.max(0, idx)] };
}

/** Alternativas textuais: primeira do array é a correta. */
export function alternativasTexto(
  rng: Rng,
  correta: string,
  distratores: string[],
  quantidade = 5,
): { alternativas: Alternativa[]; correta: string } {
  const usados = new Set([correta]);
  const escolhidos: string[] = [];
  for (const d of rng.shuffle(distratores)) {
    if (escolhidos.length >= quantidade - 1) break;
    if (usados.has(d)) continue;
    usados.add(d);
    escolhidos.push(d);
  }
  return montarAlternativas(rng, [
    { texto: correta, correta: true },
    ...escolhidos.map((t) => ({ texto: t, correta: false })),
  ]);
}

export function montarQuestao(
  base: Omit<Questao, "alternativas" | "correta"> & {
    tema: TemaId;
  },
  alts: { alternativas: Alternativa[]; correta: string },
): Questao {
  return { ...base, alternativas: alts.alternativas, correta: alts.correta };
}
