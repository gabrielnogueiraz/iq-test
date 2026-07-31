import { cn } from "@/lib/utils";

/**
 * Marcações de caneta desenhadas à mão (SVG puro, nada de fonte de ícone).
 *
 * Os traços são irregulares de propósito — a métrica é "professor corrigindo
 * prova a caneta", não "ícone de biblioteca". Todas entram com animação de
 * stroke-dasharray, respeitando `prefers-reduced-motion` via globals.css.
 */

export function CirculoErro({
  className,
  atraso = 0,
}: {
  className?: string;
  atraso?: number;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 size-full", className)}
      preserveAspectRatio="none"
    >
      {/* Volta irregular, como quem circula rápido a resposta errada. */}
      <path
        d="M78 21C63 12 34 10 20 24C6 38 9 63 25 76C41 89 74 91 86 74C96 60 92 34 74 22C64 15 44 12 30 18"
        className="traco-caneta anima-risca"
        stroke="var(--erro)"
        strokeWidth={3.2}
        style={
          {
            "--tamanho-traco": 340,
            "--duracao": "0.6s",
            "--atraso": `${atraso}s`,
          } as React.CSSProperties
        }
      />
    </svg>
  );
}

export function CheckAcerto({
  className,
  atraso = 0,
}: {
  className?: string;
  atraso?: number;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 size-full", className)}
      preserveAspectRatio="none"
    >
      {/* Check em dois tempos: descida curta e subida longa, como no papel. */}
      <path
        d="M16 52C24 60 30 68 38 79C50 55 66 32 88 14"
        className="traco-caneta anima-risca"
        stroke="var(--acerto)"
        strokeWidth={4}
        style={
          {
            "--tamanho-traco": 190,
            "--duracao": "0.4s",
            "--atraso": `${atraso}s`,
          } as React.CSSProperties
        }
      />
    </svg>
  );
}

/** Sublinhado de caneta, para destacar um trecho de texto. */
export function SublinhadoCaneta({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 12"
      aria-hidden
      preserveAspectRatio="none"
      className={cn("absolute -bottom-1 left-0 h-2.5 w-full", className)}
    >
      <path
        d="M2 8C40 3 70 9 104 5C140 1 168 8 198 4"
        className="traco-caneta anima-risca"
        stroke="var(--destaque)"
        strokeWidth={3}
        style={{ "--tamanho-traco": 210, "--duracao": "0.5s" } as React.CSSProperties}
      />
    </svg>
  );
}

/**
 * Carimbo de borracha rotacionado, usado na tela de resultado.
 * `texto` costuma ser "APROVADO", "REPROVADO" ou o percentual.
 */
export function Carimbo({
  texto,
  legenda,
  tom = "acerto",
  giro = -9,
  className,
}: {
  texto: string;
  legenda?: string;
  tom?: "acerto" | "erro" | "destaque";
  giro?: number;
  className?: string;
}) {
  const cor = `var(--${tom})`;
  return (
    <div
      className={cn("anima-carimbo select-none", className)}
      style={{ "--giro": `${giro}deg` } as React.CSSProperties}
      aria-hidden
    >
      <svg viewBox="0 0 260 120" className="w-full max-w-[260px]">
        {/* Filtro de "tinta gasta": ruído que come parte do traço. */}
        <filter id="carimbo-gasto">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="ruido" />
          <feDisplacementMap in="SourceGraphic" in2="ruido" scale="2.6" />
        </filter>
        <g filter="url(#carimbo-gasto)" opacity={0.92}>
          <rect
            x="6"
            y="6"
            width="248"
            height="108"
            rx="9"
            fill="none"
            stroke={cor}
            strokeWidth="5"
          />
          <rect
            x="15"
            y="15"
            width="230"
            height="90"
            rx="6"
            fill="none"
            stroke={cor}
            strokeWidth="2"
          />
          <text
            x="130"
            y={legenda ? 62 : 72}
            textAnchor="middle"
            fill={cor}
            style={{
              fontFamily: "var(--fonte-serif), serif",
              fontSize: 40,
              fontWeight: 700,
              letterSpacing: "0.06em",
            }}
          >
            {texto}
          </text>
          {legenda ? (
            <text
              x="130"
              y="90"
              textAnchor="middle"
              fill={cor}
              style={{
                fontFamily: "var(--fonte-mono), monospace",
                fontSize: 16,
                letterSpacing: "0.14em",
              }}
            >
              {legenda}
            </text>
          ) : null}
        </g>
      </svg>
    </div>
  );
}
