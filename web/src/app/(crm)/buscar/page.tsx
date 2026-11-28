import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { EmptyState, PageHeader, Panel, Skeleton } from "@/components/ui";
import { formatMoney, fullName, search } from "@/lib/data";
import { one, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Buscar" };

function Group({ title, items }: { title: string; items: { href: string; label: string; meta: string }[] }) {
  if (!items.length) return null;
  return (
    <Panel id={`g-${title}`} title={`${title} (${items.length})`}>
      <ul className="divide-y divide-border">
        {items.map((i) => (
          <li key={i.href} className="py-2">
            <Link href={i.href} className="font-semibold text-accent hover:underline">
              {i.label}
            </Link>
            {i.meta ? <p className="text-sm text-muted">{i.meta}</p> : null}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }): Promise<ReactNode> {
  const q = one((await searchParams).q).slice(0, 100);
  if (!q.trim()) {
    return <EmptyState title="Escribe algo en la caja de búsqueda">Busca por nombre, empresa, correo o ciudad.</EmptyState>;
  }
  const r = await search(q);
  const total = r.leads.length + r.contacts.length + r.accounts.length + r.deals.length;
  return (
    <>
      <p aria-live="polite" className="mb-4 text-muted">
        {total === 0 ? (
          <>No hay nada que coincida con «{q}».</>
        ) : (
          <>
            {total} resultado{total === 1 ? "" : "s"} para «{q}»
          </>
        )}
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <Group
          title="Leads"
          items={r.leads.map((l) => ({
            href: `/leads/${l.id}`,
            label: fullName(l),
            meta: [l.company, l.email, l.convertedAt ? "convertido" : ""].filter(Boolean).join(" · "),
          }))}
        />
        <Group
          title="Contactos"
          items={r.contacts.map((c) => ({ href: `/contactos/${c.id}`, label: fullName(c), meta: c.email }))}
        />
        <Group
          title="Cuentas"
          items={r.accounts.map((a) => ({ href: `/cuentas/${a.id}`, label: a.name, meta: [a.industry, a.city].filter(Boolean).join(" · ") }))}
        />
        <Group
          title="Oportunidades"
          items={r.deals.map((d) => ({
            href: `/oportunidades/${d.id}`,
            label: d.name,
            meta: [d.accountName, formatMoney(d.amountCents)].filter(Boolean).join(" · "),
          }))}
        />
      </div>
    </>
  );
}

export default function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="Buscar" />
      <Suspense fallback={<Skeleton rows={4} />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}
