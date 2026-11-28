import type { LeadStatus } from "@/lib/types";
import type { Tone } from "./ui";

export const leadStatusTone: Record<LeadStatus, Tone> = {
  new: "info",
  contacted: "accent",
  qualified: "success",
  unqualified: "neutral",
  converted: "neutral",
};
