import type { Metadata } from "next";
import { RecordMissing } from "@/components/record-missing";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LeadForm } from "@/components/lead-form";
import { PageHeader, Panel, Skeleton } from "@/components/ui";
import { updateLeadAction } from "@/lib/actions";
import { fullName, getLead, listUsers } from "@/lib/data";
import type { IdParams } from "@/lib/params";

export const metadata: Metadata = { title: "Editar lead" };

async function EditLead({ params }: { params: IdParams }) {
  const { id } = await params;
  const [lead, users] = await Promise.all([getLead(id), listUsers()]);
  if (!lead) return <RecordMissing backHref="/leads" backLabel="Ir a leads" />;
  if (lead.convertedAt) redirect(`/leads/${id}`);
  return (
    <>
      <PageHeader title={`Editar: ${fullName(lead)}`} subtitle="Los campos con * son obligatorios." />
      <Panel>
        <LeadForm
          action={updateLeadAction}
          lead={lead}
          cancelHref={`/leads/${id}`}
          owners={users.map((u) => [u.id, u.name])}
        />
      </Panel>
    </>
  );
}

export default function EditLeadPage({ params }: { params: IdParams }) {
  return (
    <div className="max-w-3xl">
      <Suspense fallback={<Skeleton rows={6} />}>
        <EditLead params={params} />
      </Suspense>
    </div>
  );
}
