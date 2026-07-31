"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Loader2, LogIn, Mail, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label, Separator } from "@/components/ui/primitivos";

function IconeGoogle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="#4285F4"
        d="M21.6 12.23c0-.71-.06-1.4-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.89-1.74 2.99-4.3 2.99-7.35Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 4.96-.9 6.61-2.42l-3.23-2.5c-.9.6-2.05.95-3.38.95-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.41 13.91a6 6 0 0 1 0-3.82V7.5H3.07a10 10 0 0 0 0 9l3.34-2.59Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.98c1.47 0 2.79.5 3.83 1.5l2.86-2.86C16.95 2.98 14.7 2 12 2A10 10 0 0 0 3.07 7.5l3.34 2.59C7.2 7.73 9.4 5.98 12 5.98Z"
      />
    </svg>
  );
}

export function FormularioAuth({ modo }: { modo: "entrar" | "registrar" }) {
  const router = useRouter();
  const params = useSearchParams();
  const supabase = React.useMemo(() => criarClienteNavegador(), []);

  const [email, setEmail] = React.useState("");
  const [senha, setSenha] = React.useState("");
  const [apelido, setApelido] = React.useState("");
  const [carregando, setCarregando] = React.useState(false);
  const [carregandoGoogle, setCarregandoGoogle] = React.useState(false);
  const [erro, setErro] = React.useState<string | null>(params.get("erro"));

  const redirecionar = params.get("redirecionar") ?? "/perfil";

  React.useEffect(() => {
    if (params.get("confirmado")) {
      toast.success("E-mail confirmado. Bem-vindo!");
    }
  }, [params]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);

    try {
      if (modo === "registrar") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: senha,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/perfil")}`,
            data: { apelido: apelido.trim() || email.split("@")[0] },
          },
        });
        if (error) throw error;

        // Sem sessão = confirmação de e-mail obrigatória (comportamento padrão).
        if (!data.session) {
          router.push(`/verificar-email?email=${encodeURIComponent(email)}`);
          return;
        }
        router.push(redirecionar);
        router.refresh();
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
      if (error) throw error;
      router.push(redirecionar);
      router.refresh();
    } catch (e) {
      const mensagem = e instanceof Error ? e.message : "Não foi possível continuar.";
      setErro(traduzir(mensagem));
    } finally {
      setCarregando(false);
    }
  }

  async function entrarComGoogle() {
    setErro(null);
    setCarregandoGoogle(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(redirecionar)}`,
      },
    });
    if (error) {
      setErro(traduzir(error.message));
      setCarregandoGoogle(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Button
        type="button"
        variant="contorno"
        size="lg"
        onClick={entrarComGoogle}
        disabled={carregandoGoogle || carregando}
        className="w-full"
      >
        {carregandoGoogle ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <IconeGoogle className="size-5" />
        )}
        Continuar com Google
      </Button>

      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="fonte-mono text-xs uppercase tracking-widest text-tinta-suave">
          ou
        </span>
        <Separator className="flex-1" />
      </div>

      <form onSubmit={enviar} className="flex flex-col gap-4">
        {modo === "registrar" ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="apelido">Apelido (aparece no ranking)</Label>
            <Input
              id="apelido"
              value={apelido}
              onChange={(e) => setApelido(e.target.value)}
              placeholder="Como você quer ser chamado"
              autoComplete="nickname"
              maxLength={40}
            />
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@exemplo.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="senha">Senha</Label>
          <Input
            id="senha"
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            placeholder={modo === "registrar" ? "Mínimo de 6 caracteres" : "Sua senha"}
            autoComplete={modo === "registrar" ? "new-password" : "current-password"}
            minLength={6}
            required
          />
        </div>

        {erro ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-[8px] border-[1.5px] border-erro bg-erro/5 p-3 text-sm text-erro"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{erro}</span>
          </p>
        ) : null}

        <Button type="submit" size="lg" disabled={carregando || carregandoGoogle}>
          {carregando ? (
            <Loader2 className="size-4 animate-spin" />
          ) : modo === "entrar" ? (
            <LogIn className="size-4" />
          ) : (
            <UserPlus className="size-4" />
          )}
          {modo === "entrar" ? "Entrar" : "Criar conta"}
        </Button>
      </form>

      <p className="text-center text-sm text-tinta-suave">
        {modo === "entrar" ? (
          <>
            Ainda não tem conta?{" "}
            <Link href="/registrar" className="font-medium text-caneta underline underline-offset-4">
              Criar conta
            </Link>
          </>
        ) : (
          <>
            Já tem conta?{" "}
            <Link href="/entrar" className="font-medium text-caneta underline underline-offset-4">
              Entrar
            </Link>
          </>
        )}
      </p>

      {modo === "registrar" ? (
        <p className="flex items-start gap-2 text-xs text-tinta-suave">
          <Mail className="mt-0.5 size-3.5 shrink-0" />
          Você vai receber um e-mail de confirmação. O primeiro login só funciona
          depois de confirmar o endereço.
        </p>
      ) : null}
    </div>
  );
}

function traduzir(mensagem: string): string {
  const mapa: Record<string, string> = {
    "Invalid login credentials": "E-mail ou senha incorretos.",
    "Email not confirmed":
      "Seu e-mail ainda não foi confirmado. Procure a mensagem de confirmação na caixa de entrada (ou no spam).",
    "User already registered": "Já existe uma conta com esse e-mail. Tente entrar.",
    "Password should be at least 6 characters.":
      "A senha precisa ter pelo menos 6 caracteres.",
    "Unable to validate email address: invalid format": "Formato de e-mail inválido.",
    "For security purposes, you can only request this after 60 seconds.":
      "Aguarde 60 segundos antes de tentar de novo.",
  };
  return mapa[mensagem] ?? mensagem;
}
