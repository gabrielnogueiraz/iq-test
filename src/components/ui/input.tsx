import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-[8px] border-[1.5px] border-linha bg-superficie px-3 py-2 text-base text-tinta transition-colors",
        "placeholder:text-tinta-suave/70 focus-visible:border-caneta",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
