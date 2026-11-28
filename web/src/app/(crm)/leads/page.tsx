import type { Metadata } from "next";
import { Suspense } from "react";
import { Flash } from "@/components/flash";
import { Count, ListToolbar } from "@/components/list-toolbar";
import { Badge, ButtonLink, EmptyState, PageHeader, Panel, RowLink, Skeleton, Table, Td } from "@/components/ui";
import { formatDate, fullName, leadSources, leadStatusLabels, listLeads, listUsers, ratingLabels } from "@/lib/data";
import { listFilters, type SearchParams } from "@/lib/params";
import { leadStatusTone as statusTone } from "@/components/tones";

export const metadata: Metadata = { title: "Leads" };

async function LeadList({ searchParams }: { searchParams: SearchParams }) {
  const filters = listFilters(await searchParams);
  const [leads, users] = await Promise.all([listLeads(filters), listUsers()]);
  const owner = (id: string | null) => users.find((u) => u.id === id)?.name ?? "—";
  const filtered = Boolean(filters.q || filters.status || filters.source || filters.view !== "all");

  return (
    <>
      <ListToolbar
        action="/leads"
        filters={filters}
        extra={[
          {
            name: "estado",
            label: "Estado",
            value: filters.status ?? "",
            options: Object.entries(leadStatusLabels) as [string, string][],
          },
          { name: "origen", label: "Origen", value: filters.source ?? "", options: leadSources.map((s) => [s, s]) },
        ]}
      />
      <Count n={leads.length} singular="lead" plural="leads" />
      <Panel>
        {leads.length ? (
          <div className="-m-4">
            <Table caption="Leads" head={["Nombre", "Empresa", "Estado", "Valoración", "Origen", "Propietario", "Creado"]}>
              {leads.map((l) => (
                <tr key={l.id} className="hover:bg-canvas">
                  <Td>
                    <RowLink href={`/leads/${l.id}`}>{fullName(l)}</RowLink>
                    {l.email ? <div className="text-sm text-muted">{l.email}</div> : null}
                  </Td>
                  <Td>{l.company}</Td>
                  <Td>
                    <Badge tone={statusTone[l.status]}>{leadStatusLabels[l.status]}</Badge>
                  </Td>
                  <Td>{l.rating ? ratingLabels[l.rating] : "—"}</Td>
                  <Td>{l.leadSource || "—"}</Td>
                  <Td>{owner(l.ownerId)}</Td>
                  <Td className="whitespace-nowrap">{formatDate(l.createdAt)}</Td>
                </tr>
              ))}
            </Table>
          </div>
        ) : filtered ? (
          <EmptyState title="Ningún lead cumple esos filtros">Prueba a quitar alguno.</EmptyState>
        ) : (
          <EmptyState title="Todavía no hay leads">
            <ButtonLink href="/leads/nuevo">Crear el primero</ButtonLink>
          </EmptyState>
        )}
      </Panel>
    </>
  );
}

export default function LeadsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader
        title="Leads"
        subtitle="Personas y empresas interesadas que aún no son clientes."
        actions={<ButtonLink href="/leads/nuevo">+ Crear lead</ButtonLink>}
      />
      <Suspense>
        <Flash searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton rows={8} />}>
        <LeadList searchParams={searchParams} />
      </Suspense>
    </>
  );
}
