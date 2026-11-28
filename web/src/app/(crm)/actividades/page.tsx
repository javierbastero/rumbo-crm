import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActivityItem } from "@/components/record-panels";
import { EmptyState, PageHeader, Panel, Skeleton } from "@/components/ui";
import { listActivities } from "@/lib/data";
import { one, type SearchParams } from "@/lib/params";
import type { ActivityType } from "@/lib/types";

export const metadata: Metadata = { title: "Actividades" };

const TYPES: ActivityType[] = ["task", "call", "meeting"];

function Tabs({ current, status }: { current: string; status: string }) {
  const tabs: [string, string][] = [["", "Todas"], ["task", "Tareas"], ["call", "Llamadas"], ["meeting", "Reuniones"]];
  return (
    <nav aria-label="Tipo de actividad" className="mb-3 flex flex-wrap gap-1 border-b border-border">
      {tabs.map(([value, label]) => (
        <Link
          key={value || "all"}
          href={`/actividades?${new URLSearchParams({ ...(value ? { tipo: value } : {}), estado: status })}`}
          aria-current={current === value ? "page" : undefined}
          className={`-mb-px border-b-2 px-3 py-2 font-semibold ${
            current === value ? "border-accent text-accent" : "border-transparent text-muted hover:text-text"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

async function ActivityList({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const tipo = one(sp.tipo);
  const type = TYPES.includes(tipo as ActivityType) ? (tipo as ActivityType) : undefined;
  const status = one(sp.estado) === "cerradas" ? "closed" : "open";
  const activities = await listActivities({ type, status });
  const statusParam = status === "closed" ? "cerradas" : "abiertas";
  return (
    <>
      <Tabs current={type ?? ""} status={statusParam} />
      <div className="mb-3 flex gap-2" role="group" aria-label="Estado">
        {(["abiertas", "cerradas"] as const).map((s) => (
          <Link
            key={s}
            href={`/actividades?${new URLSearchParams({ ...(type ? { tipo: type } : {}), estado: s })}`}
            aria-current={statusParam === s ? "page" : undefined}
            className={`rounded-full px-3 py-1 text-sm font-semibold ${
              statusParam === s ? "bg-accent-soft text-accent-strong" : "text-muted hover:bg-surface-2"
            }`}
          >
            {s === "abiertas" ? "Pendientes" : "Hechas"}
          </Link>
        ))}
      </div>
      <Panel>
        {activities.length ? (
          <ul>
            {(status === "closed" ? [...activities].reverse() : activities).map((a) => (
              <ActivityItem key={a.id} a={a} showRelated />
            ))}
          </ul>
        ) : (
          <EmptyState title={status === "open" ? "Nada pendiente" : "Aún no hay actividades hechas"}>
            Las actividades se registran desde la ficha de un lead, contacto, cuenta u oportunidad.
          </EmptyState>
        )}
      </Panel>
    </>
  );
}

export default function ActivitiesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="Actividades" subtitle="Tareas, llamadas y reuniones de todo el equipo." />
      <Suspense fallback={<Skeleton rows={6} />}>
        <ActivityList searchParams={searchParams} />
      </Suspense>
    </>
  );
}
