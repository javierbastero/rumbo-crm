import type { Metadata } from "next";
import { Suspense } from "react";
import { Flash } from "@/components/flash";
import { Count, ListToolbar } from "@/components/list-toolbar";
import { EmptyState, PageHeader, Panel, RowLink, Skeleton, Table, Td } from "@/components/ui";
import { formatDate, listAccounts, listUsers } from "@/lib/data";
import { listFilters, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Cuentas" };

async function AccountList({ searchParams }: { searchParams: SearchParams }) {
  const filters = listFilters(await searchParams);
  const [accounts, users] = await Promise.all([listAccounts(filters), listUsers()]);
  return (
    <>
      <ListToolbar action="/cuentas" filters={filters} />
      <Count n={accounts.length} singular="cuenta" plural="cuentas" />
      <Panel>
        {accounts.length ? (
          <div className="-m-4">
            <Table caption="Cuentas" head={["Empresa", "Sector", "Ciudad", "Empleados", "Oportunidades abiertas", "Propietario", "Creada"]}>
              {accounts.map((a) => (
                <tr key={a.id} className="hover:bg-canvas">
                  <Td>
                    <RowLink href={`/cuentas/${a.id}`}>{a.name}</RowLink>
                    {a.website ? <div className="text-sm text-muted">{a.website}</div> : null}
                  </Td>
                  <Td>{a.industry || "—"}</Td>
                  <Td>{a.city || "—"}</Td>
                  <Td className="text-right">{a.employees ?? "—"}</Td>
                  <Td className="text-right">{a.openDeals}</Td>
                  <Td>{users.find((u) => u.id === a.ownerId)?.name ?? "—"}</Td>
                  <Td className="whitespace-nowrap">{formatDate(a.createdAt)}</Td>
                </tr>
              ))}
            </Table>
          </div>
        ) : (
          <EmptyState title="No hay cuentas con esos filtros">Las cuentas aparecen al convertir leads.</EmptyState>
        )}
      </Panel>
    </>
  );
}

export default function AccountsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="Cuentas" subtitle="Las empresas con las que trabajas." />
      <Suspense>
        <Flash searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton rows={8} />}>
        <AccountList searchParams={searchParams} />
      </Suspense>
    </>
  );
}
