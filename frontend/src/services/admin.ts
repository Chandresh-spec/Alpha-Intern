import { apiRequest } from "@/lib/api-client";
import type {
  AdminStatisticsResponse,
  AuditLogItem,
  LearningSheetSummary,
  PaymentOrderItem,
  PublicationStatus,
  ResourceItem,
  RoadmapSummary,
  SubjectItem,
  TopicItem,
  UserProfile,
  UserRole,
  AccountStatus,
} from "@/types/api";

export const adminService = {
  getStatistics: () => apiRequest<AdminStatisticsResponse>("/admin/statistics/"),

  // Subjects
  listSubjects: (params = "") =>
    apiRequest<{ results: SubjectItem[]; count: number }>(`/admin/subjects/${params}`),
  createSubject: (data: Partial<SubjectItem>) =>
    apiRequest<SubjectItem>("/admin/subjects/", { method: "POST", body: JSON.stringify(data) }),
  updateSubject: (id: string, data: Partial<SubjectItem>) =>
    apiRequest<SubjectItem>(`/admin/subjects/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),
  publishSubject: (id: string) =>
    apiRequest<SubjectItem>(`/admin/subjects/${id}/publish/`, { method: "POST" }),
  unpublishSubject: (id: string) =>
    apiRequest<SubjectItem>(`/admin/subjects/${id}/unpublish/`, { method: "POST" }),
  archiveSubject: (id: string) =>
    apiRequest<SubjectItem>(`/admin/subjects/${id}/archive/`, { method: "POST" }),
  reorderSubjects: (ordered_ids: string[]) =>
    apiRequest<{ updated_count: number }>("/admin/subjects/reorder/", {
      method: "POST",
      body: JSON.stringify({ ordered_ids }),
    }),

  // Topics
  listTopics: (params = "") =>
    apiRequest<{
      results: Array<
        TopicItem & {
          problem_count?: number;
          video_count?: number;
          notes_count?: number;
          total_resources?: number;
          updated_at?: string;
        }
      >;
      count: number;
    }>(`/admin/topics/${params}`),
  getTopicsOverview: (subjectId = "") =>
    apiRequest<{
      total_topics: number;
      total_resources: number;
      published_topics: number;
      draft_topics: number;
    }>(`/admin/topics/overview/${subjectId ? `?subject=${subjectId}` : ""}`),
  bulkTopicStatus: (ids: string[], status: PublicationStatus) =>
    apiRequest<{ updated_count: number }>("/admin/topics/bulk-status/", {
      method: "POST",
      body: JSON.stringify({ ids, status }),
    }),
  createTopic: (data: Partial<TopicItem>) =>
    apiRequest<TopicItem>("/admin/topics/", { method: "POST", body: JSON.stringify(data) }),
  updateTopic: (id: string, data: Partial<TopicItem>) =>
    apiRequest<TopicItem>(`/admin/topics/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),
  publishTopic: (id: string) =>
    apiRequest<TopicItem>(`/admin/topics/${id}/publish/`, { method: "POST" }),
  unpublishTopic: (id: string) =>
    apiRequest<TopicItem>(`/admin/topics/${id}/unpublish/`, { method: "POST" }),
  reorderTopics: (ordered_ids: string[]) =>
    apiRequest<{ updated_count: number }>("/admin/topics/reorder/", {
      method: "POST",
      body: JSON.stringify({ ordered_ids }),
    }),

  // Learning Sheets
  listSheets: (params = "") =>
    apiRequest<{ results: LearningSheetSummary[]; count: number }>(`/admin/learning-sheets/${params}`),
  createSheet: (data: Partial<LearningSheetSummary>) =>
    apiRequest<LearningSheetSummary>("/admin/learning-sheets/", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateSheet: (id: string, data: Partial<LearningSheetSummary>) =>
    apiRequest<LearningSheetSummary>(`/admin/learning-sheets/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  publishSheet: (id: string) =>
    apiRequest<LearningSheetSummary>(`/admin/learning-sheets/${id}/publish/`, { method: "POST" }),
  unpublishSheet: (id: string) =>
    apiRequest<LearningSheetSummary>(`/admin/learning-sheets/${id}/unpublish/`, { method: "POST" }),

  // Resources
  listResources: (params = "") =>
    apiRequest<{ results: ResourceItem[]; count: number }>(`/admin/resources/${params}`),
  createResource: (data: Partial<ResourceItem>) =>
    apiRequest<ResourceItem>("/admin/resources/", { method: "POST", body: JSON.stringify(data) }),
  updateResource: (id: string, data: Partial<ResourceItem>) =>
    apiRequest<ResourceItem>(`/admin/resources/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),
  archiveResource: (id: string) =>
    apiRequest<ResourceItem>(`/admin/resources/${id}/`, { method: "DELETE" }),
  bulkResourceStatus: (ids: string[], status: PublicationStatus) =>
    apiRequest<{ updated_count: number }>("/admin/resources/bulk-status/", {
      method: "POST",
      body: JSON.stringify({ ids, status }),
    }),

  // Roadmaps
  listRoadmaps: (params = "") =>
    apiRequest<{ results: RoadmapSummary[]; count: number }>(`/admin/roadmaps/${params}`),
  createRoadmap: (data: Record<string, unknown>) =>
    apiRequest<RoadmapSummary>("/admin/roadmaps/", { method: "POST", body: JSON.stringify(data) }),
  publishRoadmap: (id: string) =>
    apiRequest<RoadmapSummary>(`/admin/roadmaps/${id}/publish/`, { method: "POST" }),
  archiveRoadmap: (id: string) =>
    apiRequest<RoadmapSummary>(`/admin/roadmaps/${id}/archive/`, { method: "POST" }),
  createRoadmapStep: (data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/admin/roadmap-steps/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Users
  listUsers: (params = "") =>
    apiRequest<{ results: UserProfile[]; count: number }>(`/admin/users/${params}`),
  setUserStatus: (id: string, account_status: AccountStatus, reason = "") =>
    apiRequest<UserProfile>(`/admin/users/${id}/status/`, {
      method: "POST",
      body: JSON.stringify({ account_status, reason }),
    }),
  setUserRole: (id: string, role: UserRole, can_publish_content?: boolean) =>
    apiRequest<UserProfile>(`/admin/users/${id}/role/`, {
      method: "POST",
      body: JSON.stringify({ role, can_publish_content }),
    }),
  revokeUserSessions: (id: string) =>
    apiRequest<{ revoked_sessions: number }>(`/admin/users/${id}/revoke-sessions/`, {
      method: "POST",
    }),

  // Audit Logs
  listAuditLogs: (params = "") =>
    apiRequest<{ results: AuditLogItem[]; next: string | null; previous: string | null }>(
      `/admin/audit-logs/${params}`
    ),

  // Payments
  listPayments: (params = "") =>
    apiRequest<{ results: PaymentOrderItem[]; count: number }>(`/admin/payments/${params}`),
};
