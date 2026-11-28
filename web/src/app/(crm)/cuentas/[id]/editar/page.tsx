import type { Metadata } from "next";
import { RecordMissing } from "@/components/record-missing";
import { Suspense } from "react";
import { AccountForm } from "@/components/record-forms";
import { PageHeader, Panel, Skeleton } from "@/components/ui";
import { getAccount, listUsers } from "@/lib/data";
import type { IdParams } from "@/lib/params";

export const metadata: Metadata = { title: "Editar empresa" };

async function Edit({ params }: { params: IdParams }) {
  const { id } = await params;
  const [account, users] = await Promise.all([getAccount(id), listUsers()]);
  if (!account) return <RecordMissing backHref="/cuentas" backLabel="Ir a cuentas" />;
  return (
    <>
      <PageHeader title={`Editar: ${account.name}`} subtitle="Los campos con * son obligatorios." />
      <Panel>
        <AccountForm account={account} owners={users.map((u) => [u.id, u.name])} />
      </Panel>
    </>
  );
}

export default function EditAccountPage({ params }: { params: IdParams }) {
  return (
    <div className="max-w-3xl">
      <Suspense fallback={<Skeleton rows={6} />}>
        <Edit params={params} />
      </Suspense>
    </div>
  );
}
