"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Rabiscos da landing — traços de caneta que se desenham quando a seção entra
 * na tela.
 *
 * Três regras que valem para o conjunto:
 *  1. Vocabulário fechado: sublinhado, círculo e seta. Um efeito diferente por
 *     seção pareceria protótipo; repetir os mesmos três parece produto.
 *  2. O rabisco sempre aponta para algo — a palavra-chave, o número, o botão.
 *     Não existe traço decorativo solto.
 *  3. Nada de scroll listener: um IntersectionObserver por traço marca
 *     data-visivel no próprio nó, e o CSS cuida da animação. Sem re-render.
 */

type Cor = "caneta" | "erro" | "acerto" | "destaque" | "tinta";

const TRACO: Record<Cor, string> = {
  caneta: "var(--caneta)",
  erro: "var(--erro)",
  acerto: "var(--acerto)",
  destaque: "var(--destaque)",
  tinta: "var(--tinta)",
};

/** Marca o elemento como visível uma única vez, sem estado de React. */
function useDesenharAoAparecer<T extends HTMLElement | SVGElement>() {
  const ref = React.useRef<T>(null);

  React.useEffect(() => {
    const elemento = ref.current;
    if (!elemento) return;

    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (!entrada.isIntersecting) continue;
          entrada.target.setAttribute("data-visivel", "sim");
          observador.disconnect();
        }
      },
      { threshold: 0.55, rootMargin: "0px 0px -8% 0px" },
    );

    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  return ref;
}

interface PropsRabisco {
  cor?: Cor;
  atraso?: number;
  className?: string;
}

/**
 * Sublinhado de caneta sob uma palavra. Duas passadas levemente desalinhadas,
 * como quem sublinha rápido e volta por cima.
 */
export function Sublinhado({ cor = "destaque", atraso = 0, className }: PropsRabisco) {
  const ref = useDesenharAoAparecer<SVGSVGElement>();
  return (
    <svg
      ref={ref}
      viewBox="0 0 260 18"
      preserveAspectRatio="none"
      aria-hidden
      className={cn("rabisco pointer-events-none absolute -bottom-2 left-0 h-3 w-full", className)}
    >
      <path
        d="M4 11C46 5 88 13 132 7C172 2 214 11 256 6"
        className="traco-caneta"
        stroke={TRACO[cor]}
        strokeWidth={3.4}
        style={
          {
            "--tamanho-traco": 275,
            "--duracao": "0.55s",
            "--atraso": `${atraso}s`,
          } as React.CSSProperties
        }
      />
      <path
        d="M12 15C58 11 96 17 140 13C186 9 220 16 250 13"
        className="traco-caneta"
        stroke={TRACO[cor]}
        strokeWidth={2}
        opacity={0.55}
        style={
          {
            "--tamanho-traco": 250,
            "--duracao": "0.5s",
            "--atraso": `${atraso + 0.18}s`,
          } as React.CSSProperties
        }
      />
    </svg>
  );
}

/** Círculo irregular em volta de um número ou palavra curta. */
export function Circulado({ cor = "erro", atraso = 0, className }: PropsRabisco) {
  const ref = useDesenharAoAparecer<SVGSVGElement>();
  return (
    <svg
      ref={ref}
      viewBox="0 0 120 76"
      preserveAspectRatio="none"
      aria-hidden
      className={cn(
        "rabisco pointer-events-none absolute -left-3 -top-2 h-[calc(100%+1rem)] w-[calc(100%+1.5rem)]",
        className,
      )}
    >
      <path
        d="M92 14C76 6 38 4 20 18C4 31 6 55 24 65C43 75 88 74 104 58C117 45 113 22 94 13C82 7 58 5 42 10"
        className="traco-caneta"
        stroke={TRACO[cor]}
        strokeWidth={3}
        style={
          {
            "--tamanho-traco": 360,
            "--duracao": "0.75s",
            "--atraso": `${atraso}s`,
          } as React.CSSProperties
        }
      />
    </svg>
  );
}

/**
 * Seta curva apontando para um alvo (normalmente o botão de cadastro).
 * `direcao` decide de que lado ela nasce.
 */
export function Seta({
  cor = "caneta",
  atraso = 0,
  className,
  direcao = "direita-baixo",
}: PropsRabisco & { direcao?: "direita-baixo" | "esquerda-baixo" }) {
  const ref = useDesenharAoAparecer<SVGSVGElement>();
  const espelhar = direcao === "esquerda-baixo";

  return (
    <svg
      ref={ref}
      viewBox="0 0 130 96"
      aria-hidden
      className={cn("rabisco pointer-events-none absolute", className)}
      style={espelhar ? { transform: "scaleX(-1)" } : undefined}
    >
      <path
        d="M10 8C42 6 78 18 96 44C104 56 106 68 104 80"
        className="traco-caneta"
        stroke={TRACO[cor]}
        strokeWidth={3}
        style={
          {
            "--tamanho-traco": 190,
            "--duracao": "0.6s",
            "--atraso": `${atraso}s`,
          } as React.CSSProperties
        }
      />
      {/* Ponta da seta: dois riscos curtos, desenhados depois da curva. */}
      <path
        d="M92 62L104 82L116 60"
        className="traco-caneta"
        stroke={TRACO[cor]}
        strokeWidth={3}
        style={
          {
            "--tamanho-traco": 60,
            "--duracao": "0.28s",
            "--atraso": `${atraso + 0.5}s`,
          } as React.CSSProperties
        }
      />
    </svg>
  );
}

/**
 * Título escrito à mão: cada palavra é revelada da esquerda para a direita, na
 * ordem, como se estivesse sendo escrita. Roda no carregamento, sem depender
 * de scroll — é o primeiro contato com a página.
 */
export function TituloManuscrito({
  texto,
  className,
  indiceInicial = 0,
}: {
  texto: string;
  className?: string;
  indiceInicial?: number;
}) {
  const palavras = texto.split(" ");
  return (
    <span className={cn("escrita-mao", className)}>
      {palavras.map((palavra, i) => (
        <React.Fragment key={`${palavra}-${i}`}>
          <span style={{ "--indice": indiceInicial + i } as React.CSSProperties}>
            {palavra}
          </span>
          {i < palavras.length - 1 ? " " : null}
        </React.Fragment>
      ))}
    </span>
  );
}

/**
 * Envolve um trecho de texto e coloca o rabisco escolhido por cima/embaixo.
 * Existe para o rabisco nunca aparecer solto: ele só existe grudado no que
 * está reforçando.
 */
export function Destacado({
  children,
  marca,
  cor,
  atraso = 0,
  className,
}: {
  children: React.ReactNode;
  marca: "sublinhado" | "circulo";
  cor?: Cor;
  atraso?: number;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-block", className)}>
      {children}
      {marca === "sublinhado" ? (
        <Sublinhado cor={cor} atraso={atraso} />
      ) : (
        <Circulado cor={cor} atraso={atraso} />
      )}
    </span>
  );
}
