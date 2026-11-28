import type { Metadata } from "next";
import { RecordMissing } from "@/components/record-missing";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ConvertForm } from "@/components/convert-form";
import { PageHeader, Panel, Skeleton } from "@/components/ui";
import { fullName, isoDateInDays, getConversionMatches, getLead, listStages } from "@/lib/data";
import type { IdParams } from "@/lib/params";

export const metadata: Metadata = { title: "Convertir lead" };

async function Convert({ params }: { params: IdParams }) {
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead) return <RecordMissing backHref="/leads" backLabel="Ir a leads" />;
  if (lead.convertedAt) redirect(`/leads/${id}`);
  const [matches, stages] = await Promise.all([getConversionMatches(id), listStages()]);
  const name = fullName(lead);

  return (
    <>
      <PageHeader title={`Convertir a ${name}`} subtitle="El lead pasa a ser cliente en potencia: contacto, cuenta y, si quieres, oportunidad." />
      <Panel className="mb-4" id="sum" title="Qué se va a crear">
        <ul className="space-y-2">
          <li>
            <strong>Cuenta:</strong>{" "}
            {matches.account ? (
              <>
                ya existe{" "}
                <Link className="font-semibold text-accent hover:underline" href={`/cuentas/${matches.account.id}`}>
                  {matches.account.name}
                </Link>
                ; se usará esa, sin duplicarla.
              </>
            ) : (
              <>se crea una nueva, «{lead.company}».</>
            )}
          </li>
          <li>
            <strong>Contacto:</strong>{" "}
            {matches.contact ? (
              <>
                ya hay un contacto con el correo {lead.email}:{" "}
                <Link className="font-semibold text-accent hover:underline" href={`/contactos/${matches.contact.id}`}>
                  {fullName(matches.contact)}
                </Link>
                ; se usará ese.
              </>
            ) : (
              <>se crea «{name}» dentro de esa cuenta.</>
            )}
          </li>
          <li>
            <strong>Actividades y notas</strong> del lead pasan al contacto.
          </li>
        </ul>
      </Panel>
      <Panel>
        <ConvertForm
          leadId={lead.id}
          defaultDealName={`${lead.company}: nueva oportunidad`}
          defaultClosingDate={isoDateInDays(30)}
          stages={stages}
        />
      </Panel>
    </>
  );
}

export default function ConvertPage({ params }: { params: IdParams }) {
  return (
    <div className="max-w-3xl">
      <Suspense fallback={<Skeleton rows={6} />}>
        <Convert params={params} />
      </Suspense>
    </div>
  );
}
