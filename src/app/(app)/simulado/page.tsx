import type { Metadata } from "next";
import { Clock, ListChecks, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { iniciarSimulado } from "@/lib/acoes/sessoes";
import { CONFIG_SIMULADO, NIVEIS, TEMAS } from "@/lib/questoes/temas";

export const metadata: Metadata = { title: "Simulado completo" };

export default function PaginaSimulado() {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="fonte-mono text-xs uppercase tracking-[0.18em] text-tinta-suave">
          Modo prova
        </p>
        <h1 className="fonte-titulo text-3xl font-bold">Simulado completo</h1>
        <p className="mt-2 max-w-2xl text-sm text-tinta-suave">
          {CONFIG_SIMULADO.questoes} questões em {CONFIG_SIMULADO.minutos} minutos, com a
          distribuição de temas típica desse estilo de prova. Navegação livre entre questões,
          cronômetro persistente e envio automático quando o tempo zerar.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {NIVEIS.map((nivel) => (
          <Card key={nivel.id} className="flex flex-col p-5">
            <div className="flex items-center justify-between">
              <h2 className="fonte-titulo text-xl font-bold">{nivel.nome}</h2>
              <Badge
                tom={nivel.id === "facil" ? "acerto" : nivel.id === "medio" ? "caneta" : "erro"}
              >
                {nivel.id === "facil" ? "1 regra" : nivel.id === "medio" ? "2 etapas" : "3 regras"}
              </Badge>
            </div>
            <p className="mt-2 flex-1 text-sm text-tinta-suave">{nivel.descricao}</p>
            <dl className="fonte-mono mt-4 flex gap-4 text-xs text-tinta-suave">
              <div className="flex items-center gap-1.5">
                <ListChecks className="size-3.5" />
                <dd>{CONFIG_SIMULADO.questoes} questões</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="size-3.5" />
                <dd>{CONFIG_SIMULADO.minutos} min</dd>
              </div>
            </dl>
            <form action={iniciarSimulado} className="mt-4">
              <input type="hidden" name="nivel" value={nivel.id} />
              <Button type="submit" className="w-full">
                <Play className="size-4" /> Começar {nivel.nome.toLowerCase()}
              </Button>
            </form>
          </Card>
        ))}
      </div>

      <Card suave className="p-5">
        <h2 className="fonte-titulo text-lg font-semibold">Distribuição das questões</h2>
        <p className="mt-1 text-sm text-tinta-suave">
          Proporcional à frequência típica desse estilo de prova: sequências e argumentos
          lógicos pesam mais que problemas clássicos.
        </p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {TEMAS.map((tema) => (
            <li key={tema.id} className="flex items-center gap-3">
              <span className="fonte-mono w-8 shrink-0 text-right text-sm font-semibold">
                {tema.questoesNoSimulado}
              </span>
              <span
                className="h-2.5 shrink-0 rounded-full border-[1.5px] border-tinta bg-caneta"
                style={{ width: `${tema.questoesNoSimulado * 24}px` }}
                aria-hidden
              />
              <span className="min-w-0 truncate text-sm">{tema.nome}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card suave className="p-5">
        <h2 className="fonte-titulo text-lg font-semibold">Regra dos dois passes</h2>
        <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-5 text-sm text-tinta-suave">
          <li>
            Primeiro passe: resolva só o que sai em até 60–90 segundos. Travou, pule sem
            culpa.
          </li>
          <li>
            Segundo passe: volte às puladas dividindo o tempo restante pelo número de
            pendentes.
          </li>
          <li>
            Últimos 5 minutos: nenhuma questão em branco — chute com eliminação vale mais
            que zero.
          </li>
        </ol>
      </Card>
    </div>
  );
}
