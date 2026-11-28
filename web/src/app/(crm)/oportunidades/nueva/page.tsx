import type { Metadata } from "next";
import { Suspense } from "react";
import { DealForm } from "@/components/deal-form";
import { PageHeader, Panel, Skeleton } from "@/components/ui";
import { fullName, isoDateInDays, listAccounts, listContacts, listStages } from "@/lib/data";
import { one, type SearchParams } from "@/lib/params";

export const metadata: Metadata = { title: "Nueva oportunidad" };

async function NewDeal({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const [stages, accounts, contacts] = await Promise.all([listStages(), listAccounts(), listContacts()]);
  const closing = isoDateInDays(30);
  const accountId = one(sp.cuenta);
  return (
    <DealForm
      stages={stages.filter((s) => s.category === "open")}
      accounts={accounts.map((a) => [a.id, a.name])}
      contacts={contacts.map((c) => [c.id, `${fullName(c)}${c.accountName ? ` (${c.accountName})` : ""}`])}
      defaults={{ accountId, contactId: one(sp.contacto), closingDate: closing }}
      cancelHref={accountId ? `/cuentas/${accountId}` : "/oportunidades"}
    />
  );
}

export default function NewDealPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Nueva oportunidad" subtitle="Los campos con * son obligatorios." />
      <Panel>
        <Suspense fallback={<Skeleton rows={5} />}>
          <NewDeal searchParams={searchParams} />
        </Suspense>
      </Panel>
    </div>
  );
}
