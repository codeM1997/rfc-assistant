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

export type DocumentActionState = {
  error?: string;
  success?: boolean;
  values?: {
    title: string;
    content: string;
  };
};

export async function createDocument(
  _prevState: DocumentActionState,
  formData: FormData,
): Promise<DocumentActionState> {
  //Step 1 : Check Session
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return {
      error: "Unauthorised Access",
    };
  }

  //step2 : Validate Payload
  const rawTitle = String(formData.get("title") ?? "");
  const rawContent = String(formData.get("content") ?? "");
  const parsedData = createDocumentSchema.safeParse({
    projectId: formData.get("projectId"),
    title: rawTitle,
    content: rawContent,
  });

  if (!parsedData.success) {
    console.log("Invalid payload", parsedData.error.issues[0].message);
    return {
      error: parsedData.error.issues[0]?.message ?? "Invalid payload",
      // Return what the user typed so React doesn't wipe the form on error
      values: { title: rawTitle, content: rawContent },
    };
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
    return { error: "Project not found or unauthorized." };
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
    return {
      error: "Unable to create document. Please try again.",
      values: { title: rawTitle, content: rawContent },
    };
  }

  revalidatePath(`/projects/${parsedData.data.projectId}`);
  return { success: true };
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
