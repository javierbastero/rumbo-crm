import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient, usingSupabase } from "@/lib/supabase/server";

// Destino de los enlaces de los correos de Supabase (confirmar cuenta, recuperar
// contraseña). Cambia el código de un solo uso por una sesión y sigue adelante.
// Acepta los dos formatos de enlace: ?code=... (por defecto) y ?token_hash=...&type=...
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next") ?? "";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  if (usingSupabase) {
    const supabase = await createClient();
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) redirect(next);
    } else if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
      if (!error) redirect(next);
    }
  }
  redirect(next === "/recuperar/nueva" ? "/recuperar?error=1" : "/acceso?error=1");
}
