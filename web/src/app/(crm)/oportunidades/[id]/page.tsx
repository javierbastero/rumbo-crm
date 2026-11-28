import type { Metadata } from "next";
import { RecordMissing } from "@/components/record-missing";
import { QuickActions } from "@/components/quick-actions";
import Link from "next/link";
import { Suspense } from "react";
import { Flash } from "@/components/flash";
import { ActivitiesPanels, NotesPanel } from "@/components/record-panels";
import { StageBar } from "@/components/stage-bar";
import { DeleteRecord } from "@/components/record-forms";
import { Badge, ButtonLink, Details, Notice, PageHeader, Panel, Skeleton } from "@/components/ui";
import {
  canDelete,
  getSession,
  formatDate,
  formatDateTime,
  formatMoney,
  getContact,
  getDeal,
  listStageChanges,
  listStages,
  listUsers,
  stageById,
  stageTone,
  weighted,
} from "@/lib/data";
import type { IdParams, SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Oportunidad" };

async function DealDetail({ params }: { params: IdParams }) {
  const { id } = await params;
  const [deal, stages, users, history, session] = await Promise.all([
    getDeal(id),
    listStages(),
    listUsers(),
    listStageChanges(id),
    getSession(),
  ]);
  if (!deal) return <RecordMissing backHref="/oportunidades" backLabel="Ir a oportunidades" />;
  // Para «Llamar»: el teléfono del contacto de la oportunidad.
  const contact = deal.contactId ? await getContact(deal.contactId) : null;
  const stage = stageById(stages, deal.stageId);
  const userName = (uid: string | null) => users.find((u) => u.id === uid)?.name ?? "";

  return (
    <>
      <PageHeader
        title={deal.name}
        actions={
          <>
            {canDelete(deal, session) ? <DeleteRecord type="deal" id={deal.id} name={deal.name} /> : null}
            <ButtonLink href={`/oportunidades/${deal.id}/editar`} variant="secondary">
              Editar
            </ButtonLink>
          </>
        }
        subtitle={
          deal.accountId ? (
            <Link className="text-accent hover:underline" href={`/cuentas/${deal.accountId}`}>
              {deal.accountName}
            </Link>
          ) : undefined
        }
        badges={
          <>
            {stage ? <Badge tone={stageTone(stage.category)}>{stage.name}</Badge> : null}
            <Badge>{formatMoney(deal.amountCents)}</Badge>
          </>
        }
      />
      <QuickActions
        relatedType="deal"
        relatedId={deal.id}
        relatedName={deal.name}
        phones={contact ? [contact.mobile, contact.phone] : []}
      />
      <Panel className="mb-4" id="stages" title="Etapa">
        <StageBar dealId={deal.id} stages={stages} currentId={deal.stageId} />
        {stage?.category === "lost" ? (
          <div className="mt-3">
            <Notice tone="danger">
              Perdida{deal.lostReason ? `: ${deal.lostReason}` : ""}. Para reabrirla, elige otra etapa.
            </Notice>
          </div>
        ) : null}
        {stage?.category === "won" ? (
          <div className="mt-3">
            <Notice tone="success">Ganada el {formatDateTime(deal.closedAt)}.</Notice>
          </div>
        ) : null}
      </Panel>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <Panel id="det" title="Detalles">
            <Details
              items={[
                ["Importe", formatMoney(deal.amountCents)],
                ["Probabilidad", stage ? `${stage.probability} %` : ""],
                ["Importe ponderado", formatMoney(weighted(deal, stage))],
                ["Cierre previsto", formatDate(deal.closingDate)],
                [
                  "Contacto",
                  deal.contactId ? (
                    <Link className="text-accent hover:underline" href={`/contactos/${deal.contactId}`}>
                      {deal.contactName}
                    </Link>
                  ) : (
                    ""
                  ),
                ],
                [
                  "Cuenta",
                  deal.accountId ? (
                    <Link className="text-accent hover:underline" href={`/cuentas/${deal.accountId}`}>
                      {deal.accountName}
                    </Link>
                  ) : (
                    ""
                  ),
                ],
                ["Origen", deal.leadSource],
                ["Siguiente paso", deal.nextStep],
                ["Propietario", userName(deal.ownerId)],
                ["Creada", formatDateTime(deal.createdAt)],
              ]}
            />
            {deal.description ? <p className="mt-4 whitespace-pre-wrap">{deal.description}</p> : null}
          </Panel>
          <NotesPanel related={[{ type: "deal", id: deal.id }]} owner={{ type: "deal", id: deal.id }} />
        </div>
        <div className="space-y-4">
          <ActivitiesPanels related={[{ type: "deal", id: deal.id }]} owner={{ type: "deal", id: deal.id, name: deal.name }} />
          <Panel id="hist" title="Historial de etapas">
            <ol className="space-y-2">
              {history.map((h) => (
                <li key={h.id} className="text-sm">
                  <span className="font-semibold">
                    {h.fromStageId ? `${stageById(stages, h.fromStageId)?.name ?? "?"} → ` : "Creada en "}
                    {stageById(stages, h.toStageId)?.name ?? "?"}
                  </span>
                  <span className="text-muted">
                    {" "}
                    · {formatDateTime(h.changedAt)}
                    {h.changedBy ? ` · ${userName(h.changedBy)}` : ""}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </>
  );
}

export default function DealPage({ params, searchParams }: { params: IdParams; searchParams: SearchParams }) {
  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/oportunidades" className="text-accent hover:underline">
          ← Oportunidades
        </Link>
      </p>
      <Suspense>
        <Flash searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton rows={6} />}>
        <DealDetail params={params} />
      </Suspense>
    </>
  );
}
