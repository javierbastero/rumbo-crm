import { flashMessages, one, type SearchParams } from "@/lib/params";
import { Notice } from "./ui";

/** Mensaje tras una acción (?ok=...). Va dentro de un <Suspense> porque lee la URL. */
export async function Flash({ searchParams }: { searchParams: SearchParams }) {
  const key = one((await searchParams).ok);
  const message = flashMessages[key];
  return message ? (
    <div className="mb-4">
      <Notice tone="success">{message}</Notice>
    </div>
  ) : null;
}
