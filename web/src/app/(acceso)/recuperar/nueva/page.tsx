import type { Metadata } from "next";
import { NewPasswordForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Contraseña nueva" };

export default function NewPasswordPage() {
  return (
    <>
      <h1 className="mb-4 text-xl font-bold">Elige una contraseña nueva</h1>
      <NewPasswordForm />
    </>
  );
}
