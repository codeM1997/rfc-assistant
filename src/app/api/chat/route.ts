import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { db } from "@/db";
import { chat, message, document } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { google } from "@ai-sdk/google";
export const maxDuration = 30;

export async function POST(req: Request) {
  // Step 1: Check for valid session
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // STep2: Parse request body
  const {
    messages,
    projectId,
    chatId,
  }: {
    messages: UIMessage[];
    projectId: string;
    chatId: string;
  } = await req.json();

  if (
    !projectId ||
    !chatId ||
    !Array.isArray(messages) ||
    messages.length === 0
  ) {
    return Response.json(
      {
        error: "Invalid request payload",
      },
      {
        status: 400,
      },
    );
  }

  // Step 3 : Verify the user owns both the project and the chat

  const chatCheck = await db
    .select({
      id: chat.id,
    })
    .from(chat)
    .where(
      and(
        eq(chat.userId, session.user.id),
        eq(chat.projectId, projectId),
        eq(chat.id, chatId),
      ),
    );

  if (!chatCheck[0]) {
    return Response.json(
      {
        error: "Chat not found",
      },
      {
        status: 404,
      },
    );
  }

  // Step 4 : extract the latest user message and save it to neon db before streaming

  const lastMessage = messages[messages.length - 1];
  const userText =
    lastMessage.parts
      ?.filter((p) => p.type === "text")
      .map((p) => p.text)
      .join("") ?? "";

  if (lastMessage.role === "user" && userText.trim()) {
    await db.insert(message).values({
      chatId,
      role: "user",
      content: userText,
    });
  }

  // Step 5 : Add Documents Context

  const documents = await db
    .select({
      title: document.title,
      status: document.status,
      content: document.content,
    })
    .from(document)
    .where(
      and(
        eq(document.projectId, projectId),
        eq(document.userId, session.user.id),
      ),
    );

  const rfcContext =
    documents.length > 0
      ? documents
          .map(
            (d) => `### ${d.title} [${d.status.toUpperCase()}]\n${d.content}`,
          )
          .join("\n\n---\n\n")
      : "No RFC documents have been created in this project yet.";

  // Step6: Get response from Gemini and save the reply in DB when stream finshes
  const result = streamText({
    model: google("gemini-2.5-flash"),
    system: `You are an expert technical RFC assistant. Answer questions, review architecture, and suggest improvements based on the project's RFC documents below.\n\n${rfcContext}`,
    messages: await convertToModelMessages(messages),
    onFinish: async ({ text }) => {
      if (text.trim()) {
        await db.insert(message).values({
          chatId,
          role: "assistant",
          content: text,
        });
      }
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
