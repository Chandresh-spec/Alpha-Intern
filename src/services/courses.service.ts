import { env } from "@/config/env";
import { apiRequest, simulateDelay } from "./api-client";
import { mockCourses } from "@/mocks/courses";
import { Course } from "@/types";

export const coursesService = {
  async getAll(): Promise<Course[]> {
    if (env.useMockApi) {
      await simulateDelay(150);
      return mockCourses;
    }
    return apiRequest<Course[]>("/courses");
  },

  async getBySlug(slug: string): Promise<Course | undefined> {
    if (env.useMockApi) {
      await simulateDelay(120);
      return mockCourses.find((c) => c.slug === slug);
    }
    return apiRequest<Course>(`/courses/${slug}`);
  },
};
