import type { Metadata } from "next";
import { RecordMissing } from "@/components/record-missing";
import { QuickActions } from "@/components/quick-actions";
import Link from "next/link";
import { Suspense } from "react";
import { ActivitiesPanels, NotesPanel } from "@/components/record-panels";
import { RelatedContacts, RelatedDeals } from "@/components/related";
import { Details, PageHeader, Panel, Skeleton } from "@/components/ui";
import { Flash } from "@/components/flash";
import { DeleteRecord } from "@/components/record-forms";
import { ButtonLink } from "@/components/ui";
import { canDelete, formatDateTime, formatMoney, getAccount, getSession, listContactsOfAccount, listDeals, listStages, listUsers } from "@/lib/data";
import type { IdParams, SearchParams } from "@/lib/params";
import type { RelatedRef } from "@/lib/types";

export const metadata: Metadata = { title: "Cuenta" };

async function AccountDetail({ params }: { params: IdParams }) {
  const { id } = await params;
  const account = await getAccount(id);
  if (!account) return <RecordMissing backHref="/cuentas" backLabel="Ir a cuentas" />;
  const [contacts, deals, stages, users, session] = await Promise.all([
    listContactsOfAccount(id),
    listDeals({ accountId: id }),
    listStages(),
    listUsers(),
    getSession(),
  ]);
  // En la ficha de la cuenta se ven también las actividades de sus contactos y oportunidades.
  const related: RelatedRef[] = [
    { type: "account", id },
    ...contacts.map((c) => ({ type: "contact" as const, id: c.id })),
    ...deals.map((d) => ({ type: "deal" as const, id: d.id })),
  ];

  return (
    <>
      <PageHeader
        title={account.name}
        subtitle={[account.industry, account.city].filter(Boolean).join(" · ")}
        actions={
          <>
            {canDelete(account, session) ? <DeleteRecord type="account" id={account.id} name={account.name} /> : null}
            <ButtonLink href={`/cuentas/${account.id}/editar`} variant="secondary">
              Editar
            </ButtonLink>
          </>
        }
      />
      <QuickActions relatedType="account" relatedId={id} relatedName={account.name} phones={[account.phone]} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <Panel id="det" title="Detalles">
            <Details
              items={[
                ["Web", account.website],
                ["Teléfono", account.phone],
                ["Sector", account.industry],
                ["Empleados", account.employees?.toString() ?? ""],
                ["Facturación anual", account.annualRevenueCents ? formatMoney(account.annualRevenueCents) : ""],
                ["Ciudad", [account.city, account.country].filter(Boolean).join(", ")],
                ["Propietario", users.find((u) => u.id === account.ownerId)?.name ?? ""],
                ["Creada", formatDateTime(account.createdAt)],
              ]}
            />
          </Panel>
          <RelatedContacts contacts={contacts} />
          <RelatedDeals deals={deals} stages={stages} newHref={`/oportunidades/nueva?cuenta=${id}`} />
          <NotesPanel related={[{ type: "account", id }]} owner={{ type: "account", id }} />
        </div>
        <div className="space-y-4">
          <ActivitiesPanels related={related} owner={{ type: "account", id, name: account.name }} />
        </div>
      </div>
    </>
  );
}

export default function AccountPage({ params, searchParams }: { params: IdParams; searchParams: SearchParams }) {
  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/cuentas" className="text-accent hover:underline">
          ← Cuentas
        </Link>
      </p>
      <Suspense>
        <Flash searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton rows={6} />}>
        <AccountDetail params={params} />
      </Suspense>
    </>
  );
}
