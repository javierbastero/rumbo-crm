import type { Metadata } from "next";
import { RecordMissing } from "@/components/record-missing";
import { QuickActions } from "@/components/quick-actions";
import Link from "next/link";
import { Suspense } from "react";
import { Flash } from "@/components/flash";
import { ActivitiesPanels, NotesPanel } from "@/components/record-panels";
import { leadStatusTone } from "@/components/tones";
import { Badge, ButtonLink, Details, Notice, PageHeader, Panel, Skeleton } from "@/components/ui";
import { DeleteRecord } from "@/components/record-forms";
import { canDelete, formatDateTime, fullName, getLead, getSession, leadStatusLabels, listUsers, ratingLabels } from "@/lib/data";
import type { IdParams, SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Lead" };

async function LeadDetail({ params }: { params: IdParams }) {
  const { id } = await params;
  const [lead, users, session] = await Promise.all([getLead(id), listUsers(), getSession()]);
  if (!lead) return <RecordMissing backHref="/leads" backLabel="Ir a leads" />;
  const name = fullName(lead);
  const converted = lead.convertedAt !== null;

  return (
    <>
      <PageHeader
        title={name}
        subtitle={[lead.title, lead.company].filter(Boolean).join(" · ")}
        badges={
          <>
            <Badge tone={leadStatusTone[lead.status]}>{leadStatusLabels[lead.status]}</Badge>
            {lead.rating ? <Badge>{ratingLabels[lead.rating]}</Badge> : null}
          </>
        }
        actions={
          <>
            {canDelete(lead, session) ? <DeleteRecord type="lead" id={lead.id} name={name} /> : null}
            {converted ? null : (
              <>
                <ButtonLink href={`/leads/${lead.id}/editar`} variant="secondary">
                  Editar
                </ButtonLink>
                <ButtonLink href={`/leads/${lead.id}/convertir`}>Convertir</ButtonLink>
              </>
            )}
          </>
        }
      />
      {converted ? null : (
        <QuickActions
          relatedType="lead"
          relatedId={lead.id}
          relatedName={`${name} (${lead.company})`}
          phones={[lead.mobile, lead.phone]}
        />
      )}
      {converted ? (
        <div className="mb-4">
          <Notice tone="info">
            Convertido el {formatDateTime(lead.convertedAt)}. Ahora es el contacto{" "}
            <Link className="font-semibold underline" href={`/contactos/${lead.convertedContactId}`}>
              {name}
            </Link>{" "}
            de la cuenta{" "}
            <Link className="font-semibold underline" href={`/cuentas/${lead.convertedAccountId}`}>
              {lead.company}
            </Link>
            {lead.convertedDealId ? (
              <>
                {" "}y tiene una{" "}
                <Link className="font-semibold underline" href={`/oportunidades/${lead.convertedDealId}`}>
                  oportunidad abierta
                </Link>
              </>
            ) : null}
            . Sus actividades y notas se movieron al contacto.
          </Notice>
        </div>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <Panel id="det" title="Detalles">
            <Details
              items={[
                ["Correo", lead.email ? <a className="text-accent hover:underline" href={`mailto:${lead.email}`}>{lead.email}</a> : ""],
                ["Teléfono", lead.phone],
                ["Móvil", lead.mobile],
                ["Web", lead.website],
                ["Sector", lead.industry],
                ["Origen", lead.leadSource],
                ["Ciudad", [lead.city, lead.country].filter(Boolean).join(", ")],
                ["Propietario", users.find((u) => u.id === lead.ownerId)?.name ?? ""],
                ["Creado", formatDateTime(lead.createdAt)],
                ["Modificado", formatDateTime(lead.updatedAt)],
              ]}
            />
            {lead.description ? <p className="mt-4 whitespace-pre-wrap">{lead.description}</p> : null}
          </Panel>
          {converted ? null : <NotesPanel related={[{ type: "lead", id: lead.id }]} owner={{ type: "lead", id: lead.id }} />}
        </div>
        <div className="space-y-4">
          {converted ? null : (
            <ActivitiesPanels
              related={[{ type: "lead", id: lead.id }]}
              owner={{ type: "lead", id: lead.id, name: `${name} (${lead.company})` }}
            />
          )}
        </div>
      </div>
    </>
  );
}

export default function LeadPage({ params, searchParams }: { params: IdParams; searchParams: SearchParams }) {
  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/leads" className="text-accent hover:underline">
          ← Leads
        </Link>
      </p>
      <Suspense>
        <Flash searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton rows={6} />}>
        <LeadDetail params={params} />
      </Suspense>
    </>
  );
}
