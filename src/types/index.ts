export type Difficulty = "Beginner" | "Intermediate" | "Advanced";
export type ProblemDifficulty = "Easy" | "Medium" | "Hard";
export type PlanTier = "free" | "pro" | "premium";

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: "student" | "mentor";
  plan: PlanTier;
  streakDays: number;
  problemsSolved: number;
  aiCreditsRemaining: number;
  aiCreditsLimit: number;
  joinedAt: string;
  bio?: string;
  targetRole?: string;
}

export interface Lesson {
  id: string;
  title: string;
  durationMinutes: number;
  isFree: boolean;
  videoPlaceholderUrl?: string;
  description: string;
  markdownContent: string;
  codeExample?: {
    language: string;
    code: string;
  };
  resources: { title: string; size: string; type: string }[];
  relatedProblemSlug?: string;
}

export interface CourseModule {
  id: string;
  title: string;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  category: string;
  difficulty: Difficulty;
  isFree: boolean;
  price?: number;
  durationMinutes: number;
  lessonsCount: number;
  rating: number;
  studentsCount: number;
  instructor: {
    name: string;
    title: string;
    company: string;
  };
  thumbnailAccent: string;
  outcomes: string[];
  prerequisites: string[];
  modules: CourseModule[];
  tags: string[];
}

export interface RoadmapTopic {
  id: string;
  title: string;
  description: string;
  estimatedHours: number;
  recommendedCourseSlug?: string;
  assignment: string;
}

export interface RoadmapPhase {
  id: string;
  title: string;
  description: string;
  topics: RoadmapTopic[];
  projectRecommendation: string;
}

export interface Roadmap {
  id: string;
  slug: string;
  title: string;
  description: string;
  estimatedWeeks: number;
  difficulty: Difficulty;
  phases: RoadmapPhase[];
}

export interface CodingProblem {
  id: string;
  slug: string;
  title: string;
  topic: string;
  difficulty: ProblemDifficulty;
  acceptanceRate: number;
  description: string;
  constraints: string[];
  examples: {
    input: string;
    output: string;
    explanation?: string;
  }[];
  starterCode: Record<"python" | "javascript" | "cpp" | "java", string>;
  editorial: string;
  solutionCode: string;
  hint: string;
  externalUrl?: string;
}

export interface InterviewQuestion {
  id: string;
  category: string;
  difficulty: ProblemDifficulty;
  question: string;
  answer: string;
  keyPoints: string[];
}

export type AIMode = "course" | "coding" | "interview";

export interface AIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface AIConversation {
  id: string;
  title: string;
  mode: AIMode;
  updatedAt: string;
  messages: AIMessage[];
}

export interface SubscriptionPlan {
  id: PlanTier;
  name: string;
  tagline: string;
  monthlyPrice: number;
  yearlyPrice: number;
  popular?: boolean;
  features: string[];
  aiCredits: string;
  ctaLabel: string;
}
