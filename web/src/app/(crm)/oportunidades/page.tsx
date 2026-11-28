import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Flash } from "@/components/flash";
import { Kanban } from "@/components/kanban";
import { Count, ListToolbar } from "@/components/list-toolbar";
import { Badge, ButtonLink, EmptyState, PageHeader, Panel, RowLink, Skeleton, Table, Td } from "@/components/ui";
import {
  formatDate,
  formatMoney,
  listDeals,
  listStages,
  listUsers,
  stageById,
  stageTone,
  weighted,
} from "@/lib/data";
import { listFilters, one, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Oportunidades" };

function ViewSwitch({ view, query }: { view: "kanban" | "lista"; query: string }) {
  const base = "rounded-md px-3 py-1.5 font-semibold";
  return (
    <nav aria-label="Tipo de vista" className="inline-flex rounded-lg border border-border bg-surface p-1">
      {(["kanban", "lista"] as const).map((v) => (
        <Link
          key={v}
          href={`/oportunidades?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), modo: v })}`}
          aria-current={view === v ? "page" : undefined}
          className={`${base} ${view === v ? "bg-accent text-on-accent" : "text-muted hover:text-text"}`}
        >
          {v === "kanban" ? "Kanban" : "Lista"}
        </Link>
      ))}
    </nav>
  );
}

async function Deals({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const view = one(sp.modo) === "lista" ? "lista" : "kanban";
  const filters = listFilters(sp);
  const [deals, stages, users] = await Promise.all([listDeals(filters), listStages(), listUsers()]);
  const ownerName = (id: string | null) => users.find((u) => u.id === id)?.name ?? "";
  const query = new URLSearchParams(
    Object.entries({ vista: filters.view ?? "", q: filters.q ?? "", etapa: filters.stageId ?? "" }).filter(([, v]) => v && v !== "all"),
  ).toString();
  const openTotal = deals
    .filter((d) => stageById(stages, d.stageId)?.category === "open")
    .reduce((s, d) => s + d.amountCents, 0);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ViewSwitch view={view} query={query} />
        <p className="text-muted">
          Embudo abierto: <strong className="text-text">{formatMoney(openTotal)}</strong>
        </p>
      </div>
      <ListToolbar
        action="/oportunidades"
        filters={filters}
        hidden={{ modo: view }}
        extra={
          view === "lista"
            ? [{ name: "etapa", label: "Etapa", value: filters.stageId ?? "", options: stages.map((s) => [s.id, s.name]) }]
            : undefined
        }
      />
      {view === "kanban" ? (
        <Kanban
          stages={stages}
          deals={deals.map((d) => ({
            id: d.id,
            name: d.name,
            amountCents: d.amountCents,
            closingDate: d.closingDate,
            stageId: d.stageId,
            accountName: d.accountName,
            ownerName: ownerName(d.ownerId),
          }))}
        />
      ) : (
        <>
          <Count n={deals.length} singular="oportunidad" plural="oportunidades" />
          <Panel>
            {deals.length ? (
              <div className="-m-4">
                <Table caption="Oportunidades" head={["Oportunidad", "Cuenta", "Etapa", "Importe", "Ponderado", "Cierre", "Propietario"]}>
                  {deals.map((d) => {
                    const stage = stageById(stages, d.stageId);
                    return (
                      <tr key={d.id} className="hover:bg-canvas">
                        <Td>
                          <RowLink href={`/oportunidades/${d.id}`}>{d.name}</RowLink>
                        </Td>
                        <Td>{d.accountName || "—"}</Td>
                        <Td>{stage ? <Badge tone={stageTone(stage.category)}>{stage.name}</Badge> : "—"}</Td>
                        <Td className="text-right font-semibold whitespace-nowrap">{formatMoney(d.amountCents)}</Td>
                        <Td className="text-right whitespace-nowrap text-muted">{formatMoney(weighted(d, stage))}</Td>
                        <Td className="whitespace-nowrap">{formatDate(d.closingDate)}</Td>
                        <Td>{ownerName(d.ownerId) || "—"}</Td>
                      </tr>
                    );
                  })}
                </Table>
              </div>
            ) : (
              <EmptyState title="No hay oportunidades con esos filtros" />
            )}
          </Panel>
        </>
      )}
    </>
  );
}

export default function DealsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader
        title="Oportunidades"
        subtitle="Ventas en curso, etapa por etapa. Arrastra una tarjeta o usa «Mover» para cambiarla de etapa."
        actions={<ButtonLink href="/oportunidades/nueva">+ Crear oportunidad</ButtonLink>}
      />
      <Suspense>
        <Flash searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton rows={6} />}>
        <Deals searchParams={searchParams} />
      </Suspense>
    </>
  );
}
