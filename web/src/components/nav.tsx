"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const MODULES: [string, string][] = [
  ["/", "Inicio"],
  ["/leads", "Leads"],
  ["/contactos", "Contactos"],
  ["/cuentas", "Cuentas"],
  ["/oportunidades", "Oportunidades"],
  ["/actividades", "Actividades"],
];

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Menú con la página actual marcada (lee la URL: va dentro de <Suspense>). */
export function NavLinks() {
  return <NavList pathname={usePathname()} />;
}

/** El mismo menú sin marcar; sirve de respaldo mientras llega la URL. */
export function NavList({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
      {MODULES.map(([href, label]) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`block rounded-md px-3 py-2 font-medium whitespace-nowrap ${
                active ? "bg-nav-active-bg text-nav-text-active" : "text-nav-text hover:bg-nav-active-bg"
              }`}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
