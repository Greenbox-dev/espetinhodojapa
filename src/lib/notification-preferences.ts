import { z } from "zod";

export const notificationPreferencesSchema = z.object({
  enabled: z.boolean().default(true),
  app_channel: z.boolean().default(true),
  orders_frequency: z.enum(["all", "important", "daily"]).default("all"),
  order_confirmed: z.boolean().default(true),
  order_preparation: z.boolean().default(true),
  order_sent: z.boolean().default(true),
  order_delivered: z.boolean().default(true),
  achievements_scope: z.enum(["all", "special"]).default("all"),
  level_up: z.boolean().default(true),
  mission_completed: z.boolean().default(true),
  achievements_frequency: z.enum(["immediate", "daily"]).default("immediate"),
  shop_gifts: z.boolean().default(true),
  shop_rewards: z.boolean().default(true),
  shop_specials: z.boolean().default(true),
  shop_news: z.boolean().default(true),
  shop_frequency: z.enum(["immediate", "weekly"]).default("immediate"),
  activity_digest: z.enum(["off", "daily", "weekly"]).default("off"),
  receive_window: z.boolean().default(false),
  receive_start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default("08:00"),
  receive_end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default("22:00"),
  silent: z.boolean().default(false),
  silent_start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default("22:00"),
  silent_end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default("08:00"),
  timezone: z.string().max(100).refine((value) => { try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; } catch { return false; } }).default("America/Sao_Paulo"),
  language: z.enum(["pt-br", "en-us", "es-es"]).default("pt-br"),
}).superRefine((prefs, ctx) => {
  const hasReceivingMinute = Array.from({ length: 1440 }, (_, minute) => {
    const time = `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
    return (!prefs.receive_window || isWithinHours(time, prefs.receive_start, prefs.receive_end)) && (!prefs.silent || !isWithinHours(time, prefs.silent_start, prefs.silent_end));
  }).some(Boolean);
  if (!hasReceivingMinute) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["silent_end"], message: "No receiving period available" });
});
export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;
export const defaultNotificationPreferences = notificationPreferencesSchema.parse({});

export function isWithinHours(time: string, start: string, end: string): boolean {
  return start === end || (start < end ? time >= start && time < end : time >= start || time < end);
}
