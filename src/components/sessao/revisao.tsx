import { CheckCircle2, ChevronDown, CircleSlash, XCircle } from "lucide-react";
import { CheckAcerto, CirculoErro } from "@/components/marcas";
import { VisualAlternativa, VisualQuestao } from "@/components/questao/visual";
import { Badge } from "@/components/ui/badge";
import { NOME_NIVEL, TEMAS_POR_ID } from "@/lib/questoes/temas";
import type { Questao } from "@/lib/questoes/tipos";
import { cn } from "@/lib/utils";

export interface ItemRevisao {
  indice: number;
  questao: Questao;
  alternativaMarcada: string | null;
  alternativaCorreta: string;
  correta: boolean;
  tempoSegundos: number;
}

export function Revisao({ itens }: { itens: ItemRevisao[] }) {
  return (
    <ol className="flex flex-col gap-3">
      {itens.map((item) => (
        <li key={item.indice}>
          <ItemDeRevisao item={item} />
        </li>
      ))}
    </ol>
  );
}

function ItemDeRevisao({ item }: { item: ItemRevisao }) {
  const { questao } = item;
  const emBranco = item.alternativaMarcada === null;

  return (
    <details
      className={cn(
        "cartao group overflow-hidden",
        item.correta ? "border-acerto" : emBranco ? "border-linha" : "border-erro",
      )}
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
        <span
          className={cn(
            "fonte-mono flex size-8 shrink-0 items-center justify-center rounded-[6px] border-[1.75px] text-xs font-bold",
            item.correta
              ? "border-acerto text-acerto"
              : emBranco
                ? "border-linha text-tinta-suave"
                : "border-erro text-erro",
          )}
        >
          {item.indice + 1}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <Badge tom="tinta">{TEMAS_POR_ID[questao.tema].curto}</Badge>
            <Badge>{questao.subtema}</Badge>
            <Badge>{NOME_NIVEL[questao.nivel]}</Badge>
            <span className="fonte-mono text-[11px] text-tinta-suave">
              {item.tempoSegundos}s (esperado ~{questao.tempoEsperadoSegundos}s)
            </span>
          </span>
          <span className="mt-1 block truncate text-sm text-tinta-suave">
            {questao.enunciado}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {item.correta ? (
            <CheckCircle2 className="size-5 text-acerto" />
          ) : emBranco ? (
            <CircleSlash className="size-5 text-tinta-suave" />
          ) : (
            <XCircle className="size-5 text-erro" />
          )}
          <ChevronDown className="size-4 text-tinta-suave transition-transform group-open:rotate-180" />
        </span>
      </summary>

      <div className="border-t-[1.5px] border-linha p-4">
        <div className="margem-caderno pl-4">
          <p className="leading-relaxed">{questao.enunciado}</p>
          {questao.suporte?.length ? (
            <div className="fonte-mono mt-3 rounded-[8px] border-[1.5px] border-linha bg-superficie-2 p-3.5 text-sm leading-relaxed">
              {questao.suporte.map((linha, i) => (
                <div key={i}>{linha}</div>
              ))}
            </div>
          ) : null}
        </div>

        {questao.visual ? <VisualQuestao visual={questao.visual} /> : null}

        <ul className="mt-4 flex flex-col gap-2">
          {questao.alternativas.map((alternativa) => {
            const ehCorreta = alternativa.id === item.alternativaCorreta;
            const ehMarcada = alternativa.id === item.alternativaMarcada;
            const erradaMarcada = ehMarcada && !ehCorreta;

            return (
              <li
                key={alternativa.id}
                className={cn(
                  "relative flex items-center gap-3 rounded-[8px] border-[1.75px] p-3",
                  ehCorreta
                    ? "border-acerto bg-acerto/8"
                    : erradaMarcada
                      ? "border-erro bg-erro/8"
                      : "border-linha bg-superficie",
                )}
              >
                <span className="relative flex size-8 shrink-0 items-center justify-center">
                  <span
                    className={cn(
                      "fonte-mono flex size-7 items-center justify-center rounded-full border-[1.75px] text-xs font-bold",
                      ehCorreta
                        ? "border-acerto text-acerto"
                        : erradaMarcada
                          ? "border-erro text-erro"
                          : "border-tinta text-tinta",
                    )}
                  >
                    {alternativa.id}
                  </span>
                  {ehCorreta ? <CheckAcerto /> : null}
                  {erradaMarcada ? <CirculoErro /> : null}
                </span>

                {alternativa.visual ? (
                  <VisualAlternativa visual={alternativa.visual} />
                ) : (
                  <span className="text-[15px] leading-snug">{alternativa.texto}</span>
                )}

                <span className="fonte-mono ml-auto shrink-0 text-[10px] uppercase tracking-wide">
                  {ehCorreta ? (
                    <span className="text-acerto">gabarito</span>
                  ) : erradaMarcada ? (
                    <span className="text-erro">sua resposta</span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>

        {emBranco ? (
          <p className="fonte-mono mt-3 text-xs text-tinta-suave">
            Você deixou esta questão em branco.
          </p>
        ) : null}

        <div className="mt-4 rounded-[8px] border-[1.5px] border-caneta bg-caneta-suave p-4">
          <p className="fonte-mono text-[11px] uppercase tracking-wide text-caneta">
            Gabarito comentado
          </p>
          <p className="mt-1.5 text-sm leading-relaxed">{questao.explicacao}</p>
        </div>
      </div>
    </details>
  );
}
