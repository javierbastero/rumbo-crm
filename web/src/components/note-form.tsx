"use client";

import { addNoteAction } from "@/lib/actions";
import type { RelatedType } from "@/lib/types";
import { ActionForm, Submit, TextAreaField } from "./form";

export function NoteForm({ relatedType, relatedId }: { relatedType: RelatedType; relatedId: string }) {
  return (
    <ActionForm action={addNoteAction} resetOnDone className="space-y-2">
      <input type="hidden" name="relatedType" value={relatedType} />
      <input type="hidden" name="relatedId" value={relatedId} />
      <TextAreaField name="body" label="Nueva nota" rows={3} id="nueva-nota" />
      <div className="flex justify-end">
        <Submit variant="secondary">Añadir nota</Submit>
      </div>
    </ActionForm>
  );
}
