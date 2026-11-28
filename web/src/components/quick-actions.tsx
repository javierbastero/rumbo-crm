"use client";

// Acciones rápidas de una ficha: llamar, registrar llamada, tarea, reunión y nota,
// a un toque y a la vista (también en el móvil). Responde a lo que más piden los
// comerciales: «crear una tarea y dejar una nota tiene que ser lo más fácil».
import { phoneDigits } from "@/lib/rules";
import type { RelatedType } from "@/lib/types";
import { ActivityDialog } from "./activity-dialog";
import { buttonClass } from "./ui";

export function QuickActions({
  relatedType,
  relatedId,
  relatedName,
  phones = [],
  notes = true,
}: {
  relatedType: RelatedType;
  relatedId: string;
  relatedName: string;
  /** Teléfonos del registro: se ofrece llamar al primero que haya. */
  phones?: (string | null | undefined)[];
  /** Si la ficha tiene caja de notas. */
  notes?: boolean;
}) {
  const phone = phones.find((p) => phoneDigits(p).length >= 6);
  const telHref = phone ? `tel:${phone.trim().startsWith("+") ? "+" : ""}${phoneDigits(phone)}` : null;
  return (
    <div role="group" aria-label="Acciones rápidas" className="mb-4 flex flex-wrap gap-2">
      {telHref ? (
        <a href={telHref} className={buttonClass("primary", "sm")}>
          Llamar <span className="font-normal opacity-90">{phone}</span>
        </a>
      ) : null}
      <ActivityDialog
        relatedType={relatedType}
        relatedId={relatedId}
        relatedName={relatedName}
        initialType="call"
        label="Registrar llamada"
        primary={!telHref}
      />
      <ActivityDialog relatedType={relatedType} relatedId={relatedId} relatedName={relatedName} initialType="task" label="+ Tarea" />
      <ActivityDialog relatedType={relatedType} relatedId={relatedId} relatedName={relatedName} initialType="meeting" label="+ Reunión" />
      {notes ? (
        <a
          href="#nueva-nota"
          className={buttonClass("secondary", "sm")}
          onClick={(e) => {
            const box = document.getElementById("nueva-nota");
            if (box) {
              e.preventDefault();
              box.scrollIntoView({ behavior: "smooth", block: "center" });
              box.focus({ preventScroll: true });
            }
          }}
        >
          + Nota
        </a>
      ) : null}
    </div>
  );
}
