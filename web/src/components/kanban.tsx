"use client";

import Link from "next/link";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { moveDealAction } from "@/lib/actions";
import { columnTotals, formatDate, formatMoney, lostReasons } from "@/lib/rules";
import type { Deal, Stage } from "@/lib/types";
import { buttonClass, inputClass } from "./ui";

export type KanbanDeal = Pick<Deal, "id" | "name" | "amountCents" | "closingDate" | "stageId"> & {
  accountName: string;
  ownerName: string;
};

export function Kanban({ stages, deals }: { stages: Stage[]; deals: KanbanDeal[] }) {
  const [optimistic, moveLocal] = useOptimistic(deals, (state, move: { id: string; stageId: string }) =>
    state.map((d) => (d.id === move.id ? { ...d, stageId: move.stageId } : d)),
  );
  const [, startTransition] = useTransition();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [pendingLost, setPendingLost] = useState<{ id: string; stageId: string } | null>(null);
  const [announce, setAnnounce] = useState("");
  const lostDialog = useRef<HTMLDialogElement>(null);

  function move(id: string, stageId: string, lostReason = "") {
    const deal = optimistic.find((d) => d.id === id);
    const stage = stages.find((s) => s.id === stageId);
    if (!deal || !stage || deal.stageId === stageId) return;
    startTransition(async () => {
      moveLocal({ id, stageId });
      const fd = new FormData();
      fd.set("dealId", id);
      fd.set("stageId", stageId);
      fd.set("lostReason", lostReason);
      await moveDealAction(fd);
    });
    setAnnounce(`«${deal.name}» movida a ${stage.name}.`);
  }

  function drop(stageId: string, dealId: string) {
    setOver(null);
    setDragging(null);
    const stage = stages.find((s) => s.id === stageId);
    if (stage?.category === "lost") {
      setPendingLost({ id: dealId, stageId });
      lostDialog.current?.showModal();
    } else {
      move(dealId, stageId);
    }
  }

  return (
    <>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
      <div className="relative flex gap-3 overflow-x-auto pb-4">
        {stages.map((stage) => {
          const cards = optimistic.filter((d) => d.stageId === stage.id);
          const totals = columnTotals(optimistic, stage);
          const isOver = over === stage.id && dragging !== null;
          return (
            <section
              key={stage.id}
              aria-labelledby={`col-${stage.id}`}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                setOver(stage.id);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                if (id) drop(stage.id, id);
              }}
              className={`flex w-[280px] shrink-0 flex-col rounded-lg border-2 bg-surface-2 ${
                isOver ? "border-dashed border-accent" : "border-transparent"
              }`}
            >
              <header className="border-b border-border px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 id={`col-${stage.id}`} className="font-semibold">
                    {stage.name}
                  </h2>
                  <span className="rounded-full bg-bg px-2 text-xs font-semibold text-muted">{totals.count}</span>
                </div>
                <p className="mt-0.5 text-sm text-muted">
                  <span className="font-semibold text-text">{formatMoney(totals.amountCents)}</span>
                  {stage.category === "open" ? ` · ponderado ${formatMoney(totals.weightedCents)}` : ""}
                  <span className="sr-only">, probabilidad {stage.probability} %</span>
                </p>
              </header>
              <ul className="flex min-h-24 flex-1 flex-col gap-2 p-2">
                {cards.length === 0 ? (
                  <li className="px-2 py-6 text-center text-sm text-muted">Sin oportunidades</li>
                ) : null}
                {cards.map((d) => (
                  <li
                    key={d.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", d.id);
                      e.dataTransfer.effectAllowed = "move";
                      setDragging(d.id);
                    }}
                    onDragEnd={() => {
                      setDragging(null);
                      setOver(null);
                    }}
                    data-deal={d.id}
                    className={`cursor-grab rounded-md border border-border bg-surface p-3 shadow-card active:cursor-grabbing ${
                      dragging === d.id ? "opacity-50" : ""
                    }`}
                  >
                    <Link href={`/oportunidades/${d.id}`} className="font-semibold break-words text-accent hover:underline">
                      {d.name}
                    </Link>
                    {d.accountName ? <p className="text-sm text-muted">{d.accountName}</p> : null}
                    <p className="mt-2 flex items-center justify-between text-sm">
                      <span className="font-semibold">{formatMoney(d.amountCents)}</span>
                      <span className="text-muted">{formatDate(d.closingDate)}</span>
                    </p>
                    <form
                      className="mt-2 flex gap-1"
                      action={(fd) => {
                        const target = String(fd.get("stageId"));
                        const stage = stages.find((s) => s.id === target);
                        if (stage?.category === "lost") {
                          setPendingLost({ id: d.id, stageId: target });
                          lostDialog.current?.showModal();
                        } else move(d.id, target);
                      }}
                    >
                      <label htmlFor={`mv-${d.id}`} className="sr-only">
                        Mover «{d.name}» a
                      </label>
                      <select
                        id={`mv-${d.id}`}
                        name="stageId"
                        defaultValue={d.stageId}
                        key={d.stageId}
                        className={`${inputClass} h-7 flex-1 text-sm`}
                      >
                        {stages.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                      <button className={buttonClass("secondary", "sm")}>Mover</button>
                    </form>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <dialog
        ref={lostDialog}
        aria-labelledby="lost-t"
        onClose={() => setPendingLost(null)}
        className="m-auto w-[min(420px,calc(100vw-2rem))] rounded-lg border border-border bg-surface p-5 text-text shadow-pop"
      >
        <form
          method="dialog"
          onSubmit={(e) => {
            const fd = new FormData(e.currentTarget);
            if (pendingLost && (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "ok") {
              move(pendingLost.id, pendingLost.stageId, String(fd.get("reason") ?? ""));
            }
          }}
          className="space-y-4"
        >
          <h2 id="lost-t" className="text-md font-semibold">
            ¿Por qué se perdió?
          </h2>
          <div>
            <label htmlFor="lost-reason" className="mb-1 block text-sm font-semibold">
              Motivo
            </label>
            <select id="lost-reason" name="reason" className={`${inputClass} h-[34px]`} defaultValue={lostReasons[0]}>
              {lostReasons.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button value="cancel" className={buttonClass("secondary")}>
              Cancelar
            </button>
            <button value="ok" className={buttonClass("danger")}>
              Marcar como perdida
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
