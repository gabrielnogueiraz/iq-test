"use client";

import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[8px] text-sm font-medium transition-[background-color,color,border-color,transform] duration-150 disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 active:translate-y-[1px] cursor-pointer",
  {
    variants: {
      variant: {
        primario:
          "bg-caneta text-fundo border-[1.75px] border-caneta hover:bg-transparent hover:text-caneta",
        contorno:
          "border-[1.75px] border-tinta bg-transparent text-tinta hover:bg-tinta hover:text-fundo",
        suave:
          "border-[1.5px] border-linha bg-superficie text-tinta hover:border-tinta",
        fantasma: "text-tinta hover:bg-superficie-2",
        perigo:
          "border-[1.75px] border-erro bg-transparent text-erro hover:bg-erro hover:text-fundo",
        link: "text-caneta underline underline-offset-4 hover:no-underline",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4",
        lg: "h-12 px-6 text-base",
        icone: "size-10 p-0",
      },
    },
    defaultVariants: { variant: "primario", size: "md" },
  },
);

export interface BotaoProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: BotaoProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />
  );
}

export { buttonVariants };
