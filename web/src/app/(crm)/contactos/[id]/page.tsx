import type { Metadata } from "next";
import { RecordMissing } from "@/components/record-missing";
import { QuickActions } from "@/components/quick-actions";
import Link from "next/link";
import { Suspense } from "react";
import { Flash } from "@/components/flash";
import { ActivitiesPanels, NotesPanel } from "@/components/record-panels";
import { RelatedDeals } from "@/components/related";
import { Details, PageHeader, Panel, Skeleton } from "@/components/ui";
import { DeleteRecord } from "@/components/record-forms";
import { ButtonLink } from "@/components/ui";
import { canDelete, formatDateTime, fullName, getAccount, getContact, getSession, listDeals, listStages, listUsers } from "@/lib/data";
import type { IdParams, SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Contacto" };

async function ContactDetail({ params }: { params: IdParams }) {
  const { id } = await params;
  const contact = await getContact(id);
  if (!contact) return <RecordMissing backHref="/contactos" backLabel="Ir a contactos" />;
  const [account, deals, stages, users, session] = await Promise.all([
    contact.accountId ? getAccount(contact.accountId) : null,
    listDeals({ contactId: id }),
    listStages(),
    listUsers(),
    getSession(),
  ]);
  const name = fullName(contact);

  return (
    <>
      <PageHeader
        title={name}
        actions={
          <>
            {canDelete(contact, session) ? <DeleteRecord type="contact" id={contact.id} name={name} /> : null}
            <ButtonLink href={`/contactos/${contact.id}/editar`} variant="secondary">
              Editar
            </ButtonLink>
          </>
        }
        subtitle={
          <>
            {contact.title ? `${contact.title}${account ? " en " : ""}` : ""}
            {account ? (
              <Link className="text-accent hover:underline" href={`/cuentas/${account.id}`}>
                {account.name}
              </Link>
            ) : null}
          </>
        }
      />
      <QuickActions relatedType="contact" relatedId={id} relatedName={name} phones={[contact.mobile, contact.phone]} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <Panel id="det" title="Detalles">
            <Details
              items={[
                ["Correo", contact.email ? <a className="text-accent hover:underline" href={`mailto:${contact.email}`}>{contact.email}</a> : ""],
                ["Teléfono", contact.phone],
                ["Móvil", contact.mobile],
                ["Origen", contact.leadSource],
                ["Ciudad", [contact.city, contact.country].filter(Boolean).join(", ")],
                ["Propietario", users.find((u) => u.id === contact.ownerId)?.name ?? ""],
                ["Creado", formatDateTime(contact.createdAt)],
              ]}
            />
            {contact.description ? <p className="mt-4 whitespace-pre-wrap">{contact.description}</p> : null}
          </Panel>
          <RelatedDeals
            deals={deals}
            stages={stages}
            newHref={`/oportunidades/nueva?contacto=${contact.id}${contact.accountId ? `&cuenta=${contact.accountId}` : ""}`}
          />
          <NotesPanel related={[{ type: "contact", id }]} owner={{ type: "contact", id }} />
        </div>
        <div className="space-y-4">
          <ActivitiesPanels related={[{ type: "contact", id }]} owner={{ type: "contact", id, name }} />
        </div>
      </div>
    </>
  );
}

export default function ContactPage({ params, searchParams }: { params: IdParams; searchParams: SearchParams }) {
  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/contactos" className="text-accent hover:underline">
          ← Contactos
        </Link>
      </p>
      <Suspense>
        <Flash searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton rows={6} />}>
        <ContactDetail params={params} />
      </Suspense>
    </>
  );
}
