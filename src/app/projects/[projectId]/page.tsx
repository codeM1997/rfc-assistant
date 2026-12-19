import { auth } from "@/lib/auth";
import { db } from "@/db";
import { project, document, chat, message } from "@/db/schema";
import { and, desc, eq, asc } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createDocument, deleteDocument, updateDocument } from "./actions";
import type { UIMessage } from "ai";
import { ChatPanel } from "./chat-panel";
import { CreateDocumentForm } from "./create-document-form";
import { MarkdownRenderer } from "@/components/markdown-renderer";
export const instant = false;

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  // Uncomment to test error page.tsx
  // throw new Error("Simulated DB outage");
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/sign-in");
  }

  const { projectId } = await params;

  // Fetch project only if it belongs to the logged-in user
  const [currentProject] = await db
    .select()
    .from(project)
    .where(and(eq(project.id, projectId), eq(project.userId, session.user.id)));

  if (!currentProject) {
    notFound();
  }

  // Fetch all documents/RFCs for this project
  const documents = await db
    .select()
    .from(document)
    .where(eq(document.projectId, projectId))
    .orderBy(desc(document.createdAt));

  // Get the latest chat for this project, or create one automatically
  let [currentChat] = await db
    .select()
    .from(chat)
    .where(and(eq(chat.projectId, projectId), eq(chat.userId, session.user.id)))
    .orderBy(desc(chat.createdAt))
    .limit(1);

  if (!currentChat) {
    [currentChat] = await db
      .insert(chat)
      .values({
        projectId: currentProject.id,
        userId: session.user.id,
        title: `${currentProject.name} Chat`,
      })
      .returning();
  }

  // Load saved messages and convert them to UIMessage format
  const savedMessages = await db
    .select()
    .from(message)
    .where(eq(message.chatId, currentChat.id))
    .orderBy(asc(message.createdAt));

  const initialMessages: UIMessage[] = savedMessages.map((m) => ({
    id: m.id,
    role: m.role as "user" | "assistant",
    parts: [{ type: "text", text: m.content }],
  }));
  return (
    <main className="mx-auto max-w-2xl p-8 space-y-8">
      <div>
        <Link
          href="/dashboard"
          className="text-sm text-gray-500 hover:underline"
        >
          ← Back to Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold">{currentProject.name}</h1>
        {currentProject.description && (
          <p className="text-sm text-gray-600">{currentProject.description}</p>
        )}
      </div>

      {/* Create Document / RFC Form */}
      {/* <form action={createDocument} className="space-y-3 rounded-lg border p-4">
        <h2 className="font-semibold">New Document / RFC</h2>
        <input type="hidden" name="projectId" value={currentProject.id} />
        <input
          name="title"
          type="text"
          placeholder="RFC Title (e.g. Auth Architecture)"
          required
          className="w-full rounded border p-2 text-sm"
        />
        <textarea
          name="content"
          placeholder="Write your RFC content here..."
          rows={5}
          required
          className="w-full rounded border p-2 text-sm"
        />
        <button
          type="submit"
          className="rounded bg-black px-4 py-2 text-sm text-white"
        >
          Create Document
        </button>
      </form> */}

      <CreateDocumentForm projectId={currentProject.id} />

      {/* Document List */}
      <section className="space-y-3">
        <h2 className="font-semibold">Documents ({documents.length})</h2>
        {documents.length === 0 ? (
          <p className="text-sm text-gray-500">
            No documents yet. Create one above.
          </p>
        ) : (
          <ul className="space-y-3">
            {documents.map((doc) => (
              <li key={doc.id} className="rounded-lg border p-4 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{doc.title}</h3>
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-xs uppercase text-gray-600">
                        {doc.status}
                      </span>
                    </div>
                    <div className="mt-2 text-gray-700">
                      <MarkdownRenderer content={doc.content} />
                    </div>
                  </div>

                  <form action={deleteDocument}>
                    <input type="hidden" name="id" value={doc.id} />
                    <input
                      type="hidden"
                      name="projectId"
                      value={currentProject.id}
                    />
                    <button
                      type="submit"
                      className="rounded border border-red-200 px-3 py-1 text-sm text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </form>
                </div>

                <details className="text-sm">
                  <summary className="cursor-pointer text-gray-500 hover:text-black">
                    Edit document
                  </summary>
                  <form
                    action={updateDocument}
                    className="mt-3 space-y-2 border-t pt-3"
                  >
                    <input type="hidden" name="id" value={doc.id} />
                    <input
                      type="hidden"
                      name="projectId"
                      value={currentProject.id}
                    />
                    <input
                      name="title"
                      defaultValue={doc.title}
                      required
                      className="w-full rounded border p-2 text-sm"
                    />
                    <select
                      name="status"
                      defaultValue={doc.status}
                      className="rounded border p-2 text-sm"
                    >
                      <option value="draft">Draft</option>
                      <option value="review">Review</option>
                      <option value="approved">Approved</option>
                    </select>
                    <textarea
                      name="content"
                      defaultValue={doc.content}
                      rows={4}
                      required
                      className="w-full rounded border p-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded bg-black px-3 py-1.5 text-sm text-white"
                    >
                      Save Changes
                    </button>
                  </form>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Chat Panel */}
      <ChatPanel
        projectId={currentProject.id}
        chatId={currentChat.id}
        initialMessages={initialMessages}
      />
    </main>
  );
}
