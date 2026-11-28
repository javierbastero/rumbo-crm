import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** Modo de pruebas automáticas: capa local aislada, sin Supabase ni correos aunque haya claves. */
export const testMode = process.env.RUMBO_TEST_MODE === "1";

/** Verdadero cuando las dos claves están en .env.local (y no es modo de pruebas). */
export const usingSupabase = !testMode && Boolean(supabaseUrl && supabaseKey);

/** Cliente que actúa como la persona que ha entrado: la seguridad por filas (RLS) se aplica siempre. */
export async function createClient() {
  const store = await cookies();
  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return store.getAll();
      },
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Desde una página las cookies son de solo lectura; el proxy refresca la sesión.
        }
      },
    },
  });
}
