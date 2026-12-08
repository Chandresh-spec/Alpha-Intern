import { env } from "@/config/env";
import { apiRequest, simulateDelay } from "./api-client";
import { mockProblems } from "@/mocks/problems";
import { CodingProblem } from "@/types";

export interface ExecutionResult {
  status: "Accepted" | "Simulated Pass" | "Compile Check";
  runtimeMs: number;
  memoryMb: number;
  output: string;
  passedCases: number;
  totalCases: number;
}

export const problemsService = {
  async getAll(): Promise<CodingProblem[]> {
    if (env.useMockApi) {
      await simulateDelay(150);
      return mockProblems;
    }
    return apiRequest<CodingProblem[]>("/problems");
  },

  async getBySlug(slug: string): Promise<CodingProblem | undefined> {
    if (env.useMockApi) {
      await simulateDelay(120);
      return mockProblems.find((p) => p.slug === slug);
    }
    return apiRequest<CodingProblem>(`/problems/${slug}`);
  },

  async runCode(
    slug: string,
    language: string,
    code: string,
    isSubmit = false
  ): Promise<ExecutionResult> {
    if (env.useMockApi) {
      await simulateDelay(650);
      const hasBody = code.trim().length > 20;
      return {
        status: isSubmit ? "Accepted" : "Simulated Pass",
        runtimeMs: Math.floor(Math.random() * 35) + 12,
        memoryMb: 16.4,
        passedCases: hasBody ? 3 : 1,
        totalCases: 3,
        output: hasBody
          ? `[Simulated ${language} Runner] All sample test cases passed.\nNote: Execution is simulated in frontend preview mode.`
          : `[Simulated ${language} Runner] Solution appears incomplete, but syntax check passed.`,
      };
    }
    return apiRequest<ExecutionResult>(`/problems/${slug}/run`, {
      method: "POST",
      body: JSON.stringify({ language, code, isSubmit }),
    });
  },
};
