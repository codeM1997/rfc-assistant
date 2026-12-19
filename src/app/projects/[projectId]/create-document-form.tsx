"use client";

import { useActionState } from "react";
import { createDocument, type DocumentActionState } from "./actions"; // adjust path if needed

const initialState: DocumentActionState = {};

export function CreateDocumentForm({ projectId }: { projectId: string }) {
  const [state, formAction, isPending] = useActionState(
    createDocument,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-3 rounded-lg border p-4">
      <h2 className="font-semibold">Add New RFC</h2>

      <input type="hidden" name="projectId" value={projectId} />

      <input
        name="title"
        defaultValue={state.values?.title ?? ""}
        placeholder="RFC-003: Caching Strategy"
        className="w-full rounded border p-2 text-sm"
      />

      <textarea
        name="content"
        rows={4}
        defaultValue={state.values?.content ?? ""}
        placeholder="Write your RFC proposal..."
        className="w-full rounded border p-2 text-sm"
      />

      {state.error && (
        <p className="text-sm text-red-600">{state.error}</p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {isPending ? "Creating..." : "Create RFC"}
      </button>
    </form>
  );
}