import * as React from "react";
import { cn } from "@/lib/utils";
import type { CelulaSpec, Forma, Naipe, VisualSpec } from "@/lib/questoes/tipos";

/**
 * Renderiza os dados estruturados de uma questão visual como SVG gerado.
 * Nenhuma imagem estática é usada — matriz, dominó, dado, carta, relógio e
 * diagrama de Venn são desenhados a partir do `VisualSpec`.
 */

const PREENCHIMENTO_SVG: Record<CelulaSpec["preenchimento"], string> = {
  branco: "transparent",
  cinza: "color-mix(in srgb, var(--tinta) 32%, transparent)",
  preto: "var(--tinta)",
};

const ESCALA_TAMANHO: Record<CelulaSpec["tamanho"], number> = { p: 0.62, m: 0.82, g: 1 };

function caminhoDaForma(forma: Forma, r: number): React.ReactElement {
  switch (forma) {
    case "circulo":
      return <circle cx={0} cy={0} r={r} />;
    case "quadrado":
      return <rect x={-r} y={-r} width={r * 2} height={r * 2} rx={r * 0.12} />;
    case "triangulo":
      return <polygon points={`0,${-r} ${r * 0.92},${r * 0.72} ${-r * 0.92},${r * 0.72}`} />;
    case "losango":
      return <polygon points={`0,${-r} ${r},0 0,${r} ${-r},0`} />;
    case "estrela": {
      const pontos: string[] = [];
      for (let i = 0; i < 10; i++) {
        const raio = i % 2 === 0 ? r : r * 0.45;
        const ang = (Math.PI / 5) * i - Math.PI / 2;
        pontos.push(`${(Math.cos(ang) * raio).toFixed(2)},${(Math.sin(ang) * raio).toFixed(2)}`);
      }
      return <polygon points={pontos.join(" ")} />;
    }
    case "seta":
      return (
        <polygon
          points={`0,${-r} ${r * 0.62},${-r * 0.1} ${r * 0.26},${-r * 0.1} ${r * 0.26},${r} ${-r * 0.26},${r} ${-r * 0.26},${-r * 0.1} ${-r * 0.62},${-r * 0.1}`}
        />
      );
  }
}

/** Distribui `n` elementos numa grade centrada dentro do quadrado 0–100. */
function posicoes(n: number): { x: number; y: number; raioBase: number }[] {
  const colunas = Math.ceil(Math.sqrt(n));
  const linhas = Math.ceil(n / colunas);
  const passoX = 100 / colunas;
  const passoY = 100 / linhas;
  const raioBase = Math.min(passoX, passoY) * 0.36;
  const saida: { x: number; y: number; raioBase: number }[] = [];
  for (let i = 0; i < n; i++) {
    const linha = Math.floor(i / colunas);
    const coluna = i % colunas;
    const nestaLinha = Math.min(colunas, n - linha * colunas);
    const larguraLinha = nestaLinha * passoX;
    const offsetX = (100 - larguraLinha) / 2;
    saida.push({
      x: offsetX + passoX * (coluna + 0.5),
      y: passoY * (linha + 0.5),
      raioBase,
    });
  }
  return saida;
}

const CANTOS: [number, number][] = [
  [13, 13],
  [87, 13],
  [87, 87],
  [13, 87],
];

export function Celula({ celula, className }: { celula: CelulaSpec; className?: string }) {
  const quantidade = Math.max(1, Math.min(9, celula.quantidade));
  const pontos = posicoes(quantidade);
  const preenchido = PREENCHIMENTO_SVG[celula.preenchimento];

  return (
    <svg
      viewBox="0 0 100 100"
      className={cn("size-full", className)}
      role="img"
      aria-label={descreverCelula(celula)}
    >
      {pontos.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${celula.rotacao})`}>
          <g
            fill={preenchido}
            stroke="var(--tinta)"
            strokeWidth={2.4}
            strokeLinejoin="round"
          >
            {caminhoDaForma(celula.forma, p.raioBase * ESCALA_TAMANHO[celula.tamanho] * 2.05)}
          </g>
        </g>
      ))}
      {celula.pontoCanto !== undefined ? (
        <circle
          cx={CANTOS[celula.pontoCanto % 4][0]}
          cy={CANTOS[celula.pontoCanto % 4][1]}
          r={5.5}
          fill="var(--caneta)"
        />
      ) : null}
    </svg>
  );
}

function descreverCelula(c: CelulaSpec): string {
  const formas: Record<Forma, string> = {
    circulo: "círculo",
    quadrado: "quadrado",
    triangulo: "triângulo",
    losango: "losango",
    seta: "seta",
    estrela: "estrela",
  };
  const cantos = ["superior esquerdo", "superior direito", "inferior direito", "inferior esquerdo"];
  return [
    `${c.quantidade} ${formas[c.forma]}${c.quantidade > 1 ? "s" : ""}`,
    `preenchimento ${c.preenchimento}`,
    `girado ${c.rotacao}°`,
    `tamanho ${c.tamanho === "p" ? "pequeno" : c.tamanho === "m" ? "médio" : "grande"}`,
    c.pontoCanto !== undefined ? `ponto no canto ${cantos[c.pontoCanto % 4]}` : "",
  ]
    .filter(Boolean)
    .join(", ");
}

function Interrogacao({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex size-full items-center justify-center fonte-titulo text-3xl font-bold text-tinta-suave",
        className,
      )}
      aria-label="célula em branco"
    >
      ?
    </div>
  );
}

function Matriz({ spec }: { spec: Extract<VisualSpec, { kind: "matriz" }> }) {
  return (
    <div
      className="mx-auto grid w-full max-w-[19rem] gap-1.5 rounded-[8px] border-[1.75px] border-tinta bg-superficie-2 p-1.5"
      style={{ gridTemplateColumns: `repeat(${spec.colunas}, minmax(0, 1fr))` }}
    >
      {spec.celulas.map((c, i) => (
        <div
          key={i}
          className={cn(
            "aspect-square rounded-[5px] border-[1.5px] p-1.5",
            c ? "border-linha bg-superficie" : "border-dashed border-caneta bg-caneta-suave",
          )}
        >
          {c ? <Celula celula={c} /> : <Interrogacao />}
        </div>
      ))}
    </div>
  );
}

function SequenciaFiguras({
  spec,
}: {
  spec: Extract<VisualSpec, { kind: "sequencia-figuras" }>;
}) {
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-2">
      {spec.celulas.map((c, i) => (
        <div
          key={i}
          className={cn(
            "size-16 shrink-0 rounded-[6px] border-[1.5px] p-1 sm:size-[4.5rem]",
            c ? "border-tinta bg-superficie" : "border-dashed border-caneta bg-caneta-suave",
          )}
        >
          {c ? <Celula celula={c} /> : <Interrogacao />}
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Dominós e dados                                                             */
/* -------------------------------------------------------------------------- */

const PIPS: Record<number, [number, number][]> = {
  0: [],
  1: [[50, 50]],
  2: [
    [30, 30],
    [70, 70],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [30, 30],
    [70, 30],
    [30, 70],
    [70, 70],
  ],
  5: [
    [30, 30],
    [70, 30],
    [50, 50],
    [30, 70],
    [70, 70],
  ],
  6: [
    [30, 25],
    [70, 25],
    [30, 50],
    [70, 50],
    [30, 75],
    [70, 75],
  ],
};

function FaceDePips({ valor, tamanho = 46 }: { valor: number; tamanho?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={tamanho} height={tamanho} aria-hidden>
      {(PIPS[valor] ?? []).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={9} fill="var(--tinta)" />
      ))}
    </svg>
  );
}

function PecaDomino({ peca }: { peca: [number, number] | null }) {
  if (!peca) {
    return (
      <div className="flex h-[6.5rem] w-[3.25rem] flex-col items-center justify-center rounded-[7px] border-[1.75px] border-dashed border-caneta bg-caneta-suave">
        <span className="fonte-titulo text-2xl font-bold text-tinta-suave">?</span>
      </div>
    );
  }
  return (
    <div
      className="flex h-[6.5rem] w-[3.25rem] flex-col rounded-[7px] border-[1.75px] border-tinta bg-superficie"
      role="img"
      aria-label={`dominó ${peca[0]} por ${peca[1]}`}
    >
      <div className="flex flex-1 items-center justify-center">
        <FaceDePips valor={peca[0]} tamanho={40} />
      </div>
      <div className="h-[1.75px] w-full bg-tinta" />
      <div className="flex flex-1 items-center justify-center">
        <FaceDePips valor={peca[1]} tamanho={40} />
      </div>
    </div>
  );
}

function Dado({ faces }: { faces: number[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {faces.map((f, i) => (
        <div
          key={i}
          className="flex size-16 items-center justify-center rounded-[9px] border-[1.75px] border-tinta bg-superficie"
          role="img"
          aria-label={`dado mostrando ${f}`}
        >
          <FaceDePips valor={f} tamanho={54} />
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Cartas                                                                      */
/* -------------------------------------------------------------------------- */

const SIMBOLO_NAIPE: Record<Naipe, string> = {
  copas: "♥",
  ouros: "♦",
  espadas: "♠",
  paus: "♣",
};

function valorCarta(v: number): string {
  if (v === 1) return "A";
  if (v === 11) return "J";
  if (v === 12) return "Q";
  if (v === 13) return "K";
  return String(v);
}

function Carta({ carta }: { carta: { valor: number; naipe: Naipe } | null }) {
  if (!carta) {
    return (
      <div className="flex h-[5.5rem] w-16 items-center justify-center rounded-[7px] border-[1.75px] border-dashed border-caneta bg-caneta-suave">
        <span className="fonte-titulo text-2xl font-bold text-tinta-suave">?</span>
      </div>
    );
  }
  const vermelha = carta.naipe === "copas" || carta.naipe === "ouros";
  return (
    <div
      className="flex h-[5.5rem] w-16 flex-col justify-between rounded-[7px] border-[1.75px] border-tinta bg-superficie p-1.5"
      style={{ color: vermelha ? "var(--erro)" : "var(--tinta)" }}
      role="img"
      aria-label={`${valorCarta(carta.valor)} de ${carta.naipe}`}
    >
      <span className="fonte-mono text-sm font-bold leading-none">
        {valorCarta(carta.valor)}
      </span>
      <span className="self-center text-2xl leading-none">{SIMBOLO_NAIPE[carta.naipe]}</span>
      <span className="fonte-mono self-end rotate-180 text-sm font-bold leading-none">
        {valorCarta(carta.valor)}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Relógio analógico                                                           */
/* -------------------------------------------------------------------------- */

function Relogio({
  horas,
  minutos,
  espelhado,
}: {
  horas: number;
  minutos: number;
  espelhado?: boolean;
}) {
  const anguloHora = (horas % 12) * 30 + minutos * 0.5;
  const anguloMinuto = minutos * 6;

  return (
    <figure className="mx-auto flex w-full max-w-[13rem] flex-col items-center gap-2">
      <svg
        viewBox="0 0 200 200"
        className="w-full"
        role="img"
        aria-label={`relógio marcando ${horas} horas e ${minutos} minutos`}
      >
        <circle
          cx="100"
          cy="100"
          r="92"
          fill="var(--superficie)"
          stroke="var(--tinta)"
          strokeWidth="3.5"
        />
        {Array.from({ length: 60 }, (_, i) => {
          const ang = (i * 6 * Math.PI) / 180;
          const grande = i % 5 === 0;
          const r1 = grande ? 74 : 80;
          const r2 = 86;
          return (
            <line
              key={i}
              x1={100 + Math.sin(ang) * r1}
              y1={100 - Math.cos(ang) * r1}
              x2={100 + Math.sin(ang) * r2}
              y2={100 - Math.cos(ang) * r2}
              stroke="var(--tinta)"
              strokeWidth={grande ? 3 : 1.2}
              strokeLinecap="round"
              opacity={grande ? 1 : 0.5}
            />
          );
        })}
        {Array.from({ length: 12 }, (_, i) => {
          const numero = i === 0 ? 12 : i;
          const ang = (i * 30 * Math.PI) / 180;
          return (
            <text
              key={i}
              x={100 + Math.sin(ang) * 60}
              y={100 - Math.cos(ang) * 60 + 6}
              textAnchor="middle"
              fill="var(--tinta)"
              style={{ fontFamily: "var(--fonte-mono), monospace", fontSize: 17, fontWeight: 600 }}
            >
              {numero}
            </text>
          );
        })}
        {/* Ponteiro das horas */}
        <line
          x1="100"
          y1="100"
          x2={100 + Math.sin((anguloHora * Math.PI) / 180) * 46}
          y2={100 - Math.cos((anguloHora * Math.PI) / 180) * 46}
          stroke="var(--tinta)"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        {/* Ponteiro dos minutos */}
        <line
          x1="100"
          y1="100"
          x2={100 + Math.sin((anguloMinuto * Math.PI) / 180) * 70}
          y2={100 - Math.cos((anguloMinuto * Math.PI) / 180) * 70}
          stroke="var(--caneta)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="100" cy="100" r="6" fill="var(--tinta)" />
      </svg>
      {espelhado ? (
        <figcaption className="fonte-mono text-xs uppercase tracking-wide text-tinta-suave">
          imagem vista no espelho
        </figcaption>
      ) : null}
    </figure>
  );
}

/* -------------------------------------------------------------------------- */
/* Diagrama de Venn                                                            */
/* -------------------------------------------------------------------------- */

function Venn({ spec }: { spec: Extract<VisualSpec, { kind: "venn" }> }) {
  const rotulos: string[] = spec.rotulos;
  const tres = rotulos.length === 3;
  const preenche = "color-mix(in srgb, var(--caneta) 12%, transparent)";

  return (
    <svg
      viewBox="0 0 300 220"
      className="mx-auto w-full max-w-[22rem]"
      role="img"
      aria-label={`diagrama de Venn com os conjuntos ${rotulos.join(", ")}`}
    >
      <rect
        x="6"
        y="6"
        width="288"
        height="208"
        rx="8"
        fill="transparent"
        stroke="var(--linha)"
        strokeWidth="1.5"
        strokeDasharray="5 4"
      />
      {tres ? (
        <>
          <circle cx="118" cy="92" r="66" fill={preenche} stroke="var(--tinta)" strokeWidth="2.4" />
          <circle cx="182" cy="92" r="66" fill={preenche} stroke="var(--tinta)" strokeWidth="2.4" />
          <circle cx="150" cy="146" r="66" fill={preenche} stroke="var(--tinta)" strokeWidth="2.4" />
          <TextoVenn x={82} y={70} valor={spec.regioes.A} />
          <TextoVenn x={218} y={70} valor={spec.regioes.B} />
          <TextoVenn x={150} y={185} valor={spec.regioes.C} />
          <TextoVenn x={150} y={70} valor={spec.regioes.AB} />
          <TextoVenn x={106} y={140} valor={spec.regioes.AC} />
          <TextoVenn x={194} y={140} valor={spec.regioes.BC} />
          <TextoVenn x={150} y={116} valor={spec.regioes.ABC} destaque />
          <RotuloVenn x={62} y={26} texto={rotulos[0]} />
          <RotuloVenn x={238} y={26} texto={rotulos[1]} />
          <RotuloVenn x={150} y={210} texto={rotulos[2]} />
        </>
      ) : (
        <>
          <circle cx="112" cy="112" r="76" fill={preenche} stroke="var(--tinta)" strokeWidth="2.4" />
          <circle cx="188" cy="112" r="76" fill={preenche} stroke="var(--tinta)" strokeWidth="2.4" />
          <TextoVenn x={72} y={118} valor={spec.regioes.A} />
          <TextoVenn x={228} y={118} valor={spec.regioes.B} />
          <TextoVenn x={150} y={118} valor={spec.regioes.AB} destaque />
          <RotuloVenn x={62} y={26} texto={rotulos[0]} />
          <RotuloVenn x={238} y={26} texto={rotulos[1]} />
        </>
      )}
      {spec.fora !== undefined ? (
        <text
          x="284"
          y="204"
          textAnchor="end"
          fill="var(--tinta-suave)"
          style={{ fontFamily: "var(--fonte-mono), monospace", fontSize: 13 }}
        >
          fora: {spec.fora}
        </text>
      ) : null}
    </svg>
  );
}

function TextoVenn({
  x,
  y,
  valor,
  destaque,
}: {
  x: number;
  y: number;
  valor?: number | string;
  destaque?: boolean;
}) {
  if (valor === undefined) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fill={destaque ? "var(--caneta)" : "var(--tinta)"}
      style={{
        fontFamily: "var(--fonte-mono), monospace",
        fontSize: destaque ? 17 : 15,
        fontWeight: 600,
      }}
    >
      {valor}
    </text>
  );
}

function RotuloVenn({ x, y, texto }: { x: number; y: number; texto: string }) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fill="var(--tinta-suave)"
      style={{ fontFamily: "var(--fonte-sans), sans-serif", fontSize: 13, fontWeight: 600 }}
    >
      {texto}
    </text>
  );
}

/* -------------------------------------------------------------------------- */

export function VisualQuestao({
  visual,
  className,
}: {
  visual: VisualSpec;
  className?: string;
}) {
  return (
    <div className={cn("my-4 flex w-full justify-center", className)}>
      {(() => {
        switch (visual.kind) {
          case "matriz":
            return <Matriz spec={visual} />;
          case "celula":
            return (
              <div className="size-24 rounded-[6px] border-[1.5px] border-tinta bg-superficie p-1.5">
                <Celula celula={visual.celula} />
              </div>
            );
          case "sequencia-figuras":
            return <SequenciaFiguras spec={visual} />;
          case "dominos":
            return (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {visual.pecas.map((p, i) => (
                  <PecaDomino key={i} peca={p} />
                ))}
              </div>
            );
          case "dado":
            return <Dado faces={visual.faces} />;
          case "cartas":
            return (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {visual.cartas.map((c, i) => (
                  <Carta key={i} carta={c} />
                ))}
              </div>
            );
          case "relogio":
            return (
              <Relogio
                horas={visual.horas}
                minutos={visual.minutos}
                espelhado={visual.espelhado}
              />
            );
          case "venn":
            return <Venn spec={visual} />;
        }
      })()}
    </div>
  );
}

/** Versão compacta usada dentro das alternativas. */
export function VisualAlternativa({ visual }: { visual: VisualSpec }) {
  switch (visual.kind) {
    case "celula":
      return (
        <div className="size-16 shrink-0 sm:size-[4.5rem]">
          <Celula celula={visual.celula} />
        </div>
      );
    case "dominos":
      return <PecaDomino peca={visual.pecas[0] ?? null} />;
    case "cartas":
      return <Carta carta={visual.cartas[0] ?? null} />;
    case "dado":
      return <Dado faces={visual.faces} />;
    default:
      return <VisualQuestao visual={visual} className="my-0" />;
  }
}
