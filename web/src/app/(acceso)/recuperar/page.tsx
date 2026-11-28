import type { Metadata } from "next";
import Link from "next/link";
import { ResetRequestForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function ResetPage() {
  return (
    <>
      <h1 className="mb-1 text-xl font-bold">Recuperar contraseña</h1>
      <p className="mb-4 text-muted">Te enviamos un enlace para elegir una nueva.</p>
      <ResetRequestForm />
      <p className="mt-6 border-t border-border pt-4 text-sm">
        <Link href="/acceso" className="text-accent hover:underline">
          ← Volver a entrar
        </Link>
      </p>
    </>
  );
}
