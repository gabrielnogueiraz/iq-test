"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, LogOut, NotebookPen, Timer, Trophy } from "lucide-react";
import { Marca } from "@/components/marca";
import { BotaoTema } from "@/components/tema";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/primitivos";
import { cn } from "@/lib/utils";

const ITENS = [
  { href: "/perfil", rotulo: "Perfil", icone: BarChart3 },
  { href: "/simulado", rotulo: "Simulado", icone: Timer },
  { href: "/pratica", rotulo: "Prática", icone: NotebookPen },
  { href: "/ranking", rotulo: "Ranking", icone: Trophy },
];

export function NavegacaoApp({
  apelido,
  avatarUrl,
  email,
}: {
  apelido: string;
  avatarUrl: string | null;
  email: string;
}) {
  const pathname = usePathname();
  const ativo = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const iniciais = apelido.slice(0, 2).toUpperCase();

  return (
    <>
      <header className="sem-impressao sticky top-0 z-30 border-b-[1.75px] border-tinta bg-fundo/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Marca />

          <nav className="hidden items-center gap-1 sm:flex" aria-label="Navegação principal">
            {ITENS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={ativo(item.href) ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-2 rounded-[8px] px-3 py-2 text-sm font-medium transition-colors",
                  ativo(item.href)
                    ? "border-[1.5px] border-tinta bg-superficie text-tinta"
                    : "text-tinta-suave hover:bg-superficie-2 hover:text-tinta",
                )}
              >
                <item.icone className="size-4" />
                {item.rotulo}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <BotaoTema />
            <DropdownMenu>
              <DropdownMenuTrigger
                className="cursor-pointer rounded-full"
                aria-label="Menu da conta"
              >
                <Avatar className="size-9">
                  {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
                  <AvatarFallback>{iniciais}</AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Conta</DropdownMenuLabel>
                <div className="px-2.5 pb-2">
                  <p className="text-sm font-medium">{apelido}</p>
                  <p className="fonte-mono truncate text-xs text-tinta-suave">{email}</p>
                </div>
                <DropdownMenuSeparator />
                <form action="/auth/sair" method="post">
                  <DropdownMenuItem asChild>
                    <button type="submit" className="w-full text-left text-erro">
                      <LogOut className="size-4" />
                      Sair
                    </button>
                  </DropdownMenuItem>
                </form>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Barra inferior no celular — o app é usado em pé, no ônibus. */}
      <nav
        className="sem-impressao fixed inset-x-0 bottom-0 z-30 border-t-[1.75px] border-tinta bg-fundo/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
        aria-label="Navegação principal"
      >
        <ul className="mx-auto flex max-w-lg">
          {ITENS.map((item) => (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={ativo(item.href) ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                  ativo(item.href) ? "text-caneta" : "text-tinta-suave",
                )}
              >
                <item.icone className="size-5" />
                {item.rotulo}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
