/**
 * Tipos compartilhados por todos os geradores de questão.
 *
 * Uma questão gerada é auto-contida: carrega enunciado, alternativas,
 * gabarito, explicação e (quando visual) os dados estruturados para que o
 * componente de renderização desenhe o SVG. Nenhuma imagem estática é usada.
 */

export type Dificuldade = "facil" | "medio" | "dificil";

export type TemaId =
  | "sequencias"
  | "relogios"
  | "matrizes"
  | "dominos"
  | "argumentos"
  | "proposicoes"
  | "conjuntos"
  | "combinatoria"
  | "probabilidade"
  | "classicos";

export type Preenchimento = "branco" | "cinza" | "preto";
export type Forma =
  | "circulo"
  | "quadrado"
  | "triangulo"
  | "losango"
  | "seta"
  | "estrela";
export type Tamanho = "p" | "m" | "g";

/** Descrição declarativa de uma célula de matriz / figura de sequência visual. */
export interface CelulaSpec {
  forma: Forma;
  preenchimento: Preenchimento;
  /** Graus, sentido horário. */
  rotacao: number;
  /** Quantos elementos idênticos desenhar dentro da célula (1 a 9). */
  quantidade: number;
  tamanho: Tamanho;
  /** 0 = superior esquerdo, 1 = superior direito, 2 = inferior direito, 3 = inferior esquerdo. */
  pontoCanto?: number;
}

export type Naipe = "copas" | "ouros" | "espadas" | "paus";

export type VisualSpec =
  | { kind: "matriz"; linhas: number; colunas: number; celulas: (CelulaSpec | null)[] }
  | { kind: "celula"; celula: CelulaSpec }
  | { kind: "sequencia-figuras"; celulas: (CelulaSpec | null)[] }
  | { kind: "dominos"; pecas: ([number, number] | null)[] }
  | { kind: "dado"; faces: number[] }
  | { kind: "cartas"; cartas: ({ valor: number; naipe: Naipe } | null)[] }
  | { kind: "relogio"; horas: number; minutos: number; espelhado?: boolean }
  | {
      kind: "venn";
      rotulos: [string, string] | [string, string, string];
      regioes: Record<string, number | string>;
      fora?: number | string;
    };

export interface Alternativa {
  id: string; // "A" | "B" | "C" | "D" | "E"
  texto?: string;
  visual?: VisualSpec;
}

export interface Questao {
  id: string;
  tema: TemaId;
  subtema: string;
  nivel: Dificuldade;
  enunciado: string;
  /** Texto monoespaçado auxiliar (ex.: a própria sequência, premissas). */
  suporte?: string[];
  visual?: VisualSpec;
  alternativas: Alternativa[];
  correta: string;
  explicacao: string;
  /** Tempo médio esperado de resolução, em segundos. Varia com a dificuldade. */
  tempoEsperadoSegundos: number;
}

export interface GeradorCtx {
  nivel: Dificuldade;
  rng: Rng;
  id: string;
}

export interface Rng {
  next(): number;
  int(min: number, max: number): number;
  pick<T>(arr: readonly T[]): T;
  shuffle<T>(arr: T[]): T[];
  bool(p?: number): boolean;
}

export type Gerador = (ctx: GeradorCtx) => Questao;
