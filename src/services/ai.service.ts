import { env } from "@/config/env";
import { apiRequest, simulateDelay } from "./api-client";
import { AIMode } from "@/types";

export const aiService = {
  async generateResponse(
    mode: AIMode,
    prompt: string
  ): Promise<{ reply: string }> {
    if (env.useMockApi) {
      await simulateDelay(800);
      const lower = prompt.toLowerCase();

      if (mode === "coding") {
        return {
          reply: `Here's a structured way to approach this:\n\n1. **Clarify constraints** — Check input size ($n \\le 10^5$ usually requires $O(n \\log n)$ or $O(n)$).\n2. **Optimal pattern** — Consider a Hash Map or Two Pointers to avoid nested loops.\n\n\`\`\`python\ndef solve(nums, target):\n    seen = {}\n    for i, x in enumerate(nums):\n        if target - x in seen:\n            return [seen[target - x], i]\n        seen[x] = i\n    return []\n\`\`\`\n\n*Simulated AI Coding Mentor response.*`,
        };
      }

      if (mode === "interview") {
        return {
          reply: `**Interviewer Follow-up:**\n\nGood start! Now suppose traffic spikes **10x** during a flash sale. How would you prevent your database from becoming a bottleneck?\n\n- Would you introduce a Redis cache-aside layer?\n- How would you handle cache stampede or stale reads?\n\n*Simulated AI Interview Coach response.*`,
        };
      }

      if (lower.includes("fastapi") || lower.includes("async")) {
        return {
          reply: `In **FastAPI**, use \`async def\` for I/O-bound endpoints (database queries, external HTTP calls) and standard \`def\` for CPU-bound or blocking libraries so FastAPI runs them in a threadpool.\n\n*Simulated AI Course Assistant response.*`,
        };
      }

      return {
        reply: `Great question! Here is a concise breakdown for **"${prompt.slice(0, 60)}"**:\n\n- Start with the core mental model and time/space trade-offs.\n- Practice 2–3 related problems in the DSA Sheet to lock in the pattern.\n\n*Simulated AI Course Assistant response.*`,
      };
    }

    return apiRequest<{ reply: string }>("/ai/chat", {
      method: "POST",
      body: JSON.stringify({ mode, prompt }),
    });
  },
};
