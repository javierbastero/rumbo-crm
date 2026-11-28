import type { Metadata } from "next";
import { RecordMissing } from "@/components/record-missing";
import { Suspense } from "react";
import { DealEditForm } from "@/components/record-forms";
import { PageHeader, Panel, Skeleton } from "@/components/ui";
import { fullName, getDeal, listAccounts, listContacts, listUsers } from "@/lib/data";
import type { IdParams } from "@/lib/params";

export const metadata: Metadata = { title: "Editar oportunidad" };

async function Edit({ params }: { params: IdParams }) {
  const { id } = await params;
  const [deal, accounts, contacts, users] = await Promise.all([getDeal(id), listAccounts(), listContacts(), listUsers()]);
  if (!deal) return <RecordMissing backHref="/oportunidades" backLabel="Ir a oportunidades" />;
  return (
    <>
      <PageHeader title={`Editar: ${deal.name}`} subtitle="Los campos con * son obligatorios." />
      <Panel>
        <DealEditForm
          deal={deal}
          accounts={accounts.map((a) => [a.id, a.name])}
          contacts={contacts.map((c) => [c.id, `${fullName(c)}${c.accountName ? ` (${c.accountName})` : ""}`])}
          owners={users.map((u) => [u.id, u.name])}
        />
      </Panel>
    </>
  );
}

export default function EditDealPage({ params }: { params: IdParams }) {
  return (
    <div className="max-w-3xl">
      <Suspense fallback={<Skeleton rows={6} />}>
        <Edit params={params} />
      </Suspense>
    </div>
  );
}
