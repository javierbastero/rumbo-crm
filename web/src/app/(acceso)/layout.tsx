import Link from "next/link";
import { PRODUCT_NAME } from "@/lib/rules";
import type { ReactNode } from "react";
import { Notice } from "@/components/ui";
import { usingSupabase } from "@/lib/data";

/** Pantallas de acceso: tarjeta centrada, sin el menú del CRM. */
export default function AccessLayout({ children }: { children: ReactNode }) {
  return (
    <main id="contenido" className="flex min-h-screen items-start justify-center bg-canvas px-4 py-12 md:items-center">
      <div className="w-full max-w-md">
        <p className="mb-6 flex items-center justify-center gap-2 text-xl font-bold">
          <span aria-hidden className="inline-block size-5 rotate-45 rounded-sm border-2 border-accent" />
          {PRODUCT_NAME}
        </p>
        {usingSupabase ? null : (
          <div className="mb-4">
            <Notice tone="warning">
              Modo local: el inicio de sesión se activa al conectar Supabase.{" "}
              <Link href="/" className="font-semibold underline">
                Entrar como usuaria de demostración
              </Link>
            </Notice>
          </div>
        )}
        <div className="rounded-lg border border-border bg-surface p-6 shadow-card">{children}</div>
      </div>
    </main>
  );
}
