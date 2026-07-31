"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2, MailCheck, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function PainelVerificacao() {
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const supabase = React.useMemo(() => criarClienteNavegador(), []);
  const [enviando, setEnviando] = React.useState(false);
  const [espera, setEspera] = React.useState(0);

  React.useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  async function reenviar() {
    if (!email) {
      toast.error("Volte ao cadastro e informe o e-mail novamente.");
      return;
    }
    setEnviando(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/perfil")}`,
      },
    });
    setEnviando(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setEspera(60);
    toast.success("E-mail de confirmação reenviado.");
  }

  return (
    <Card className="p-6">
      <div className="flex size-12 items-center justify-center rounded-full border-[1.75px] border-caneta">
        <MailCheck className="size-6 text-caneta" />
      </div>
      <h1 className="fonte-titulo mt-4 text-2xl font-bold">Verifique seu e-mail</h1>
      <p className="mt-2 text-sm text-tinta-suave">
        Enviamos um link de confirmação{email ? " para " : "."}
        {email ? <strong className="fonte-mono text-tinta">{email}</strong> : null}
        {email ? "." : ""} O primeiro login só funciona depois que você clicar nesse
        link. Se não aparecer em alguns minutos, confira a caixa de spam.
      </p>

      <div className="mt-6 flex flex-col gap-2">
        <Button onClick={reenviar} disabled={enviando || espera > 0} variant="contorno">
          {enviando ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RotateCw className="size-4" />
          )}
          {espera > 0 ? `Reenviar em ${espera}s` : "Reenviar e-mail de confirmação"}
        </Button>
        <Button asChild variant="fantasma">
          <Link href="/entrar">Já confirmei — ir para o login</Link>
        </Button>
      </div>
    </Card>
  );
}
