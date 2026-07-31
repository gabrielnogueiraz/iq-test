import { NextResponse, type NextRequest } from "next/server";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { EmailOtpType } from "@supabase/supabase-js";

/**
 * Ponto de retorno da autenticação. Cobre os dois caminhos:
 *  - OAuth (Google) e magic links PKCE, que chegam com `?code=`;
 *  - confirmação de e-mail com template customizado, que chega com
 *    `?token_hash=&type=`.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const proximo = searchParams.get("next") ?? "/perfil";

  const supabase = await criarClienteServidor();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${proximo}`);
    return NextResponse.redirect(
      `${origin}/entrar?erro=${encodeURIComponent(error.message)}`,
    );
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) {
      return NextResponse.redirect(`${origin}${proximo}?confirmado=1`);
    }
    return NextResponse.redirect(
      `${origin}/entrar?erro=${encodeURIComponent(error.message)}`,
    );
  }

  return NextResponse.redirect(
    `${origin}/entrar?erro=${encodeURIComponent("Link de autenticação inválido ou expirado.")}`,
  );
}
