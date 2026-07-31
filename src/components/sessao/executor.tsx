"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Loader2,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { VisualAlternativa, VisualQuestao } from "@/components/questao/visual";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Progress,
} from "@/components/ui/primitivos";
import { finalizarSessao, type RespostaEnviada } from "@/lib/acoes/sessoes";
import { NOME_NIVEL, TEMAS_POR_ID } from "@/lib/questoes/temas";
import type { Questao } from "@/lib/questoes/tipos";
import { cn, formatarSegundos } from "@/lib/utils";

/** O gabarito não é enviado ao cliente enquanto a sessão está aberta. */
export type QuestaoEmProva = Omit<Questao, "correta" | "explicacao">;

interface EstadoSalvo {
  respostas: Record<number, string>;
  marcadas: number[];
  tempos: Record<number, number>;
}

const vazio: EstadoSalvo = { respostas: {}, marcadas: [], tempos: {} };

export function ExecutorSessao({
  tentativaId,
  questoes,
  iniciadoEm,
  duracaoSegundos,
  titulo,
  subtitulo,
}: {
  tentativaId: string;
  questoes: QuestaoEmProva[];
  iniciadoEm: string;
  duracaoSegundos: number;
  titulo: string;
  subtitulo: string;
}) {
  const router = useRouter();
  const chaveArmazenamento = `rascunho-sessao-${tentativaId}`;

  const [atual, setAtual] = React.useState(0);
  // O componente é montado só no cliente (ver executor-cliente.tsx), então dá
  // para restaurar o rascunho já no estado inicial — sem efeito de hidratação.
  const [estado, setEstado] = React.useState<EstadoSalvo>(() => {
    try {
      const bruto = localStorage.getItem(`rascunho-sessao-${tentativaId}`);
      if (bruto) return { ...vazio, ...(JSON.parse(bruto) as EstadoSalvo) };
    } catch {
      // Armazenamento indisponível: a sessão segue só em memória.
    }
    return vazio;
  });
  const [restante, setRestante] = React.useState(() =>
    Math.max(0, duracaoSegundos - Math.floor((Date.now() - new Date(iniciadoEm).getTime()) / 1000)),
  );
  const [enviando, setEnviando] = React.useState(false);

  const entradaNaQuestao = React.useRef<number>(Date.now());
  const enviadoRef = React.useRef(false);

  // Persiste o rascunho: efeito que só escreve num sistema externo.
  React.useEffect(() => {
    try {
      localStorage.setItem(chaveArmazenamento, JSON.stringify(estado));
    } catch {
      // Ignora cota cheia — não vale interromper a prova por isso.
    }
  }, [estado, chaveArmazenamento]);

  // Acumula o tempo gasto na questão que está saindo de foco.
  const registrarTempo = React.useCallback((indice: number) => {
    const agora = Date.now();
    const gasto = Math.round((agora - entradaNaQuestao.current) / 1000);
    entradaNaQuestao.current = agora;
    if (gasto <= 0) return;
    setEstado((e) => ({
      ...e,
      tempos: { ...e.tempos, [indice]: (e.tempos[indice] ?? 0) + gasto },
    }));
  }, []);

  const irPara = React.useCallback(
    (indice: number) => {
      setAtual((anterior) => {
        if (indice === anterior) return anterior;
        registrarTempo(anterior);
        return Math.max(0, Math.min(questoes.length - 1, indice));
      });
    },
    [registrarTempo, questoes.length],
  );

  // ------------------------------------------------------------------ envio
  const enviar = React.useCallback(
    async (automatico = false) => {
      if (enviadoRef.current) return;
      enviadoRef.current = true;
      setEnviando(true);

      const agora = Date.now();
      const extra = Math.round((agora - entradaNaQuestao.current) / 1000);
      const tempos = { ...estado.tempos };
      if (extra > 0) tempos[atual] = (tempos[atual] ?? 0) + extra;

      const payload: RespostaEnviada[] = questoes.map((_, indice) => ({
        indice,
        alternativa: estado.respostas[indice] ?? null,
        tempoSegundos: tempos[indice] ?? 0,
      }));

      const resultado = await finalizarSessao(tentativaId, payload);
      if (!resultado.ok) {
        enviadoRef.current = false;
        setEnviando(false);
        toast.error(resultado.erro);
        return;
      }

      try {
        localStorage.removeItem(chaveArmazenamento);
      } catch {
        // sem problema
      }
      if (automatico) toast.info("Tempo esgotado — respostas enviadas automaticamente.");
      router.replace(`/resultado/${tentativaId}`);
    },
    [atual, chaveArmazenamento, estado, questoes, router, tentativaId],
  );

  // ---------------------------------------------------------------- timer
  React.useEffect(() => {
    const tick = () => {
      const decorrido = Math.floor((Date.now() - new Date(iniciadoEm).getTime()) / 1000);
      const sobra = Math.max(0, duracaoSegundos - decorrido);
      setRestante(sobra);
      if (sobra === 0) void enviar(true);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [duracaoSegundos, iniciadoEm, enviar]);

  // Aviso ao fechar a aba com a prova aberta.
  React.useEffect(() => {
    const aviso = (e: BeforeUnloadEvent) => {
      if (enviadoRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, []);

  // Atalhos de teclado: 1–5 marcam, setas navegam.
  React.useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      if (alvo && ["INPUT", "TEXTAREA", "SELECT"].includes(alvo.tagName)) return;
      const questao = questoes[atual];
      if (!questao) return;

      if (/^[1-5]$/.test(e.key)) {
        const alternativa = questao.alternativas[Number(e.key) - 1];
        if (alternativa) {
          e.preventDefault();
          responder(atual, alternativa.id);
        }
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        irPara(atual + 1);
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        irPara(atual - 1);
      }
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [atual, questoes, irPara]);

  function responder(indice: number, alternativa: string) {
    setEstado((e) => ({ ...e, respostas: { ...e.respostas, [indice]: alternativa } }));
  }

  function alternarMarcada(indice: number) {
    setEstado((e) => ({
      ...e,
      marcadas: e.marcadas.includes(indice)
        ? e.marcadas.filter((i) => i !== indice)
        : [...e.marcadas, indice],
    }));
  }

  const questao = questoes[atual];
  const respondidas = Object.keys(estado.respostas).length;
  const emBranco = questoes.length - respondidas;
  const critico = restante <= 300;
  const progresso = (respondidas / questoes.length) * 100;

  return (
    <div className="flex flex-col gap-4">
      {/* ------------------------------------------------------------ topo */}
      <div className="sticky top-[57px] z-20 -mx-4 border-b-[1.5px] border-linha bg-fundo/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <h1 className="fonte-titulo truncate text-base font-bold leading-tight sm:text-lg">
              {titulo}
            </h1>
            <p className="fonte-mono text-[11px] uppercase tracking-wide text-tinta-suave">
              {subtitulo}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "fonte-mono rounded-[8px] border-[1.75px] px-3 py-1.5 text-lg font-semibold tabular-nums",
                critico ? "border-erro text-erro" : "border-tinta text-tinta",
              )}
              role="timer"
              aria-live="off"
              aria-label="Tempo restante"
            >
              {formatarSegundos(restante)}
            </div>
            <DialogoEnvio
              emBranco={emBranco}
              enviando={enviando}
              onConfirmar={() => void enviar(false)}
            />
          </div>
        </div>
        <div className="mt-2.5 flex items-center gap-3">
          <Progress value={progresso} className="h-2" aria-label="Questões respondidas" />
          <span className="fonte-mono shrink-0 text-xs text-tinta-suave">
            {respondidas}/{questoes.length}
          </span>
        </div>
      </div>

      {/* -------------------------------------------------------- navegador */}
      <nav aria-label="Ir para questão" className="flex flex-wrap gap-1.5">
        {questoes.map((_, i) => {
          const feita = estado.respostas[i] !== undefined;
          const marcada = estado.marcadas.includes(i);
          return (
            <button
              key={i}
              type="button"
              onClick={() => irPara(i)}
              aria-label={`Questão ${i + 1}${feita ? " (respondida)" : " (em branco)"}${marcada ? ", marcada para revisão" : ""}`}
              aria-current={i === atual ? "true" : undefined}
              className={cn(
                "fonte-mono relative size-8 cursor-pointer rounded-[6px] border-[1.5px] text-xs font-semibold transition-colors",
                i === atual
                  ? "border-caneta bg-caneta text-fundo"
                  : feita
                    ? "border-tinta bg-superficie text-tinta"
                    : "border-linha bg-superficie-2 text-tinta-suave hover:border-tinta",
              )}
            >
              {i + 1}
              {marcada ? (
                <span
                  className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-destaque"
                  aria-hidden
                />
              ) : null}
            </button>
          );
        })}
      </nav>

      {/* ---------------------------------------------------------- questão */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="fonte-mono text-sm font-semibold">
              Questão {atual + 1}
              <span className="text-tinta-suave">/{questoes.length}</span>
            </span>
            <Badge tom="tinta">{TEMAS_POR_ID[questao.tema].curto}</Badge>
            <Badge>{NOME_NIVEL[questao.nivel]}</Badge>
          </div>
          <Button
            variant={estado.marcadas.includes(atual) ? "suave" : "fantasma"}
            size="sm"
            onClick={() => alternarMarcada(atual)}
            aria-pressed={estado.marcadas.includes(atual)}
          >
            <Flag
              className={cn("size-4", estado.marcadas.includes(atual) && "fill-destaque text-destaque")}
            />
            {estado.marcadas.includes(atual) ? "Marcada" : "Marcar para revisão"}
          </Button>
        </div>

        <div className="margem-caderno mt-4 pl-4">
          <p className="text-[15px] leading-relaxed sm:text-base">{questao.enunciado}</p>
          {questao.suporte?.length ? (
            <div className="fonte-mono mt-3 rounded-[8px] border-[1.5px] border-linha bg-superficie-2 p-3.5 text-sm leading-relaxed">
              {questao.suporte.map((linha, i) => (
                <div key={i}>{linha}</div>
              ))}
            </div>
          ) : null}
        </div>

        {questao.visual ? <VisualQuestao visual={questao.visual} /> : null}

        <fieldset className="mt-4">
          <legend className="sr-only">Alternativas da questão {atual + 1}</legend>
          <ul className="flex flex-col gap-2">
            {questao.alternativas.map((alternativa, i) => {
              const marcada = estado.respostas[atual] === alternativa.id;
              return (
                <li key={alternativa.id}>
                  <button
                    type="button"
                    onClick={() => responder(atual, alternativa.id)}
                    aria-pressed={marcada}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3 rounded-[8px] border-[1.75px] p-3 text-left transition-colors",
                      marcada
                        ? "border-caneta bg-caneta-suave"
                        : "border-linha bg-superficie hover:border-tinta",
                    )}
                  >
                    <span
                      className={cn(
                        "fonte-mono flex size-7 shrink-0 items-center justify-center rounded-full border-[1.75px] text-xs font-bold",
                        marcada ? "border-caneta bg-caneta text-fundo" : "border-tinta text-tinta",
                      )}
                      aria-hidden
                    >
                      {alternativa.id}
                    </span>
                    {alternativa.visual ? (
                      <span className="flex items-center gap-3">
                        <VisualAlternativa visual={alternativa.visual} />
                      </span>
                    ) : (
                      <span className="text-[15px] leading-snug">{alternativa.texto}</span>
                    )}
                    <span className="ml-auto shrink-0 text-[10px] text-tinta-suave/70 max-sm:hidden">
                      tecla {i + 1}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </fieldset>

        <div className="mt-5 flex items-center justify-between gap-2">
          <Button
            variant="contorno"
            onClick={() => irPara(atual - 1)}
            disabled={atual === 0}
          >
            <ChevronLeft className="size-4" /> Anterior
          </Button>
          {estado.respostas[atual] !== undefined ? (
            <span className="fonte-mono flex items-center gap-1.5 text-xs text-acerto">
              <Check className="size-3.5" /> respondida
            </span>
          ) : (
            <span className="fonte-mono text-xs text-tinta-suave">em branco</span>
          )}
          <Button
            variant="contorno"
            onClick={() => irPara(atual + 1)}
            disabled={atual === questoes.length - 1}
          >
            Próxima <ChevronRight className="size-4" />
          </Button>
        </div>
      </Card>

      <p className="text-center text-xs text-tinta-suave">
        Suas marcações ficam salvas neste aparelho — se a página cair, é só voltar que a
        sessão continua de onde parou.
      </p>
    </div>
  );
}

function DialogoEnvio({
  emBranco,
  enviando,
  onConfirmar,
}: {
  emBranco: number;
  enviando: boolean;
  onConfirmar: () => void;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button disabled={enviando}>
          {enviando ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          <span className="max-sm:hidden">Entregar</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Entregar a prova?</DialogTitle>
        <DialogDescription>
          {emBranco > 0 ? (
            <span className="flex items-start gap-2 text-erro">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              Você ainda tem {emBranco} questão{emBranco > 1 ? "ões" : ""} em branco. Chute
              com eliminação vale mais que zero.
            </span>
          ) : (
            "Todas as questões foram respondidas. Depois de entregar, a correção e o gabarito comentado aparecem na tela de resultado."
          )}
        </DialogDescription>
        <div className="mt-5 flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="fantasma">Continuar respondendo</Button>
          </DialogClose>
          <Button onClick={onConfirmar} disabled={enviando}>
            {enviando ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            Entregar agora
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
