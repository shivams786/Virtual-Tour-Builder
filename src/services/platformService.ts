import { apiRequest, Paginated } from "@/api/client";

export type OrganizationRole = "owner" | "admin" | "editor" | "viewer";
export type NotificationKind = "info" | "success" | "warning";

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  owner_email: string;
  plan: "free" | "team" | "enterprise";
  status: "active" | "suspended";
  billing_email: string;
  member_count: number;
  tour_count: number;
  my_role: OrganizationRole | "admin" | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityEvent {
  id: string;
  actor_email: string | null;
  organization_name: string | null;
  tour_title: string | null;
  verb: string;
  message: string;
  target_type: string;
  target_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_email: string | null;
  organization_name: string | null;
  tour_title: string | null;
  action: string;
  target_type: string;
  target_id: string;
  metadata: Record<string, unknown>;
  request_id: string;
  created_at: string;
}

export interface Notification {
  id: string;
  organization_name: string | null;
  kind: NotificationKind;
  title: string;
  body: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface AnalyticsSummary {
  tour_count: number;
  published_tour_count: number;
  draft_tour_count: number;
  scene_count: number;
  hotspot_count: number;
  organization_count: number;
  unread_notification_count: number;
  top_categories: Array<{ category: string; total: number }>;
  member_role_counts: Partial<Record<OrganizationRole, number>>;
  recent_activity: ActivityEvent[];
}

export async function listOrganizations() {
  return apiRequest<Paginated<OrganizationSummary>>("/v1/organizations/", { auth: true });
}

export async function fetchAnalyticsSummary() {
  return apiRequest<AnalyticsSummary>("/v1/analytics/summary/", { auth: true });
}

export async function listNotifications() {
  return apiRequest<Paginated<Notification>>("/v1/notifications/", { auth: true });
}

export async function markNotificationRead(id: string) {
  return apiRequest<Notification>(`/v1/notifications/${id}/mark_read/`, {
    auth: true,
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function listAuditLogs() {
  return apiRequest<Paginated<AuditLog>>("/v1/audit-logs/", { auth: true });
}
