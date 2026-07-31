import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BarChart3, Clock, Layers, Trophy } from "lucide-react";
import { ConfiguracaoPendente } from "@/components/configuracao-pendente";
import { Marca } from "@/components/marca";
import { SublinhadoCaneta } from "@/components/marcas";
import { BotaoTema } from "@/components/tema";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { usuarioAtual } from "@/lib/supabase/server";
import { CONFIG_PRATICA, CONFIG_SIMULADO, TEMAS } from "@/lib/questoes/temas";

const DESTAQUES = [
  {
    icone: Clock,
    titulo: `Simulado de ${CONFIG_SIMULADO.questoes} questões em ${CONFIG_SIMULADO.minutos} minutos`,
    texto:
      "Mesma pressão da prova real: cronômetro persistente, navegação livre entre questões e envio automático ao zerar o tempo.",
  },
  {
    icone: Layers,
    titulo: "Questões geradas, nunca decoradas",
    texto: `Um gerador por tema produz variações infinitas a partir das fórmulas da apostila. São ${TEMAS.length} temas e mais de 90 subtemas.`,
  },
  {
    icone: BarChart3,
    titulo: "Diagnóstico com os seus números",
    texto:
      "Precisão e tempo médio por tema saem das suas respostas — o resumo aponta onde treinar antes da prova.",
  },
  {
    icone: Trophy,
    titulo: "Ranking e histórico",
    texto:
      "Melhor pontuação em simulado completo no leaderboard e a evolução das notas ao longo do tempo.",
  },
];

export default async function PaginaInicial() {
  if (!supabaseConfigurado()) return <ConfiguracaoPendente />;

  const usuario = await usuarioAtual();
  if (usuario) redirect("/perfil");

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col gap-10 p-5 sm:p-8">
      <header className="flex items-center justify-between">
        <Marca comLink={false} />
        <div className="flex items-center gap-2">
          <BotaoTema />
          <Button asChild variant="contorno" size="sm">
            <Link href="/entrar">Entrar</Link>
          </Button>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-10">
        <section className="flex flex-col gap-5">
          <p className="fonte-mono text-xs uppercase tracking-[0.2em] text-tinta-suave">
            Preparação para o processo seletivo
          </p>
          <h1 className="fonte-titulo max-w-3xl text-4xl font-bold leading-[1.08] sm:text-5xl">
            Treine o teste de raciocínio lógico da Levty até{" "}
            <span className="relative inline-block">
              acertar no automático
              <SublinhadoCaneta />
            </span>
          </h1>
          <p className="max-w-2xl text-base text-tinta-suave sm:text-lg">
            Simulados cronometrados, prática por tema e um diagnóstico honesto de onde
            você perde pontos — construído em cima do conteúdo da apostila:
            sequências, relógios, matrizes visuais, lógica, conjuntos, combinatória,
            probabilidade e problemas clássicos.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/registrar">
                Criar conta e começar <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="contorno">
              <Link href="/entrar">Já tenho conta</Link>
            </Button>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          {DESTAQUES.map((d) => (
            <Card key={d.titulo} className="p-5">
              <d.icone className="size-5 text-caneta" />
              <h2 className="fonte-titulo mt-3 text-lg font-semibold leading-snug">
                {d.titulo}
              </h2>
              <p className="mt-1.5 text-sm text-tinta-suave">{d.texto}</p>
            </Card>
          ))}
        </section>

        <section>
          <h2 className="fonte-titulo text-xl font-semibold">Os temas cobertos</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {TEMAS.map((t) => (
              <li
                key={t.id}
                className="flex items-baseline justify-between gap-3 rounded-[8px] border-[1.5px] border-linha bg-superficie px-3.5 py-2.5"
              >
                <span className="text-sm font-medium">{t.nome}</span>
                <span className="fonte-mono shrink-0 text-xs text-tinta-suave">
                  {t.capitulo}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-tinta-suave">
            Na prática por tema são {CONFIG_PRATICA.questoes} questões em{" "}
            {CONFIG_PRATICA.minutos} minutos, com dificuldade crescente e gabarito
            comentado no fim.
          </p>
        </section>
      </main>

      <footer className="border-t border-linha pt-5 text-xs text-tinta-suave">
        Projeto pessoal de estudo. Sem vínculo com a Levty.
      </footer>
    </div>
  );
}
