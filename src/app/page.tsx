import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { ConfiguracaoPendente } from "@/components/configuracao-pendente";
import {
  Circulado,
  Destacado,
  Seta,
  Sublinhado,
  TituloManuscrito,
} from "@/components/landing/rabiscos";
import { Marca } from "@/components/marca";
import { BotaoTema } from "@/components/tema";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { usuarioAtual } from "@/lib/supabase/server";
import { CONFIG_PRATICA, CONFIG_SIMULADO, TEMAS } from "@/lib/questoes/temas";

/**
 * Landing do Rascunho.
 *
 * A página é a folha de rascunho: o título é escrito à mão ao carregar e, a
 * cada seção que entra na tela, um traço de caneta marca exatamente o dado que
 * importa ali. O vocabulário é fechado em três marcas — sublinhado, círculo e
 * seta — porque efeito diferente a cada rolagem parece demo, não produto.
 */

const RECURSOS = [
  {
    numero: String(CONFIG_SIMULADO.questoes),
    unidade: `questões em ${CONFIG_SIMULADO.minutos} min`,
    titulo: "Simulado completo, cronometrado",
    texto:
      "Três níveis de dificuldade. Cronômetro que não para se você fechar a aba, navegação livre entre questões e entrega automática quando o tempo zera. A pressão faz parte do treino.",
  },
  {
    numero: String(CONFIG_PRATICA.questoes),
    unidade: `questões em ${CONFIG_PRATICA.minutos} min`,
    titulo: "Prática por tema, na ferida",
    texto:
      "Escolhe o tema em que você é fraco e treina só ele, com dificuldade crescente. A tela de seleção mostra sua precisão em cada tema antes de você entrar.",
  },
  {
    numero: "∞",
    unidade: "variações por tema",
    titulo: "Questão nova toda vez",
    texto:
      "Nada de banco fixo de questões. Cada tema tem um gerador que sorteia números, letras, rotações e regras dentro da própria fórmula. Não dá para decorar gabarito.",
  },
  {
    numero: "10",
    unidade: "temas medidos",
    titulo: "Diagnóstico com os seus números",
    texto:
      "Precisão e tempo médio por tema saem das suas respostas. O painel diz, em uma frase, onde você é forte e onde precisa treinar — e os números sustentam a frase.",
  },
];

const COMO_FUNCIONA = [
  {
    passo: "01",
    titulo: "Faz um simulado",
    texto: "20 questões, 90 minutos, sem consulta. É o retrato do seu ponto de partida.",
  },
  {
    passo: "02",
    titulo: "Lê o gabarito comentado",
    texto:
      "Questão a questão: o que você marcou, o que era, e a regra que resolvia. Dá para exportar tudo em PDF.",
  },
  {
    passo: "03",
    titulo: "Treina o que ficou fraco",
    texto:
      "O painel aponta os temas com pior precisão. Você vai direto neles na prática por tema.",
  },
];

export default async function PaginaInicial() {
  if (!supabaseConfigurado()) return <ConfiguracaoPendente />;

  const usuario = await usuarioAtual();
  if (usuario) redirect("/perfil");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
        <Marca comLink={false} />
        <div className="flex items-center gap-2">
          <BotaoTema />
          <Button asChild variant="contorno" size="sm">
            <Link href="/entrar">Entrar</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1">
        {/* ------------------------------------------------------------ hero */}
        <section className="papel-rasgado-baixo bg-superficie pb-16 pt-8 sm:pb-24 sm:pt-14">
          <div className="mx-auto w-full max-w-5xl px-5 sm:px-8">
            <p className="fonte-mono text-xs uppercase tracking-[0.22em] text-tinta-suave">
              Treino de raciocínio lógico
            </p>

            <h1 className="fonte-titulo mt-4 max-w-4xl text-[2.6rem] font-bold leading-[1.05] sm:text-6xl">
              <TituloManuscrito texto="Aquela prova de lógica que decide a vaga" />{" "}
              <span className="relative inline-block">
                <TituloManuscrito texto="não é sobre talento." indiceInicial={7} />
                <Sublinhado cor="erro" atraso={1.5} />
              </span>{" "}
              <span className="text-caneta">
                <TituloManuscrito texto="É sobre repertório." indiceInicial={10} />
              </span>
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-tinta-suave sm:text-lg">
              Sequências, relógios, matrizes visuais, dedução, conjuntos, combinatória,
              probabilidade. São meia dúzia de famílias de padrão que se repetem em todo
              teste desse estilo. O Rascunho gera questão nova dessas famílias até você
              reconhecer cada uma no automático — e mede onde você ainda trava.
            </p>

            <div className="relative mt-9 inline-flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href="/registrar">
                  Criar conta e começar <ArrowRight className="size-4" />
                </Link>
              </Button>
              <span className="fonte-mono text-xs text-tinta-suave">
                grátis · leva 30 segundos
              </span>
              {/* A seta nasce à direita do CTA e aponta de volta para ele. */}
              <Seta
                cor="caneta"
                atraso={2.1}
                direcao="esquerda-baixo"
                className="-right-6 -top-16 hidden h-20 w-24 sm:block"
              />
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------ recursos */}
        <section className="mx-auto w-full max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
          <h2 className="fonte-titulo text-2xl font-bold sm:text-3xl">
            O que tem dentro
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-tinta-suave">
            Quatro coisas. Nenhuma delas é um contador de streak.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {RECURSOS.map((recurso, i) => (
              <Card key={recurso.titulo} className="flex flex-col p-6">
                <div className="flex items-baseline gap-2.5">
                  {/* O círculo marca o número — é o dado que importa no cartão. */}
                  <span className="relative inline-block">
                    <span className="fonte-titulo text-4xl font-bold leading-none">
                      {recurso.numero}
                    </span>
                    <Circulado cor="erro" atraso={0.1 + i * 0.05} />
                  </span>
                  <span className="fonte-mono text-xs uppercase tracking-wide text-tinta-suave">
                    {recurso.unidade}
                  </span>
                </div>

                <h3 className="fonte-titulo mt-4 text-lg font-semibold leading-snug">
                  {recurso.titulo}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-tinta-suave">
                  {recurso.texto}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* --------------------------------------------------- como funciona */}
        <section className="papel-rasgado-baixo bg-superficie py-16 sm:py-20">
          <div className="mx-auto w-full max-w-5xl px-5 sm:px-8">
            <h2 className="fonte-titulo text-2xl font-bold sm:text-3xl">
              O ciclo é{" "}
              <Destacado marca="sublinhado" cor="acerto" atraso={0.15}>
                sempre o mesmo
              </Destacado>
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-tinta-suave">
              Errar num simulado em casa é de graça. Errar na prova custa a vaga.
            </p>

            <ol className="mt-8 grid gap-4 sm:grid-cols-3">
              {COMO_FUNCIONA.map((etapa) => (
                <li key={etapa.passo} className="border-t-[1.75px] border-tinta pt-4">
                  <span className="fonte-mono text-xs font-semibold tracking-widest text-caneta">
                    {etapa.passo}
                  </span>
                  <h3 className="fonte-titulo mt-1 text-lg font-semibold">{etapa.titulo}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-tinta-suave">
                    {etapa.texto}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------------------------------------------------- temas */}
        <section className="mx-auto w-full max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
          <h2 className="fonte-titulo text-2xl font-bold sm:text-3xl">
            Os{" "}
            <Destacado marca="sublinhado" cor="destaque" atraso={0.15}>
              {TEMAS.length} temas
            </Destacado>{" "}
            que caem
          </h2>
          <p className="mt-3 max-w-2xl text-sm text-tinta-suave">
            Cada um com seu gerador próprio, mais de 90 subtemas no total. O simulado
            distribui as 20 questões entre eles na proporção que costuma cair na prova —
            sequências e lógica pesam mais.
          </p>

          <ul className="mt-8 grid gap-2 sm:grid-cols-2">
            {TEMAS.map((tema) => (
              <li
                key={tema.id}
                className="flex items-center justify-between gap-3 rounded-[8px] border-[1.5px] border-linha bg-superficie px-4 py-3"
              >
                <span className="min-w-0 text-sm font-medium">{tema.nome}</span>
                <span className="fonte-mono shrink-0 text-xs text-tinta-suave">
                  {tema.questoesNoSimulado} no simulado
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* ------------------------------------------------------------ cta */}
        <section className="mx-auto w-full max-w-5xl px-5 pb-20 sm:px-8">
          <Card className="relative overflow-visible p-8 text-center sm:p-12">
            <h2 className="fonte-titulo text-2xl font-bold sm:text-3xl">
              Comece pelo simulado
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-tinta-suave">
              Você não sabe onde está fraco até cronometrar. Faz um de 20 questões, vê o
              gabarito comentado e o painel te diz por onde começar.
            </p>

            <div className="relative mt-7 inline-block">
              <Button asChild size="lg">
                <Link href="/registrar">
                  Criar conta <ArrowRight className="size-4" />
                </Link>
              </Button>
              {/* Único CTA da tela — a seta existe para não sobrar dúvida. */}
              <Seta
                cor="acerto"
                atraso={0.2}
                className="-left-24 -top-6 hidden h-20 w-24 sm:block"
              />
            </div>

            <p className="fonte-mono mt-5 text-xs text-tinta-suave">
              já tem conta?{" "}
              <Link href="/entrar" className="text-caneta underline underline-offset-4">
                entrar
              </Link>
            </p>
          </Card>
        </section>
      </main>

      <footer className="border-t-[1.75px] border-tinta">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-tinta-suave sm:px-8">
          <Marca comLink={false} className="scale-90 opacity-80" />
          <p>Projeto pessoal de estudo, sem vínculo com nenhuma empresa ou seletivo.</p>
        </div>
      </footer>
    </div>
  );
}
