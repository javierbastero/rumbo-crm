// Barra de etapas de la ficha. Cada etapa es un botón de formulario: funciona
// con teclado y sin JavaScript. "Perdida" va aparte porque pide motivo.
import { moveDealAction } from "@/lib/actions";
import { lostReasons } from "@/lib/rules";
import type { Stage } from "@/lib/types";
import { buttonClass, inputClass } from "./ui";

export function StageBar({ dealId, stages, currentId }: { dealId: string; stages: Stage[]; currentId: string }) {
  const current = stages.find((s) => s.id === currentId);
  const lost = stages.find((s) => s.category === "lost");
  const steps = stages.filter((s) => s.category !== "lost");
  const isLost = current?.category === "lost";

  return (
    <div className="space-y-3">
      <ol className="flex flex-wrap gap-1" aria-label="Etapas">
        {steps.map((s) => {
          const passed = !isLost && current !== undefined && s.position < current.position;
          const active = s.id === currentId;
          const cls = active
            ? s.category === "won"
              ? "bg-success text-on-accent"
              : "bg-accent text-on-accent"
            : passed
              ? "bg-accent-soft text-accent-strong hover:bg-surface-2"
              : "bg-surface-2 text-text hover:bg-accent-soft";
          return (
            <li key={s.id} className="min-w-28 flex-1">
              <form action={moveDealAction}>
                <input type="hidden" name="dealId" value={dealId} />
                <input type="hidden" name="stageId" value={s.id} />
                <button
                  aria-current={active ? "step" : undefined}
                  disabled={active}
                  className={`w-full rounded-md px-2 py-2 text-sm font-semibold disabled:cursor-default ${cls}`}
                >
                  {s.name}
                  <span className="block text-xs font-normal opacity-90">{s.probability} %</span>
                </button>
              </form>
            </li>
          );
        })}
      </ol>
      {lost ? (
        isLost ? null : (
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-danger">Marcar como perdida…</summary>
            <form action={moveDealAction} className="mt-2 flex flex-wrap items-end gap-2">
              <input type="hidden" name="dealId" value={dealId} />
              <input type="hidden" name="stageId" value={lost.id} />
              <div>
                <label htmlFor="lost-reason-bar" className="mb-1 block text-sm font-semibold">
                  Motivo
                </label>
                <select id="lost-reason-bar" name="lostReason" className={`${inputClass} h-[34px] w-56`}>
                  {lostReasons.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </div>
              <button className={buttonClass("danger")}>Marcar como perdida</button>
            </form>
          </details>
        )
      ) : null}
    </div>
  );
}
