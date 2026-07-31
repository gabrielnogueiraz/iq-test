import type { Dificuldade, Questao, TemaId } from "@/lib/questoes/tipos";

export type TipoSessao = "simulado" | "pratica";

// Os Row usam `type` (e não `interface`) de propósito: o supabase-js exige que
// cada linha satisfaça `Record<string, unknown>`, e interfaces não têm assinatura
// de índice implícita — com `interface` o tipo da query resolve para `never`.
export type PerfilRow = {
  id: string;
  apelido: string;
  avatar_url: string | null;
  criado_em: string;
  atualizado_em: string;
};

export type TentativaRow = {
  id: string;
  usuario_id: string;
  tipo: TipoSessao;
  nivel: Dificuldade | null;
  tema: TemaId | null;
  total_questoes: number;
  duracao_segundos: number;
  acertos: number | null;
  pontuacao: number | null;
  tempo_gasto_segundos: number | null;
  questoes: Questao[];
  iniciado_em: string;
  finalizado_em: string | null;
};

export type RespostaRow = {
  id: string;
  tentativa_id: string;
  usuario_id: string;
  indice: number;
  tema: TemaId;
  subtema: string;
  nivel: Dificuldade;
  alternativa_marcada: string | null;
  alternativa_correta: string;
  correta: boolean;
  tempo_segundos: number;
  questao: Questao;
  criado_em: string;
};

export type LinhaRanking = {
  usuario_id: string;
  apelido: string;
  avatar_url: string | null;
  melhor_pontuacao: number;
  melhor_nivel: Dificuldade;
  melhor_acertos: number;
  total_simulados: number;
};

/**
 * Tipagem do banco no formato esperado pelo supabase-js (mesmo formato do
 * `supabase gen types`): cada tabela precisa de Row/Insert/Update/Relationships.
 */
export interface Database {
  public: {
    Tables: {
      perfis: {
        Row: PerfilRow;
        Insert: Partial<PerfilRow> & { id: string; apelido: string };
        Update: Partial<PerfilRow>;
        Relationships: [];
      };
      tentativas: {
        Row: TentativaRow;
        Insert: Omit<TentativaRow, "id" | "iniciado_em"> & {
          id?: string;
          iniciado_em?: string;
        };
        Update: Partial<TentativaRow>;
        Relationships: [];
      };
      respostas: {
        Row: RespostaRow;
        Insert: Omit<RespostaRow, "id" | "criado_em"> & {
          id?: string;
          criado_em?: string;
        };
        Update: Partial<RespostaRow>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      ranking_global: {
        Args: { limite?: number };
        Returns: LinhaRanking[];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}
