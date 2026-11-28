// Paneles comunes de las fichas: actividades abiertas/cerradas y notas.
import Link from "next/link";
import { setActivityDoneAction } from "@/lib/actions";
import {
  activityTypeLabels,
  activityWhen,
  formatDateTime,
  isOverdue,
  listActivities,
  listNotes,
  relatedTypeLabels,
  relatedTypePaths,
} from "@/lib/data";
import type { ActivityRow } from "@/lib/data";
import type { ActivityType, RelatedRef, RelatedType } from "@/lib/types";
import { ActivityDialog } from "./activity-dialog";
import { NoteForm } from "./note-form";
import { Badge, EmptyState, Panel, type Tone } from "./ui";

const typeTone: Record<ActivityType, Tone> = { task: "accent", call: "info", meeting: "warning" };

export function ActivityItem({ a, showRelated = false }: { a: ActivityRow; showRelated?: boolean }) {
  const done = a.completedAt !== null;
  const overdue = isOverdue(a);
  return (
    <li className="flex items-start gap-3 border-b border-border py-3 last:border-0">
      <form action={setActivityDoneAction}>
        <input type="hidden" name="id" value={a.id} />
        <input type="hidden" name="done" value={done ? "0" : "1"} />
        <button
          type="submit"
          aria-label={done ? `Reabrir: ${a.subject}` : `Marcar como hecha: ${a.subject}`}
          className={`mt-0.5 inline-flex size-5 items-center justify-center rounded border ${
            done ? "border-success bg-success text-on-accent" : "border-border-input bg-bg hover:border-accent"
          }`}
        >
          {done ? "✓" : ""}
        </button>
      </form>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={typeTone[a.type]}>{activityTypeLabels[a.type]}</Badge>
          <span className={`font-semibold break-words ${done ? "text-muted line-through" : ""}`}>{a.subject}</span>
        </div>
        <p className={`mt-1 text-sm ${overdue ? "font-semibold text-danger" : "text-muted"}`}>
          {overdue ? "Vencida · " : ""}
          {formatDateTime(activityWhen(a))}
          {a.type === "call" && a.callDurationMin ? ` · ${a.callDurationMin} min` : ""}
          {a.location ? ` · ${a.location}` : ""}
          {a.callResult ? ` · ${a.callResult}` : ""}
        </p>
        {showRelated && a.relatedName ? (
          <p className="mt-0.5 text-sm text-muted">
            {relatedTypeLabels[a.relatedType]}:{" "}
            <Link className="text-accent hover:underline" href={`${relatedTypePaths[a.relatedType]}/${a.relatedId}`}>
              {a.relatedName}
            </Link>
          </p>
        ) : null}
      </div>
    </li>
  );
}

export async function ActivitiesPanels({
  related,
  owner,
}: {
  related: RelatedRef[];
  owner: { type: RelatedType; id: string; name: string };
}) {
  const all = await listActivities({ related });
  const open = all.filter((a) => a.completedAt === null);
  const closed = all.filter((a) => a.completedAt !== null).reverse();
  return (
    <>
      <Panel
        id="act-open"
        title={`Actividades abiertas (${open.length})`}
        actions={<ActivityDialog relatedType={owner.type} relatedId={owner.id} relatedName={owner.name} />}
      >
        {open.length ? (
          <ul>
            {open.map((a) => (
              <ActivityItem key={a.id} a={a} showRelated={related.length > 1} />
            ))}
          </ul>
        ) : (
          <EmptyState title="Nada pendiente">Registra la próxima llamada, reunión o tarea.</EmptyState>
        )}
      </Panel>
      <Panel id="act-closed" title={`Actividades cerradas (${closed.length})`}>
        {closed.length ? (
          <ul>
            {closed.map((a) => (
              <ActivityItem key={a.id} a={a} showRelated={related.length > 1} />
            ))}
          </ul>
        ) : (
          <p className="text-muted">Aún no hay actividades terminadas.</p>
        )}
      </Panel>
    </>
  );
}

export async function NotesPanel({ related, owner }: { related: RelatedRef[]; owner: RelatedRef }) {
  const notes = await listNotes(related);
  return (
    <Panel id="notes" title={`Notas (${notes.length})`}>
      <NoteForm relatedType={owner.type} relatedId={owner.id} />
      {notes.length ? (
        <ul className="mt-4 space-y-3">
          {notes.map((n) => (
            <li key={n.id} className="rounded-md bg-canvas p-3">
              <p className="whitespace-pre-wrap break-words">{n.body}</p>
              <p className="mt-1 text-xs text-muted">
                {n.authorName} · {formatDateTime(n.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
    </Panel>
  );
}
