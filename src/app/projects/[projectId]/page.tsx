import { auth } from "@/lib/auth";
import { db } from "@/db";
import { project, document } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createDocument } from "./actions";

export const instant = false;

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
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

  return (
    <main className="mx-auto max-w-2xl p-8 space-y-8">
      <div>
        <Link href="/dashboard" className="text-sm text-gray-500 hover:underline">
          ← Back to Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-bold">{currentProject.name}</h1>
        {currentProject.description && (
          <p className="text-sm text-gray-600">{currentProject.description}</p>
        )}
      </div>

      {/* Create Document / RFC Form */}
      <form action={createDocument} className="space-y-3 rounded-lg border p-4">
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
        <button type="submit" className="rounded bg-black px-4 py-2 text-sm text-white">
          Create Document
        </button>
      </form>

      {/* Document List */}
      <section className="space-y-3">
        <h2 className="font-semibold">Documents ({documents.length})</h2>
        {documents.length === 0 ? (
          <p className="text-sm text-gray-500">No documents yet. Create one above.</p>
        ) : (
          <ul className="space-y-3">
            {documents.map((doc) => (
              <li key={doc.id} className="rounded-lg border p-4 space-y-1">
                <h3 className="font-medium">{doc.title}</h3>
                <p className="whitespace-pre-wrap text-sm text-gray-600">{doc.content}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}