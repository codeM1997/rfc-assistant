import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export const project = pgTable("project", {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text('name').notNull(),
    description: text('description'),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull()

})

export const document = pgTable("document", {
    id: uuid('id').defaultRandom().primaryKey(),
    title: text('title').notNull(),
    content: text('content').notNull().default(''),
    status: text('status').notNull().default('draft'),
    projectId: uuid('project_id').notNull().references(() => project.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull()


})

export const chat = pgTable('chat', {
    id: uuid('id').defaultRandom().primaryKey(),
    title: text('title').notNull().default('New Chat'),
    projectId: uuid('project_id').notNull().references(() => project.id, { onDelete: 'cascade' }),
    userId:text('user_id').notNull().references(()=> user.id, {onDelete:'cascade'}),
    createdAt:timestamp('created_at').defaultNow().notNull()

})

export const message = pgTable('message', {
    id: uuid('id').defaultRandom().primaryKey(),
    chatId: uuid('chat_id').notNull().references(() => chat.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    content: text('content').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

