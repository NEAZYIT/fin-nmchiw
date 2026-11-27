import { z } from "zod";

export const MAX_OUTING_HISTORY = 16;
export const MAX_OUTING_MESSAGE_LENGTH = 1800;

export const OutingConversationSchema = z.object({
  history: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(MAX_OUTING_MESSAGE_LENGTH),
  })).max(MAX_OUTING_HISTORY).default([]),
  notes: z.array(z.string().trim().min(1).max(240)).max(8).default([]),
});

export type OutingConversation = z.infer<typeof OutingConversationSchema>;
