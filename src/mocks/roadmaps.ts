import { Roadmap } from "@/types";

export const mockRoadmaps: Roadmap[] = [
  {
    id: "rm-backend",
    slug: "backend-developer",
    title: "Backend Developer Roadmap",
    description:
      "Go from programming fundamentals to designing scalable, production-ready APIs, databases, and distributed systems.",
    estimatedWeeks: 16,
    difficulty: "Intermediate",
    phases: [
      {
        id: "p-1",
        title: "Phase 1: Language & Core CS Foundations",
        description: "Master Python or Node.js, Git, Linux CLI, and HTTP fundamentals.",
        projectRecommendation: "Build a CLI Task & Expense Tracker with JSON persistence",
        topics: [
          {
            id: "t-b-1",
            title: "Modern Python & Type Safety",
            description: "Functions, OOP, type hints, virtual environments, and async/await.",
            estimatedHours: 18,
            recommendedCourseSlug: "python-programming-bootcamp",
            assignment: "Implement an async HTTP health-checker script.",
          },
          {
            id: "t-b-2",
            title: "HTTP, REST & API Design",
            description: "Status codes, idempotency, pagination, rate limiting, and OpenAPI.",
            estimatedHours: 10,
            assignment: "Draft an OpenAPI spec for a bookstore service.",
          },
        ],
      },
      {
        id: "p-2",
        title: "Phase 2: Frameworks, Databases & Caching",
        description: "Build production APIs with FastAPI, PostgreSQL, and Redis.",
        projectRecommendation: "Build a multi-tenant URL Shortener with Redis rate limiting",
        topics: [
          {
            id: "t-b-3",
            title: "FastAPI & Pydantic v2",
            description: "Dependency injection, validation, middleware, and background tasks.",
            estimatedHours: 22,
            recommendedCourseSlug: "fastapi-production-backend",
            assignment: "Create a CRUD API with JWT auth and pytest suite.",
          },
          {
            id: "t-b-4",
            title: "PostgreSQL & Query Optimization",
            description: "Normalization, B-Tree indexes, transactions, and EXPLAIN ANALYZE.",
            estimatedHours: 16,
            recommendedCourseSlug: "postgresql-internals-and-tuning",
            assignment: "Optimize a slow join query using composite indexes.",
          },
        ],
      },
      {
        id: "p-3",
        title: "Phase 3: Containers, Cloud & System Design",
        description: "Containerize with Docker, set up CI/CD, and learn HLD patterns.",
        projectRecommendation: "Deploy a containerized microservice on AWS with GitHub Actions",
        topics: [
          {
            id: "t-b-5",
            title: "Docker & CI/CD Pipelines",
            description: "Multi-stage builds, Docker Compose, and automated testing.",
            estimatedHours: 14,
            recommendedCourseSlug: "docker-kubernetes-aws-devops",
            assignment: "Dockerize FastAPI + Postgres with healthchecks.",
          },
          {
            id: "t-b-6",
            title: "High-Level System Design",
            description: "Load balancers, caching strategies, message queues, and sharding.",
            estimatedHours: 24,
            recommendedCourseSlug: "system-design-scalable-architectures",
            assignment: "Design a distributed notification system.",
          },
        ],
      },
    ],
  },
  {
    id: "rm-dsa",
    slug: "data-structures-and-algorithms",
    title: "Data Structures & Algorithms Roadmap",
    description:
      "Structured 12-week path from arrays to dynamic programming and graphs for top tech interviews.",
    estimatedWeeks: 12,
    difficulty: "Intermediate",
    phases: [
      {
        id: "p-dsa-1",
        title: "Phase 1: Linear Data Structures",
        description: "Arrays, Strings, Hashing, Two Pointers, and Sliding Window.",
        projectRecommendation: "Solve 40 Easy/Medium array & string problems",
        topics: [
          {
            id: "t-d-1",
            title: "Arrays, Hashing & Prefix Sums",
            description: "Frequency maps, subarray sums, and in-place partitioning.",
            estimatedHours: 20,
            recommendedCourseSlug: "dsa-mastery-a-to-z",
            assignment: "Complete 15 array problems in the DSA sheet.",
          },
          {
            id: "t-d-2",
            title: "Binary Search & Sliding Window",
            description: "Monotonic search space and variable-size window patterns.",
            estimatedHours: 16,
            assignment: "Solve Koko Eating Bananas & Longest Substring Without Repeating Characters.",
          },
        ],
      },
      {
        id: "p-dsa-2",
        title: "Phase 2: Trees, Graphs & Dynamic Programming",
        description: "Master recursion, BFS/DFS, shortest paths, and 1D/2D DP.",
        projectRecommendation: "Build a Pathfinding Visualizer (BFS/Dijkstra)",
        topics: [
          {
            id: "t-d-3",
            title: "Binary Trees & BSTs",
            description: "Traversals, LCA, diameter, and tree DP.",
            estimatedHours: 22,
            assignment: "Solve 15 tree problems.",
          },
          {
            id: "t-d-4",
            title: "Graphs & Dynamic Programming",
            description: "Topological sort, Union-Find, Knapsack, and LCS.",
            estimatedHours: 30,
            assignment: "Solve 20 graph and DP problems.",
          },
        ],
      },
    ],
  },
  {
    id: "rm-fullstack",
    slug: "full-stack-developer",
    title: "Full Stack Developer Roadmap",
    description: "TypeScript, React, Next.js, FastAPI/Node, PostgreSQL, and deployment.",
    estimatedWeeks: 18,
    difficulty: "Beginner",
    phases: [
      {
        id: "p-fs-1",
        title: "Phase 1: Frontend Engineering",
        description: "HTML, CSS, Tailwind, TypeScript, React, and Next.js App Router.",
        projectRecommendation: "Build a responsive SaaS dashboard",
        topics: [
          {
            id: "t-fs-1",
            title: "React & Next.js App Router",
            description: "Server Components, client state, forms, and routing.",
            estimatedHours: 25,
            assignment: "Build a multi-page portfolio with dark mode.",
          },
        ],
      },
    ],
  },
  {
    id: "rm-python",
    slug: "python-developer",
    title: "Python Developer Roadmap",
    description: "Core Python, testing, automation, FastAPI/Django, and data tooling.",
    estimatedWeeks: 10,
    difficulty: "Beginner",
    phases: [
      {
        id: "p-py-1",
        title: "Phase 1: Core Python & Tooling",
        description: "Syntax, OOP, pytest, typing, and packaging.",
        projectRecommendation: "Build an automated log analyzer CLI",
        topics: [
          {
            id: "t-py-1",
            title: "Pythonic Patterns & Async IO",
            description: "Generators, context managers, decorators, and asyncio.",
            estimatedHours: 18,
            recommendedCourseSlug: "python-programming-bootcamp",
            assignment: "Write a concurrent web scraper with asyncio.",
          },
        ],
      },
    ],
  },
  {
    id: "rm-ai",
    slug: "ai-engineer",
    title: "AI Engineer Roadmap",
    description: "Python, LLM APIs, RAG architectures, vector databases, and agentic workflows.",
    estimatedWeeks: 14,
    difficulty: "Intermediate",
    phases: [
      {
        id: "p-ai-1",
        title: "Phase 1: LLM Foundations & RAG",
        description: "Prompt engineering, embeddings, chunking, and evaluation.",
        projectRecommendation: "Build a PDF Knowledge Assistant with citations",
        topics: [
          {
            id: "t-ai-1",
            title: "RAG & Vector Search",
            description: "Hybrid retrieval, reranking, and evaluation metrics.",
            estimatedHours: 24,
            recommendedCourseSlug: "generative-ai-rag-agents",
            assignment: "Evaluate retrieval precision on a 50-doc corpus.",
          },
        ],
      },
    ],
  },
  {
    id: "rm-devops",
    slug: "devops-engineer",
    title: "DevOps Engineer Roadmap",
    description: "Linux, Docker, Kubernetes, Terraform, CI/CD, and AWS observability.",
    estimatedWeeks: 14,
    difficulty: "Intermediate",
    phases: [
      {
        id: "p-do-1",
        title: "Phase 1: Containers & CI/CD",
        description: "Docker, GitHub Actions, and cloud fundamentals.",
        projectRecommendation: "Automate zero-downtime deployments",
        topics: [
          {
            id: "t-do-1",
            title: "Docker & AWS Basics",
            description: "Images, networks, IAM, ECS, and CloudWatch.",
            estimatedHours: 20,
            recommendedCourseSlug: "docker-kubernetes-aws-devops",
            assignment: "Set up a CI pipeline that builds and pushes Docker images.",
          },
        ],
      },
    ],
  },
  {
    id: "rm-sd",
    slug: "system-design",
    title: "System Design Roadmap",
    description: "High-Level Design, Low-Level Design, distributed consensus, and case studies.",
    estimatedWeeks: 10,
    difficulty: "Advanced",
    phases: [
      {
        id: "p-sd-1",
        title: "Phase 1: Distributed Building Blocks",
        description: "Caching, replication, partitioning, and queues.",
        projectRecommendation: "Write architecture docs for 5 classic systems",
        topics: [
          {
            id: "t-sd-1",
            title: "Scalability & Reliability Patterns",
            description: "Consistent hashing, rate limiting, and circuit breakers.",
            estimatedHours: 22,
            recommendedCourseSlug: "system-design-scalable-architectures",
            assignment: "Design a distributed rate limiter.",
          },
        ],
      },
    ],
  },
];
