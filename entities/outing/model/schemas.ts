import { z } from "zod";

export const ReplyLanguageSchema = z.enum([
  "darija_arabic",
  "darija_latin",
  "fr",
  "en",
  "ar",
]);

export const PlaceImageItemSchema = z.object({
  url: z.string().url(),
  attribution: z.string().nullable().default(null),
  placeName: z.string().min(1).optional(),
  city: z.string().min(1).optional(),
});

export const PreferencesSchema = z.object({
  city: z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    countryCode: z.literal("MA"),
    center: z.tuple([z.number(), z.number()]).optional(),
  }),
  group: z.enum(["solo", "couple", "friends", "family"]),
  people: z.number().int().min(1).max(99),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  timeZone: z.literal("Africa/Casablanca"),
  durationMinutes: z.number().int().min(30).max(720),
  budgetPerPersonCentimes: z.number().int().nonnegative(),
  currency: z.literal("MAD"),
  interests: z.array(z.string().min(1)).min(1),
});

export const SourceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  url: z.string().url(),
  domain: z.string().min(1),
  retrievedAt: z.string().min(1),
  provider: z.string().min(1),
});

export const EstimateSchema = z.object({
  minCentimes: z.number().int().nonnegative().nullable(),
  maxCentimes: z.number().int().nonnegative().nullable(),
  basis: z.enum(["per_person", "per_group"]),
  status: z.enum(["verified", "estimated", "unknown"]),
  sourceIds: z.array(z.string()),
});

export const PlaceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  address: z.string().nullable(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  description: z.string(),
  reason: z.string(),
  imageUrl: z.string().url().nullable(),
  imageAttribution: z.string().nullable(),
  images: z.array(PlaceImageItemSchema).default([]),
  openingHours: z.string().nullable(),
  checkedAt: z.string().nullable(),
  cost: EstimateSchema,
  sourceIds: z.array(z.string()),
});

export const StopSchema = z.object({
  id: z.string().min(1),
  placeId: z.string().min(1),
  startsAt: z.string().min(1),
  endsAt: z.string().min(1),
  travelFromPreviousMinutes: z.number().int().nonnegative().nullable(),
});

export const PlanSchema = z.object({
  id: z.string().min(1),
  revision: z.number().int().nonnegative(),
  preferences: PreferencesSchema,
  places: z.array(PlaceSchema),
  stops: z.array(StopSchema),
  sources: z.array(SourceSchema),
  transport: z.array(EstimateSchema),
  budget: z.object({
    minGroupCentimes: z.number().int().nonnegative().nullable(),
    maxGroupCentimes: z.number().int().nonnegative().nullable(),
    minPerPersonCentimes: z.number().int().nonnegative().nullable(),
    maxPerPersonCentimes: z.number().int().nonnegative().nullable(),
    status: z.enum(["within_estimate", "over_estimate", "uncertain"]),
  }),
  route: z.object({
    status: z.enum(["verified", "unavailable"]),
    mode: z.enum(["foot-walking", "driving-car"]).nullable().default(null),
    geometry: z.unknown().nullable(),
    distanceMeters: z.number().nonnegative().nullable(),
    durationSeconds: z.number().nonnegative().nullable(),
  }),
  mode: z.enum(["live", "fixture"]).default("live"),
  warnings: z.array(z.string()),
  generatedAt: z.string().min(1),
});

export type ReplyLanguage = z.infer<typeof ReplyLanguageSchema>;
export type PlaceImageItem = z.infer<typeof PlaceImageItemSchema>;
export type Preferences = z.infer<typeof PreferencesSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type Estimate = z.infer<typeof EstimateSchema>;
export type Place = z.infer<typeof PlaceSchema>;
export type Stop = z.infer<typeof StopSchema>;
export type Plan = z.infer<typeof PlanSchema>;
