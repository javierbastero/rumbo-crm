import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Flash } from "@/components/flash";
import { Count, ListToolbar } from "@/components/list-toolbar";
import { EmptyState, PageHeader, Panel, RowLink, Skeleton, Table, Td } from "@/components/ui";
import { formatDate, fullName, listContacts, listUsers } from "@/lib/data";
import { listFilters, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Contactos" };

async function ContactList({ searchParams }: { searchParams: SearchParams }) {
  const filters = listFilters(await searchParams);
  const [contacts, users] = await Promise.all([listContacts(filters), listUsers()]);
  return (
    <>
      <ListToolbar action="/contactos" filters={filters} />
      <Count n={contacts.length} singular="contacto" plural="contactos" />
      <Panel>
        {contacts.length ? (
          <div className="-m-4">
            <Table caption="Contactos" head={["Nombre", "Cuenta", "Cargo", "Correo", "Teléfono", "Propietario", "Creado"]}>
              {contacts.map((c) => (
                <tr key={c.id} className="hover:bg-canvas">
                  <Td>
                    <RowLink href={`/contactos/${c.id}`}>{fullName(c)}</RowLink>
                  </Td>
                  <Td>
                    {c.accountId ? (
                      <Link className="hover:underline" href={`/cuentas/${c.accountId}`}>
                        {c.accountName}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </Td>
                  <Td>{c.title || "—"}</Td>
                  <Td>{c.email || "—"}</Td>
                  <Td className="whitespace-nowrap">{c.phone || "—"}</Td>
                  <Td>{users.find((u) => u.id === c.ownerId)?.name ?? "—"}</Td>
                  <Td className="whitespace-nowrap">{formatDate(c.createdAt)}</Td>
                </tr>
              ))}
            </Table>
          </div>
        ) : (
          <EmptyState title="No hay contactos con esos filtros">Los contactos aparecen al convertir leads.</EmptyState>
        )}
      </Panel>
    </>
  );
}

export default function ContactsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="Contactos" subtitle="Las personas con las que ya trabajas." />
      <Suspense>
        <Flash searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton rows={8} />}>
        <ContactList searchParams={searchParams} />
      </Suspense>
    </>
  );
}
