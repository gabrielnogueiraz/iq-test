"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const EIXO = {
  stroke: "var(--linha)",
  tick: { fill: "var(--tinta-suave)", fontSize: 11, fontFamily: "var(--fonte-mono), monospace" },
};

const ESTILO_TOOLTIP = {
  background: "var(--superficie)",
  border: "1.75px solid var(--tinta)",
  borderRadius: 9,
  color: "var(--tinta)",
  fontFamily: "var(--fonte-sans), sans-serif",
  fontSize: 13,
};

export interface PontoEvolucao {
  rotulo: string;
  pontuacao: number;
  acertos: number;
  total: number;
}

export function GraficoEvolucao({ dados }: { dados: PontoEvolucao[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={dados} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
        <CartesianGrid stroke="var(--linha)" strokeDasharray="3 4" vertical={false} />
        <XAxis dataKey="rotulo" stroke={EIXO.stroke} tick={EIXO.tick} tickMargin={8} />
        <YAxis
          domain={[0, 100]}
          stroke={EIXO.stroke}
          tick={EIXO.tick}
          tickFormatter={(v: number) => `${v}%`}
          width={48}
        />
        <Tooltip
          contentStyle={ESTILO_TOOLTIP}
          cursor={{ stroke: "var(--linha)" }}
          formatter={(valor, _nome, item) => {
            const p = item?.payload as PontoEvolucao | undefined;
            return [`${valor}%${p ? ` (${p.acertos}/${p.total})` : ""}`, "Pontuação"];
          }}
        />
        <Line
          type="monotone"
          dataKey="pontuacao"
          stroke="var(--caneta)"
          strokeWidth={2.5}
          dot={{ r: 4, fill: "var(--superficie)", stroke: "var(--caneta)", strokeWidth: 2 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export interface PontoTema {
  tema: string;
  precisao: number;
  tempoMedio: number;
  total: number;
}

export function RadarTemas({ dados }: { dados: PontoTema[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <RadarChart data={dados} outerRadius="72%">
        <PolarGrid stroke="var(--linha)" />
        <PolarAngleAxis
          dataKey="tema"
          tick={{ fill: "var(--tinta-suave)", fontSize: 10.5 }}
        />
        <PolarRadiusAxis
          domain={[0, 100]}
          tick={{ fill: "var(--tinta-suave)", fontSize: 9 }}
          stroke="var(--linha)"
          tickFormatter={(v: number) => `${v}%`}
        />
        <Tooltip
          contentStyle={ESTILO_TOOLTIP}
          formatter={(valor, _n, item) => {
            const p = item?.payload as PontoTema | undefined;
            return [`${valor}%${p ? ` em ${p.total} questões` : ""}`, "Precisão"];
          }}
        />
        <Radar
          dataKey="precisao"
          stroke="var(--caneta)"
          strokeWidth={2}
          fill="var(--caneta)"
          fillOpacity={0.22}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function BarrasTempo({ dados }: { dados: PontoTema[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(200, dados.length * 30)}>
      <BarChart
        data={dados}
        layout="vertical"
        margin={{ top: 4, right: 16, bottom: 4, left: 4 }}
      >
        <CartesianGrid stroke="var(--linha)" strokeDasharray="3 4" horizontal={false} />
        <XAxis
          type="number"
          stroke={EIXO.stroke}
          tick={EIXO.tick}
          tickFormatter={(v: number) => `${v}s`}
        />
        <YAxis
          type="category"
          dataKey="tema"
          stroke={EIXO.stroke}
          tick={{ fill: "var(--tinta-suave)", fontSize: 11 }}
          width={116}
        />
        <Tooltip
          contentStyle={ESTILO_TOOLTIP}
          cursor={{ fill: "var(--superficie-2)" }}
          formatter={(valor) => [`${valor}s por questão`, "Tempo médio"]}
        />
        <Bar
          dataKey="tempoMedio"
          fill="var(--destaque)"
          stroke="var(--tinta)"
          strokeWidth={1.25}
          radius={[0, 4, 4, 0]}
          barSize={16}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
