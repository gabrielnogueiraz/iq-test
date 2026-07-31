import { NextResponse, type NextRequest } from "next/server";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { EmailOtpType } from "@supabase/supabase-js";

/**
 * Confirmação de e-mail com o template recomendado do Supabase:
 * {{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=email
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = (searchParams.get("type") ?? "email") as EmailOtpType;
  const proximo = searchParams.get("next") ?? "/perfil";

  if (!tokenHash) {
    return NextResponse.redirect(
      `${origin}/entrar?erro=${encodeURIComponent("Link de confirmação inválido.")}`,
    );
  }

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });

  if (error) {
    return NextResponse.redirect(
      `${origin}/entrar?erro=${encodeURIComponent(error.message)}`,
    );
  }

  return NextResponse.redirect(`${origin}${proximo}?confirmado=1`);
}
