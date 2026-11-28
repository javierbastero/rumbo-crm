import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/ui";
import { PRODUCT_NAME } from "@/lib/rules";

/** Páginas públicas (presentación): cabecera sencilla, sin el menú del CRM. */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link href="/presentacion" className="flex items-center gap-2 text-lg font-bold">
            <span aria-hidden className="inline-block size-5 rotate-45 rounded-sm border-2 border-accent" />
            {PRODUCT_NAME}
          </Link>
          <nav aria-label="Cuenta" className="flex items-center gap-2">
            <Link href="/acceso" className={buttonClass("ghost")}>
              Entrar
            </Link>
            <Link href="/registro" className={buttonClass("primary")}>
              Empezar gratis
            </Link>
          </nav>
        </div>
      </header>
      <main id="contenido">{children}</main>
      <footer className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted">
          {PRODUCT_NAME} · CRM para equipos de ventas pequeños · Hecho en español ·{" "}
          <Link href="/privacidad" className="underline hover:text-text">
            Privacidad
          </Link>
        </div>
      </footer>
    </div>
  );
}
