import { env } from "@/config/env";
import { apiRequest, simulateDelay } from "./api-client";
import { mockRoadmaps } from "@/mocks/roadmaps";
import { Roadmap } from "@/types";

export const roadmapsService = {
  async getAll(): Promise<Roadmap[]> {
    if (env.useMockApi) {
      await simulateDelay(150);
      return mockRoadmaps;
    }
    return apiRequest<Roadmap[]>("/roadmaps");
  },

  async getBySlug(slug: string): Promise<Roadmap | undefined> {
    if (env.useMockApi) {
      await simulateDelay(120);
      return mockRoadmaps.find((r) => r.slug === slug);
    }
    return apiRequest<Roadmap>(`/roadmaps/${slug}`);
  },
};
