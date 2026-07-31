import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[6px] border-[1.5px] px-2 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      tom: {
        neutro: "border-linha text-tinta-suave",
        tinta: "border-tinta text-tinta",
        caneta: "border-caneta text-caneta",
        acerto: "border-acerto text-acerto",
        erro: "border-erro text-erro",
        destaque: "border-destaque text-destaque",
      },
    },
    defaultVariants: { tom: "neutro" },
  },
);

export function Badge({
  className,
  tom,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tom }), className)} {...props} />;
}
