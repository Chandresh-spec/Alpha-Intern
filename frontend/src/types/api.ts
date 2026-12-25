export type UserRole = "STUDENT" | "CONTENT_MANAGER" | "ADMIN" | "SUPER_ADMIN";
export type AccountStatus = "ACTIVE" | "INACTIVE" | "DEACTIVATED" | "SUSPENDED";
export type PublicationStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type ResourceType = "PROBLEM" | "VIDEO" | "DOCUMENTATION" | "PDF" | "NOTES" | "OTHER";
export type Difficulty = "EASY" | "MEDIUM" | "HARD" | "NA";

export interface UserProfile {
  id: string;
  full_name: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string | null;
  is_email_verified: boolean;
  is_phone_verified: boolean;
  account_status: AccountStatus;
  role: UserRole;
  can_publish_content: boolean;
  timezone: string;
  bio: string;
  target_role: string;
  college: string;
  current_education: string;
  degree_branch: string;
  graduation_year: number | null;
  address: string;
  city: string;
  state: string;
  pincode: string;
  date_joined: string;
  last_login: string | null;
}

export interface UserSessionItem {
  id: string;
  device_info: string;
  user_agent: string;
  ip_address: string | null;
  last_active_at: string;
  expires_at: string;
  created_at: string;
  is_current: boolean;
}

export interface SubjectItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  icon: string;
  thumbnail_url: string;
  display_order: number;
  status?: PublicationStatus;
  published_at: string | null;
  total_required?: number;
  completed_required?: number;
  total_topics?: number;
  completed_topics?: number;
  completion_percentage?: number;
}

export interface LearningSheetSummary {
  id: string;
  topic: string;
  title: string;
  description: string;
  display_order: number;
  status: PublicationStatus;
}

export interface TopicItem {
  id: string;
  subject: string;
  parent: string | null;
  title: string;
  slug: string;
  description: string;
  display_order: number;
  status?: PublicationStatus;
  learning_sheets: LearningSheetSummary[];
  completion_percentage: number;
}

export interface ResourceItem {
  id: string;
  learning_sheet: string;
  title: string;
  description: string;
  resource_type: ResourceType;
  external_url: string;
  youtube_video_id: string | null;
  difficulty: Difficulty;
  estimated_duration_minutes: number | null;
  display_order: number;
  status?: PublicationStatus;
  is_required: boolean;
  ownership_classification: string;
  is_completed: boolean;
  last_accessed_at: string | null;
}

export interface LearningSheetDetail {
  id: string;
  title: string;
  description: string;
  display_order: number;
  topic: string;
  topic_title: string;
  parent_topic_title: string | null;
  subject_id: string;
  subject_title: string;
  subject_slug: string;
  completion_percentage: number;
  completed_required_count: number;
  total_required_count: number;
  resources: ResourceItem[];
}

export interface SubjectProgressItem {
  subject_id: string;
  title: string;
  slug: string;
  icon: string;
  total_required: number;
  completed_required: number;
  total_topics?: number;
  completed_topics?: number;
  completion_percentage: number;
}

export interface OverallProgressData {
  overall_completion_percentage: number;
  completed_resources: number;
  total_resources: number;
  completed_topics: number;
  total_topics: number;
  problems_solved?: number;
  notes_saved?: number;
  day_streak?: number;
  subject_progress: SubjectProgressItem[];
}

export interface DailyPlanTaskItem {
  id: string;
  title: string;
  is_completed: boolean;
  task_date: string;
  display_order: number;
}

export interface BookmarkItem {
  id: string;
  resource: string;
  resource_title: string;
  resource_type: ResourceType;
  external_url: string;
  learning_sheet_id: string;
  topic_title: string;
  subject_title: string;
  subject_slug: string;
  created_at: string;
}

export interface SubjectSheetResource {
  id: string;
  learning_sheet_id: string;
  learning_sheet_title: string;
  title: string;
  description: string;
  resource_type: ResourceType;
  external_url: string;
  youtube_video_id: string | null;
  difficulty: Difficulty;
  estimated_duration_minutes: number | null;
  is_required: boolean;
  is_completed: boolean;
  is_bookmarked: boolean;
}

export interface SubjectSheetTopic {
  id: string;
  title: string;
  slug: string;
  parent: string | null;
  description: string;
  display_order: number;
  total_required: number;
  completed_required: number;
  completion_percentage: number;
  is_completed: boolean;
  sheets: Array<{ id: string; title: string; description: string }>;
  resources: SubjectSheetResource[];
}

export interface SubjectLearningSheetResponse {
  subject: SubjectItem;
  stats: {
    total_topics: number;
    completed_topics: number;
    pending_topics: number;
    total_resources: number;
    completed_resources: number;
    completion_percentage: number;
  };
  topics: SubjectSheetTopic[];
}

export interface GlobalSearchResponse {
  subjects: Array<{ id: string; title: string; slug: string }>;
  topics: Array<{ id: string; title: string; subject_title: string; subject_slug: string }>;
  resources: Array<{
    id: string;
    title: string;
    resource_type: ResourceType;
    difficulty: Difficulty;
    learning_sheet_id: string;
    subject_slug: string;
    subject_title: string;
    topic_title: string;
  }>;
}

export interface HeatmapActivity {
  date: string;
  count: number;
}

export interface HeatmapResponse {
  year: number;
  start_date: string;
  end_date: string;
  total_active_days: number;
  total_activities: number;
  activities: HeatmapActivity[];
}

export interface ContinueLearningItem {
  resource_id: string;
  resource_title: string;
  resource_type: ResourceType;
  is_completed: boolean;
  last_accessed_at: string | null;
  learning_sheet_id: string;
  learning_sheet_title: string;
  topic_title: string;
  subject_title: string;
  subject_slug: string;
}

export interface RoadmapSummary {
  id: string;
  title: string;
  slug: string;
  description: string;
  thumbnail_url: string;
  estimated_duration: string;
  display_order: number;
  steps_count: number;
}

export interface RoadmapStepItem {
  id: string;
  title: string;
  description: string;
  display_order: number;
  target_type: "SUBJECT" | "TOPIC" | "LEARNING_SHEET" | "MANUAL";
  target_url: string | null;
  target_label: string | null;
  has_linked_target: boolean;
  completion_percentage: number;
  is_completed: boolean;
}

export interface RoadmapDetail {
  id: string;
  title: string;
  slug: string;
  description: string;
  thumbnail_url: string;
  estimated_duration: string;
  total_steps: number;
  completed_steps: number;
  completion_percentage: number;
  steps: RoadmapStepItem[];
}

export interface StudentDashboardResponse {
  welcome_message: string;
  student: UserProfile;
  continue_learning: ContinueLearningItem[];
  progress: OverallProgressData;
  subjects: SubjectItem[];
  roadmaps: RoadmapSummary[];
  heatmap: HeatmapResponse;
}

export interface PaymentOrderItem {
  id: string;
  user: string;
  user_email: string;
  amount: string;
  currency: string;
  provider: string;
  status: "CREATED" | "PENDING" | "SUCCESS" | "FAILED" | "CANCELLED" | "REFUNDED";
  plan_code: string;
  description: string;
  is_test_payment: boolean;
  idempotency_key: string;
  created_at: string;
  updated_at: string;
}

export interface AuditLogItem {
  id: string;
  actor: string | null;
  actor_email: string | null;
  actor_name: string | null;
  action: string;
  event_category: "SECURITY" | "ADMIN" | "LEARNING" | "PAYMENT";
  target_object_type: string;
  target_object_id: string;
  outcome: "SUCCESS" | "FAILURE" | "DENIED";
  request_id: string;
  ip_address: string | null;
  previous_values: Record<string, unknown> | null;
  updated_values: Record<string, unknown> | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface AdminStatisticsResponse {
  total_registered_students: number;
  verified_students: number;
  active_students: number;
  published_subjects: number;
  published_topics: number;
  published_resources: number;
  published_roadmaps: number;
  daily_registrations: Array<{ date: string; count: number }>;
  learning_completion_activity: Array<{ date: string; completions: number }>;
  dummy_payments: {
    total_orders: number;
    succeeded_orders: number;
    total_test_amount: string;
    is_test_only: boolean;
  };
}
