import Link from "next/link";
import { signOutAction } from "@/lib/actions";
import { getSession, usingSupabase } from "@/lib/data";
import { Avatar } from "./ui";

/** Menú de la persona que ha entrado: su empresa, el equipo y salir. */
export async function UserMenu() {
  const session = await getSession();
  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md px-1 py-1 hover:bg-surface-2">
        <Avatar name={session.user.name} />
        {/* El nombre visible es también el nombre accesible; en pantallas estrechas queda solo para lectores. */}
        <span className="sr-only max-w-40 truncate font-medium lg:not-sr-only">{session.user.name}</span>
      </summary>
      <div className="absolute right-0 z-20 mt-1 w-64 rounded-md border border-border bg-surface p-1 shadow-pop">
        <div className="border-b border-border px-3 py-2">
          <p className="truncate font-semibold">{session.user.name}</p>
          <p className="truncate text-sm text-muted">{session.user.email}</p>
          <p className="mt-1 truncate text-sm text-muted">{session.orgName}</p>
        </div>
        <Link href="/equipo" className="block rounded px-3 py-2 hover:bg-surface-2">
          Equipo
        </Link>
        {usingSupabase ? (
          <form action={signOutAction}>
            <button className="block w-full rounded px-3 py-2 text-left hover:bg-surface-2">Salir</button>
          </form>
        ) : (
          <p className="px-3 py-2 text-sm text-muted">Modo local: sin inicio de sesión.</p>
        )}
      </div>
    </details>
  );
}
