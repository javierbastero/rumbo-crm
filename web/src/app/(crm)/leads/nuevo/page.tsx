import type { Metadata } from "next";
import { LeadForm } from "@/components/lead-form";
import { PageHeader, Panel } from "@/components/ui";
import { createLeadAction } from "@/lib/actions";

export const metadata: Metadata = { title: "Nuevo lead" };

export default function NewLeadPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Nuevo lead" subtitle="Los campos con * son obligatorios." />
      <Panel>
        <LeadForm action={createLeadAction} cancelHref="/leads" />
      </Panel>
    </div>
  );
}
