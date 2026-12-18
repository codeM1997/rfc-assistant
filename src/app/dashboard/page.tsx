import { auth } from "@/lib/auth";
import { db } from "@/db";
import { project } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { createProject, deleteProject } from "./actions";
import Link from "next/link";

export const instant = false;

export default async function DashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/sign-in");
  }

  // Fetch only this user's projects, newest first
  const projects = await db
    .select()
    .from(project)
    .where(eq(project.userId, session.user.id))
    .orderBy(desc(project.createdAt));

  return (
    <main className="mx-auto max-w-2xl p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Welcome, {session.user.name}</h1>
          <p className="text-sm text-gray-500">{session.user.email}</p>
        </div>
        <SignOutButton />
      </div>

      {/* Create Project Form (calls Server Action directly) */}
      <form action={createProject} className="space-y-3 rounded-lg border p-4">
        <h2 className="font-semibold">New Project</h2>
        <input
          name="name"
          type="text"
          placeholder="Project name (e.g. Payments v2)"
          required
          className="w-full rounded border p-2 text-sm"
        />
        <textarea
          name="description"
          placeholder="Short description (optional)"
          rows={2}
          className="w-full rounded border p-2 text-sm"
        />
        <button type="submit" className="rounded bg-black px-4 py-2 text-sm text-white">
          Create Project
        </button>
      </form>

      {/* Project List */}
      <section className="space-y-3">
        <h2 className="font-semibold">Your Projects ({projects.length})</h2>
        {projects.length === 0 ? (
          <p className="text-sm text-gray-500">No projects yet. Create one above.</p>
        ) : (
          <ul className="space-y-2">
            {projects.map((p) => (
              <li key={p.id} className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <Link href={`/projects/${p.id}`} className="font-medium hover:underline">
                    {p.name}
                  </Link>
                  {p.description && (
                    <p className="mt-1 text-sm text-gray-600">{p.description}</p>
                  )}
                </div>


                <form action={deleteProject}>
                  <input type="hidden" name="projectId" value={p.id} />
                  <button
                    type="submit"
                    className="rounded border border-red-200 px-3 py-1 text-sm text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}