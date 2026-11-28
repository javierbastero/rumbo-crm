import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Rutas que se ven sin haber entrado. */
const PUBLIC = ["/acceso", "/registro", "/recuperar", "/auth/", "/presentacion", "/privacidad"];

// Mantiene viva la sesión de Supabase y manda a /acceso a quien no ha entrado.
// Sin claves (capa local) no hace nada. Es solo un primer filtro: cada lectura
// y escritura vuelve a comprobar la sesión, y la base de datos aplica RLS.
export async function proxy(request: NextRequest) {
  if (!url || !key || process.env.RUMBO_TEST_MODE === "1") return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(list) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Debe ir justo después de crear el cliente: refresca un token caducado.
  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  if (!data?.claims && !PUBLIC.some((p) => path === p || path.startsWith(p.endsWith("/") ? p : `${p}/`))) {
    const to = request.nextUrl.clone();
    to.pathname = "/acceso";
    to.search = path === "/" ? "" : `?volver=${encodeURIComponent(path)}`;
    const redirect = NextResponse.redirect(to);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
