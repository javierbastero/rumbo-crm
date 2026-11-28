import Link from "next/link";
import { PRODUCT_NAME } from "@/lib/rules";
import { Suspense, type ReactNode } from "react";
import { NavLinks, NavList } from "@/components/nav";
import { inputClass } from "@/components/ui";
import { UserMenu } from "@/components/user-menu";

function QuickCreate() {
  return (
    <details className="relative">
      <summary className="inline-flex h-[34px] cursor-pointer list-none items-center rounded-md bg-accent px-3.5 font-semibold text-on-accent hover:bg-accent-hover">
        + Crear
      </summary>
      <ul className="absolute right-0 z-20 mt-1 w-48 rounded-md border border-border bg-surface p-1 shadow-pop">
        <li>
          <Link href="/leads/nuevo" className="block rounded px-3 py-2 hover:bg-surface-2">
            Lead
          </Link>
        </li>
        <li>
          <Link href="/oportunidades/nueva" className="block rounded px-3 py-2 hover:bg-surface-2">
            Oportunidad
          </Link>
        </li>
      </ul>
    </details>
  );
}

export default function CrmLayout({ children }: { children: ReactNode }) {
  return (
    <div className="md:flex md:min-h-screen">
      <nav aria-label="Módulos" className="bg-nav-bg px-3 py-3 md:w-56 md:shrink-0 md:py-4">
        <Link href="/" className="mb-3 hidden items-center gap-2 px-3 text-lg font-bold text-nav-text-active md:flex">
          <span aria-hidden className="inline-block size-5 rotate-45 rounded-sm border-2 border-nav-text-active" />
          {PRODUCT_NAME}
        </Link>
        <Suspense fallback={<NavList pathname={null} />}>
          <NavLinks />
        </Suspense>
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-3 border-b border-border bg-bg px-4 md:px-6">
          <form action="/buscar" role="search" className="flex-1">
            <label htmlFor="q-global" className="sr-only">
              Buscar en todo el CRM
            </label>
            <input
              id="q-global"
              name="q"
              type="search"
              placeholder="Buscar leads, contactos, cuentas u oportunidades"
              className={`${inputClass} h-[34px] max-w-xl`}
            />
          </form>
          <QuickCreate />
          <Suspense fallback={<span className="size-7 rounded-full bg-surface-2" aria-hidden />}>
            <UserMenu />
          </Suspense>
        </header>
        <main id="contenido" className="mx-auto w-full max-w-[1440px] flex-1 p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
