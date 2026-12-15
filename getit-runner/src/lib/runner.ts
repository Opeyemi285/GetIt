import { api } from "./api";

export type RunnerStatus =
  | "incomplete"
  | "submitted"
  | "under_review"
  | "needs_changes"
  | "approved"
  | "rejected"
  | "suspended";

export type RunnerMe = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  is_verified: boolean;
  profile: {
    status: RunnerStatus;
    review_note: string | null;
    phone: string | null;
    phone_verified: boolean;
    zone_id: string | null;
    zone_name: string | null;
  };
};

export const fetchMe = () => api<RunnerMe>("/runner/me");

export function routeForStatus(s: RunnerStatus): string {
  if (s === "incomplete" || s === "needs_changes") return "/verify";
  if (s === "approved") return "/home";
  return "/review";
}

export type Zone = { id: string; name: string };

export const fetchZones = () => api<Zone[]>("/runner/zones");

export const saveRunnerProfile = (phone: string, zone_id: string) =>
  api<{ phone: string; zone_id: string }>("/runner/profile", {
    method: "PUT",
    body: JSON.stringify({ phone, zone_id }),
  });