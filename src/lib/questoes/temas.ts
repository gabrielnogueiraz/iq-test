import type { Dificuldade, TemaId } from "./tipos";

export interface Tema {
  id: TemaId;
  nome: string;
  /** Rótulo curto para gráficos e chips. */
  curto: string;
  capitulo: string;
  descricao: string;
  /** Ícone lucide-react correspondente. */
  icone: string;
  /**
   * Peso na distribuição do simulado completo de 20 questões, proporcional à
   * frequência típica em testes de raciocínio lógico de processo seletivo:
   * sequências e lógica pesam mais; problemas clássicos, menos.
   */
  questoesNoSimulado: number;
}

export const TEMAS: Tema[] = [
  {
    id: "sequencias",
    nome: "Sequências numéricas e de letras",
    curto: "Sequências",
    capitulo: "Capítulo 1",
    descricao: "PA, PG, Fibonacci, triangulares, quadrados, intercaladas e séries de letras.",
    icone: "TrendingUp",
    questoesNoSimulado: 4,
  },
  {
    id: "argumentos",
    nome: "Argumentos lógicos e dedução",
    curto: "Argumentos",
    capitulo: "Capítulo 4",
    descricao: "Modus Ponens/Tollens, falácias, contrapositiva, categóricas e quem mente.",
    icone: "GitBranch",
    questoesNoSimulado: 3,
  },
  {
    id: "relogios",
    nome: "Relógios",
    curto: "Relógios",
    capitulo: "Capítulo 2",
    descricao: "Ângulo entre ponteiros, sobreposição, oposição, espelho e relógios desregulados.",
    icone: "Clock",
    questoesNoSimulado: 3,
  },
  {
    id: "matrizes",
    nome: "Matrizes e padrões visuais",
    curto: "Matrizes",
    capitulo: "Capítulo 3",
    descricao: "Estilo Raven: rotação, contagem, alternância, translação e regras combinadas.",
    icone: "Grid3x3",
    questoesNoSimulado: 3,
  },
  {
    id: "proposicoes",
    nome: "Proposições, conectivos e negações",
    curto: "Proposições",
    capitulo: "Capítulo 5",
    descricao: "Tabela de negações, equivalências do condicional e classificação de fórmulas.",
    icone: "ToggleLeft",
    questoesNoSimulado: 2,
  },
  {
    id: "combinatoria",
    nome: "Análise combinatória",
    curto: "Combinatória",
    capitulo: "Capítulo 7",
    descricao: "Permutação, arranjo, combinação, repetição, circular e o PFC.",
    icone: "Shuffle",
    questoesNoSimulado: 1,
  },
  {
    id: "probabilidade",
    nome: "Probabilidade e estatística",
    curto: "Probabilidade",
    capitulo: "Capítulo 8",
    descricao: "Regras do E e do OU, sem reposição, média/mediana/moda e casa dos pombos.",
    icone: "Dices",
    questoesNoSimulado: 1,
  },
  {
    id: "conjuntos",
    nome: "Conjuntos e diagramas de Venn",
    curto: "Conjuntos",
    capitulo: "Capítulo 6",
    descricao: "União de 2 e 3 conjuntos, complemento e preenchimento de regiões.",
    icone: "Circle",
    questoesNoSimulado: 1,
  },
  {
    id: "dominos",
    nome: "Dominós, dados e cartas",
    curto: "Dominós/dados",
    capitulo: "Seção 3.4",
    descricao: "Sequências disfarçadas de imagem: metades, faces opostas somando 7 e naipes.",
    icone: "Layers",
    questoesNoSimulado: 1,
  },
  {
    id: "classicos",
    nome: "Problemas clássicos",
    curto: "Clássicos",
    capitulo: "Capítulo 9",
    descricao: "Idade, calendário, pesagens, ordenação e correspondência (quem é quem).",
    icone: "Puzzle",
    questoesNoSimulado: 1,
  },
];

export const TEMAS_POR_ID: Record<TemaId, Tema> = Object.fromEntries(
  TEMAS.map((t) => [t.id, t]),
) as Record<TemaId, Tema>;

export const NIVEIS: { id: Dificuldade; nome: string; descricao: string }[] = [
  {
    id: "facil",
    nome: "Fácil",
    descricao: "Uma regra por questão, números pequenos, cálculo direto. Bom para aquecer.",
  },
  {
    id: "medio",
    nome: "Médio",
    descricao:
      "Duas etapas de raciocínio, faixas numéricas maiores. É o nível que costuma cair na prova.",
  },
  {
    id: "dificil",
    nome: "Difícil",
    descricao: "Regras combinadas, pegadinhas e contas de mais fôlego. Treino acima do exigido.",
  },
];

export const NOME_NIVEL: Record<Dificuldade, string> = {
  facil: "Fácil",
  medio: "Médio",
  dificil: "Difícil",
};

/**
 * Total de questões e duração de cada modalidade.
 *
 * O simulado espelha o formato confirmado da prova real: 20 questões em 90
 * minutos, com aprovação em 14 acertos (70%). A prática por tema é treino
 * isolado e segue formato próprio, mais curto.
 */
export const CONFIG_SIMULADO = { questoes: 20, minutos: 90 };
export const CONFIG_PRATICA = { questoes: 10, minutos: 30 };
