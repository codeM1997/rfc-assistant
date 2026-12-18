'use server';

import { auth } from "@/lib/auth";
import { db } from "@/db";
import { project } from "@/db/schema";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { and, eq } from "drizzle-orm";

const createProjectSchema = z.object({
    name: z.string().trim().min(1, "Project name is required").max(100),
    description: z.string().trim().max(500).optional()
})

const checkDeleteProjectSchema = z.object({
    projectId: z.uuid()
})

export async function createProject(formData: FormData) {

    // Step 1: Auth check 

    const session = await auth.api.getSession({
        headers: await headers()
    })
    if (!session) {
        throw new Error("Unauthorized access")
    }

    // Step 2: Validate the payload 

    const parsedData = createProjectSchema.safeParse({
        name: formData.get('name'),
        description: formData.get('description') || undefined
    })

    if (!parsedData.success) {
        throw new Error("Payload Incorrect:" + parsedData.error.issues[0].message);
    }

    // Step 3: Insert into neon database using drizzle

    try {
        await db.insert(project).values({
            name: parsedData.data.name,
            description: parsedData.data.description,
            userId: session.user.id
        })
    } catch (error) {
        console.error("Failed to create project", error);
        throw new Error("Could not create project");
    }


    revalidatePath("/dashboard");
}

export async function deleteProject(formData: FormData) {

    // STEP1: Check for valid session

    const session = await auth.api.getSession({
        headers: await headers(),
    })

    if (!session) {
        throw new Error("Unauthorized access")
    }


    // STEP 2 : Validate payload 

    const parsedPayload = checkDeleteProjectSchema.safeParse({ projectId: formData.get('projectId') });

    if (!parsedPayload.success) {
        throw new Error("Payload Incorrect:" + parsedPayload.error.issues[0].message);
    }


    // Step 3 : find id to delete

    try {
        await db.delete(project).where(and(eq(project.id, parsedPayload.data.projectId), eq(project.userId, session.user.id)));
    } catch (error) {
        console.error("Failed to delete project", error);
        throw new Error("Could not delete project");
    }

    revalidatePath('/dashboard');


}