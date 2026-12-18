"use server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { document, project } from "@/db/schema";
import { db } from "@/db";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

const createDocumentSchema = z.object({
  projectId: z.uuid(),
  title: z.string().trim().min(1, "Title is required").max(150),
  content: z.string().min(1, "Content is required"),
});

const deleteDocumentSchema = z.object({
  id: z.uuid(),
  projectId: z.uuid(),
});

const updateDocumentSchema = z.object({
  id: z.uuid(),
  projectId: z.uuid(),
  title: z.string().trim().min(1, "Title is required").max(150),
  content: z.string().min(1, "Content is required"),
  status: z.enum(["draft", "review", "approved"]),
});
export async function createDocument(formData: FormData) {
  //Step 1 : Check Session
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Invalid Session");
  }

  //step2 : Validate Payload

  const parsedData = createDocumentSchema.safeParse({
    projectId: formData.get("projectId"),
    title: formData.get("title"),
    content: formData.get("content") || "",
  });

  if (!parsedData.success) {
    console.log("Invalid payload", parsedData.error.issues[0].message);
    throw new Error("Invalid payload");
  }

  // step3 : Check the queried project and check it belongs to the session user

  const [check] = await db
    .select({ id: project.id })
    .from(project)
    .where(
      and(
        eq(project.userId, session.user.id),
        eq(project.id, parsedData.data.projectId),
      ),
    );
  if (!check) {
    throw new Error("Project not owned by signed in user");
  }

  // step 4 : Create entry in DB

  try {
    await db.insert(document).values({
      projectId: parsedData.data.projectId,
      title: parsedData.data.title,
      content: parsedData.data.content,
      userId: session.user.id,
    });
  } catch (err) {
    console.log("error", err);
    throw new Error("Unable to create document");
  }

  revalidatePath(`/projects/${parsedData.data.projectId}`);
}

export async function deleteDocument(formData: FormData) {
  // Step1: Check Active Session

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Invalid session");
  }

  // Step2: Validate payload

  const parsedPayload = deleteDocumentSchema.safeParse({
    id: formData.get("id"),
    projectId: formData.get("projectId"),
  });

  if (!parsedPayload.success) {
    console.log("invalid payload", parsedPayload.error.issues[0]);
    throw new Error("Invalid Payload");
  }

  //Step 3: Delete the document from project

  try {
    await db
      .delete(document)
      .where(
        and(
          eq(document.projectId, parsedPayload.data.projectId),
          eq(document.id, parsedPayload.data.id),
          eq(document.userId, session.user.id),
        ),
      );
  } catch (error) {
    console.log("Neon Db error", error);
    throw new Error("Error deleting the document");
  }

  revalidatePath(`/projects/${parsedPayload.data.projectId}`);
}

export async function updateDocument(formData: FormData) {
  //Step1: Validate user
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new Error("Invalid session");
  }

  // Step2: Validate payload

  const parsedPayload = updateDocumentSchema.safeParse({
    id: formData.get("id"),
    projectId: formData.get("projectId"),
    title: formData.get("title"),
    content: formData.get("content") || "",
    status: formData.get("status"),
  });

  if (!parsedPayload.success) {
    throw new Error("Invalid Payload");
  }

  // Step 3 :: Update document

  try {
    await db
      .update(document)
      .set({
        title: parsedPayload.data.title,
        content: parsedPayload.data.content,
        updatedAt: new Date(),
        status: parsedPayload.data.status,
      })
      .where(
        and(
          eq(document.id, parsedPayload.data.id),
          eq(document.projectId, parsedPayload.data.projectId),
          eq(document.userId, session.user.id),
        ),
      );
  } catch (err) {
    console.log("error", err);
    throw new Error("DB error");
  }

  revalidatePath(`/projects/${parsedPayload.data.projectId}`);
}
