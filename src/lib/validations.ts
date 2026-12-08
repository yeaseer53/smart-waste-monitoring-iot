import { z } from "zod";
import type { SelectedLocation } from "@/components/auth/LocationPickerMap";

export const registrationSetupSchema = z.object({
  accountType: z.enum(["moderator", "admin"], {
    message: "Please select an account type.",
  }),
  location: z.custom<SelectedLocation | null>(
    (val) =>
      val !== null &&
      typeof val === "object" &&
      typeof (val as SelectedLocation).lat === "number" &&
      typeof (val as SelectedLocation).lng === "number" &&
      typeof (val as SelectedLocation).address === "string",
    { message: "Please select your location on the map." }
  ),
});

export type RegistrationSetupValues = z.infer<typeof registrationSetupSchema>;

export const REPORT_CATEGORIES = [
  "Dustbin is Overflowing (Full)",
  "Foul / Severe Odor",
  "Damaged or Broken Bin Lid",
  "Littering Around the Bin Area",
  "Sensor Damaged or Offline",
] as const;

export const citizenReportSchema = z.object({
  dustbinId: z
    .string()
    .trim()
    .min(3, "Dustbin ID must be at least 3 characters (e.g. BIN-DHK-104).")
    .max(40, "Dustbin ID is too long."),
  problemCategory: z
    .string()
    .min(1, "Please select a problem category."),
});

export type CitizenReportValues = z.infer<typeof citizenReportSchema>;

export const INSTITUTION_TYPES = [
  "University / Campus",
  "City / Municipality",
  "Commercial Zone",
  "Residential Area",
] as const;

export const createInstitutionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Institution / City name must be at least 2 characters.")
    .max(80, "Name is too long."),
  type: z.enum(INSTITUTION_TYPES, {
    message: "Please select an institution type.",
  }),
  adminEmail: z.string().optional(),
  location: z.custom<SelectedLocation | null>(
    (val) =>
      val !== null &&
      typeof val === "object" &&
      typeof (val as SelectedLocation).lat === "number" &&
      typeof (val as SelectedLocation).lng === "number" &&
      typeof (val as SelectedLocation).address === "string",
    { message: "Please select the institution/city location on the map." }
  ),
});

export type CreateInstitutionValues = z.infer<typeof createInstitutionSchema>;
