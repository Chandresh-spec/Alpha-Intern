import { apiRequest } from "@/lib/api-client";
import type {
  BookmarkItem,
  DailyPlanTaskItem,
  GlobalSearchResponse,
  HeatmapResponse,
  LearningSheetDetail,
  OverallProgressData,
  RoadmapDetail,
  RoadmapSummary,
  StudentDashboardResponse,
  SubjectItem,
  SubjectLearningSheetResponse,
  TopicItem,
} from "@/types/api";

export const learningService = {
  getDashboard: () => apiRequest<StudentDashboardResponse>("/dashboard/"),

  search: (q: string) =>
    apiRequest<GlobalSearchResponse>(`/search/?q=${encodeURIComponent(q)}`),

  getSubjects: () => apiRequest<{ results: SubjectItem[] }>("/subjects/"),

  getSubjectTopics: (slug: string) =>
    apiRequest<{ subject: SubjectItem; topics: TopicItem[] }>(`/subjects/${slug}/topics/`),

  getSubjectSheet: (slug: string) =>
    apiRequest<SubjectLearningSheetResponse>(`/subjects/${slug}/sheet/`),

  getPracticeProblems: (params = "") =>
    apiRequest<{
      results: Array<{
        id: string;
        title: string;
        difficulty: string;
        external_url: string;
        estimated_duration_minutes: number | null;
        learning_sheet_id: string;
        topic_title: string;
        subject_title: string;
        subject_slug: string;
        is_completed: boolean;
      }>;
    }>(`/practice/${params}`),

  getLearningSheet: (sheetId: string) =>
    apiRequest<LearningSheetDetail>(`/learning-sheets/${sheetId}/`),

  recordResourceAccess: (resourceId: string) =>
    apiRequest<{ resource_id: string; last_accessed_at: string; is_completed: boolean }>(
      `/resources/${resourceId}/access/`,
      { method: "POST" }
    ),

  setResourceCompletion: (resourceId: string, is_completed: boolean) =>
    apiRequest<{ resource_id: string; is_completed: boolean }>(
      `/progress/resources/${resourceId}/`,
      { method: "PUT", body: JSON.stringify({ is_completed }) }
    ),

  getTodayPlan: () => apiRequest<{ results: DailyPlanTaskItem[] }>("/progress/plan/"),

  createPlanTask: (title: string) =>
    apiRequest<DailyPlanTaskItem>("/progress/plan/", {
      method: "POST",
      body: JSON.stringify({ title }),
    }),

  togglePlanTask: (taskId: string, is_completed: boolean) =>
    apiRequest<DailyPlanTaskItem>(`/progress/plan/${taskId}/`, {
      method: "PATCH",
      body: JSON.stringify({ is_completed }),
    }),

  deletePlanTask: (taskId: string) =>
    apiRequest<void>(`/progress/plan/${taskId}/`, { method: "DELETE" }),

  getBookmarks: () => apiRequest<{ results: BookmarkItem[] }>("/progress/bookmarks/"),

  toggleBookmark: (resourceId: string) =>
    apiRequest<{ resource_id: string; bookmarked: boolean }>(
      `/progress/bookmarks/${resourceId}/`,
      { method: "POST" }
    ),

  getOverallProgress: () => apiRequest<OverallProgressData>("/progress/"),

  getHeatmap: (year?: number) =>
    apiRequest<HeatmapResponse>(year ? `/progress/heatmap/?year=${year}` : "/progress/heatmap/"),

  getRoadmaps: () => apiRequest<{ results: RoadmapSummary[] }>("/roadmaps/"),

  getRoadmapDetail: (slug: string) => apiRequest<RoadmapDetail>(`/roadmaps/${slug}/`),

  setRoadmapStepProgress: (stepId: string, is_completed: boolean) =>
    apiRequest<{ step_id: string; is_completed: boolean }>(`/roadmaps/steps/${stepId}/progress/`, {
      method: "PUT",
      body: JSON.stringify({ is_completed }),
    }),
};
