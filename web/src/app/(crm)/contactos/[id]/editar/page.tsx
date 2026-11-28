import type { Metadata } from "next";
import { RecordMissing } from "@/components/record-missing";
import { Suspense } from "react";
import { ContactForm } from "@/components/record-forms";
import { PageHeader, Panel, Skeleton } from "@/components/ui";
import { fullName, getContact, listAccounts, listUsers } from "@/lib/data";
import type { IdParams } from "@/lib/params";

export const metadata: Metadata = { title: "Editar contacto" };

async function Edit({ params }: { params: IdParams }) {
  const { id } = await params;
  const [contact, accounts, users] = await Promise.all([getContact(id), listAccounts(), listUsers()]);
  if (!contact) return <RecordMissing backHref="/contactos" backLabel="Ir a contactos" />;
  return (
    <>
      <PageHeader title={`Editar: ${fullName(contact)}`} subtitle="Los campos con * son obligatorios." />
      <Panel>
        <ContactForm
          contact={contact}
          accounts={accounts.map((a) => [a.id, a.name])}
          owners={users.map((u) => [u.id, u.name])}
        />
      </Panel>
    </>
  );
}

export default function EditContactPage({ params }: { params: IdParams }) {
  return (
    <div className="max-w-3xl">
      <Suspense fallback={<Skeleton rows={6} />}>
        <Edit params={params} />
      </Suspense>
    </div>
  );
}
