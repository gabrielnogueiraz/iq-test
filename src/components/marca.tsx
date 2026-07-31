import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logotipo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={cn("size-9", className)} aria-hidden>
      <rect width="100" height="100" rx="16" fill="var(--tinta)" />
      <rect x="5" y="5" width="90" height="90" rx="9" fill="var(--superficie)" />
      <line x1="22" y1="8" x2="22" y2="92" stroke="var(--erro)" strokeWidth="1.8" />
      <g stroke="var(--caneta)" strokeWidth="1.6" opacity="0.75">
        <line x1="30" y1="26" x2="86" y2="26" />
        <line x1="30" y1="39" x2="86" y2="39" />
        <line x1="30" y1="52" x2="86" y2="52" />
        <line x1="30" y1="65" x2="86" y2="65" />
      </g>
      <path
        d="M30 55 L44 70 L74 28"
        fill="none"
        stroke="var(--acerto)"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Marca({
  className,
  comLink = true,
}: {
  className?: string;
  comLink?: boolean;
}) {
  const conteudo = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Logotipo />
      <span className="flex flex-col leading-none">
        <span className="fonte-titulo text-lg font-bold tracking-tight">Levty Treino</span>
        <span className="fonte-mono text-[10px] uppercase tracking-[0.18em] text-tinta-suave">
          raciocínio lógico
        </span>
      </span>
    </span>
  );

  if (!comLink) return conteudo;
  return (
    <Link href="/perfil" className="rounded-[6px]">
      {conteudo}
    </Link>
  );
}
