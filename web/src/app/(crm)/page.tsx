import Link from "next/link";
import { Suspense } from "react";
import { Flash } from "@/components/flash";
import { ActivityItem } from "@/components/record-panels";
import { EmptyState, PageHeader, Panel, Skeleton } from "@/components/ui";
import {
  daysUntil,
  formatDate,
  formatMoney,
  getCurrentUser,
  listActivities,
  listDeals,
  listLeads,
  listStages,
  stageById,
} from "@/lib/data";
import type { SearchParams } from "@/lib/params";

async function Home() {
  const user = await getCurrentUser();
  const [activities, deals, stages, newLeads] = await Promise.all([
    listActivities({ status: "open", ownerId: user.id }),
    listDeals({ view: "mine" }),
    listStages(),
    listLeads({ view: "mine", status: "new" }),
  ]);
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  const dueNow = activities.filter((a) => {
    const when = a.type === "task" ? a.dueAt : a.startAt;
    return when !== null && new Date(when) <= endOfToday;
  });
  const openDeals = deals.filter((d) => stageById(stages, d.stageId)?.category === "open");
  const closingSoon = openDeals.filter((d) => daysUntil(d.closingDate) < 30);
  const pipeline = openDeals.reduce((s, d) => s + d.amountCents, 0);

  return (
    <>
      <PageHeader title={`Hola, ${user.name.split(" ")[0]}`} subtitle="Esto es lo que tienes para hoy." />
      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        {[
          ["Pendiente hoy", String(dueNow.length), "/actividades"],
          ["Tu embudo abierto", formatMoney(pipeline), "/oportunidades?vista=mine"],
          ["Leads nuevos tuyos", String(newLeads.length), "/leads?vista=mine&estado=new"],
        ].map(([label, value, href]) => (
          <Link key={label} href={href} className="rounded-lg border border-border bg-surface p-4 shadow-card hover:border-accent">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 text-xl font-bold">{value}</p>
          </Link>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel id="today" title="Hoy y atrasado">
          {dueNow.length ? (
            <ul>
              {dueNow.map((a) => (
                <ActivityItem key={a.id} a={a} showRelated />
              ))}
            </ul>
          ) : (
            <EmptyState title="Nada para hoy">Buen momento para llamar a un lead nuevo.</EmptyState>
          )}
        </Panel>
        <Panel id="closing" title="Cierran en los próximos 30 días">
          {closingSoon.length ? (
            <ul className="divide-y divide-border">
              {closingSoon.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <Link href={`/oportunidades/${d.id}`} className="font-semibold text-accent hover:underline">
                      {d.name}
                    </Link>
                    <p className="text-sm text-muted">
                      {d.accountName} · {stageById(stages, d.stageId)?.name} · {formatDate(d.closingDate)}
                    </p>
                  </div>
                  <span className="font-semibold whitespace-nowrap">{formatMoney(d.amountCents)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nada cierra pronto" />
          )}
        </Panel>
      </div>
    </>
  );
}

export default function HomePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <Suspense>
        <Flash searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton rows={6} />}>
        <Home />
      </Suspense>
    </>
  );
}
