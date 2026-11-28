import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="mb-1 text-xl font-bold">Crear cuenta</h1>
      <p className="mb-4 text-muted">
        Si te han invitado, usa el mismo correo de la invitación y entrarás directamente en tu empresa.
      </p>
      <SignUpForm />
      <p className="mt-3 text-sm text-muted">
        Al crear la cuenta aceptas que tratemos tus datos como explica la{" "}
        <Link href="/privacidad" className="text-accent hover:underline">
          página de privacidad
        </Link>
        .
      </p>
      <p className="mt-6 border-t border-border pt-4 text-sm">
        ¿Ya tienes cuenta?{" "}
        <Link href="/acceso" className="font-semibold text-accent hover:underline">
          Entrar
        </Link>
      </p>
    </>
  );
}
