import { redirect } from "next/navigation";
import { ConfiguracaoPendente } from "@/components/configuracao-pendente";
import { NavegacaoApp } from "@/components/navegacao";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { criarClienteServidor } from "@/lib/supabase/server";

export default async function LayoutApp({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!supabaseConfigurado()) return <ConfiguracaoPendente />;

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const { data: perfil } = await supabase
    .from("perfis")
    .select("apelido, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const apelido =
    perfil?.apelido ??
    (user.user_metadata?.apelido as string | undefined) ??
    user.email?.split("@")[0] ??
    "Candidato";

  return (
    <div className="flex min-h-dvh flex-col">
      <NavegacaoApp
        apelido={apelido}
        avatarUrl={perfil?.avatar_url ?? (user.user_metadata?.avatar_url as string | null) ?? null}
        email={user.email ?? ""}
      />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-5 sm:px-6 sm:pb-10">
        {children}
      </main>
    </div>
  );
}
