// Listas relacionadas de las fichas (oportunidades y contactos de un registro).
import Link from "next/link";
import { formatDate, formatMoney, fullName, stageById, stageTone, type DealRow } from "@/lib/data";
import type { Contact, Stage } from "@/lib/types";
import { Badge, buttonClass, Panel } from "./ui";

export function RelatedDeals({
  deals,
  stages,
  newHref,
}: {
  deals: DealRow[];
  stages: Stage[];
  newHref: string;
}) {
  return (
    <Panel
      id="rel-deals"
      title={`Oportunidades (${deals.length})`}
      actions={
        <Link href={newHref} className={buttonClass("secondary", "sm")}>
          + Oportunidad
        </Link>
      }
    >
      {deals.length ? (
        <ul className="divide-y divide-border">
          {deals.map((d) => {
            const s = stageById(stages, d.stageId);
            return (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <Link className="font-semibold text-accent hover:underline" href={`/oportunidades/${d.id}`}>
                    {d.name}
                  </Link>
                  <p className="text-sm text-muted">Cierre {formatDate(d.closingDate)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {s ? <Badge tone={stageTone(s.category)}>{s.name}</Badge> : null}
                  <span className="font-semibold">{formatMoney(d.amountCents)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-muted">Sin oportunidades.</p>
      )}
    </Panel>
  );
}

export function RelatedContacts({ contacts }: { contacts: Contact[] }) {
  return (
    <Panel id="rel-contacts" title={`Contactos (${contacts.length})`}>
      {contacts.length ? (
        <ul className="divide-y divide-border">
          {contacts.map((c) => (
            <li key={c.id} className="py-2">
              <Link className="font-semibold text-accent hover:underline" href={`/contactos/${c.id}`}>
                {fullName(c)}
              </Link>
              <p className="text-sm text-muted">{[c.title, c.email].filter(Boolean).join(" · ")}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">Sin contactos.</p>
      )}
    </Panel>
  );
}
