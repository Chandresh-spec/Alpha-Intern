import { Course } from "@/types";

export const COURSE_CATEGORIES = [
  "Data Structures and Algorithms",
  "Python Programming",
  "Backend Development",
  "FastAPI",
  "Django",
  "PostgreSQL",
  "Redis",
  "Docker",
  "System Design",
  "Low-Level Design",
  "Artificial Intelligence",
  "Generative AI",
  "DevOps and AWS",
] as const;

export const mockCourses: Course[] = [
  {
    id: "c-dsa-mastery",
    slug: "dsa-mastery-a-to-z",
    title: "Striver-Inspired DSA A to Z Sheet",
    shortDescription:
      "Master 180+ curated coding problems from arrays to dynamic programming with optimal intuition.",
    description:
      "A complete, structured Data Structures and Algorithms course designed for product-based company interviews. Every topic progresses from brute-force to optimal time and space complexity.",
    category: "Data Structures and Algorithms",
    difficulty: "Intermediate",
    isFree: true,
    durationMinutes: 2400,
    lessonsCount: 64,
    rating: 4.9,
    studentsCount: 42800,
    instructor: {
      name: "Aarav Mehta",
      title: "Staff Software Engineer",
      company: "Ex-Google",
    },
    thumbnailAccent: "from-indigo-600 to-blue-600",
    outcomes: [
      "Solve medium and hard LeetCode-style problems with confidence",
      "Analyze time and space complexity accurately",
      "Master recursion, trees, graphs, and dynamic programming",
      "Recognize problem patterns in under 5 minutes",
    ],
    prerequisites: [
      "Basic syntax in Python, C++, Java, or JavaScript",
      "Loops, functions, and basic arrays",
    ],
    tags: ["DSA", "Interviews", "Algorithms", "Free"],
    modules: [
      {
        id: "m-1",
        title: "Module 1: Arrays & Hashing Foundations",
        lessons: [
          {
            id: "l-1",
            title: "Two Sum & Hash Map Patterns",
            durationMinutes: 28,
            isFree: true,
            description:
              "Learn how to trade space for O(n) lookup time using hash maps.",
            markdownContent:
              "### Key Intuition\n\nWhen searching for a complement `target - nums[i]`, a hash map reduces the inner linear scan from `O(n)` to `O(1)` average time.\n\n1. Initialize an empty map `seen = {}`.\n2. Iterate through `nums` with index `i`.\n3. Check if `target - nums[i]` exists in `seen`.\n4. Otherwise store `seen[nums[i]] = i`.",
            codeExample: {
              language: "python",
              code: `def two_sum(nums: list[int], target: int) -> list[int]:
    seen: dict[int, int] = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []`,
            },
            resources: [
              { title: "Arrays Cheat Sheet.pdf", size: "1.2 MB", type: "PDF" },
              { title: "Complexity Reference.md", size: "45 KB", type: "Markdown" },
            ],
            relatedProblemSlug: "two-sum",
          },
          {
            id: "l-2",
            title: "Kadane's Algorithm & Maximum Subarray",
            durationMinutes: 32,
            isFree: true,
            description:
              "Understand greedy prefix reset to find maximum contiguous subarray sum in O(n).",
            markdownContent:
              "### Kadane's Algorithm\n\nMaintain `current_sum` and `best_sum`. Whenever `current_sum` drops below zero, reset it to `0` because a negative prefix will only hurt future sums.",
            codeExample: {
              language: "python",
              code: `def max_subarray(nums: list[int]) -> int:
    best = nums[0]
    current = 0
    for n in nums:
        current = max(n, current + n)
        best = max(best, current)
    return best`,
            },
            resources: [
              { title: "Kadane Visual Notes.pdf", size: "980 KB", type: "PDF" },
            ],
            relatedProblemSlug: "maximum-subarray",
          },
        ],
      },
      {
        id: "m-2",
        title: "Module 2: Binary Search & Sliding Window",
        lessons: [
          {
            id: "l-3",
            title: "Binary Search on Answer Space",
            durationMinutes: 40,
            isFree: false,
            description:
              "Apply binary search to monotonic predicate functions beyond sorted arrays.",
            markdownContent:
              "### Monotonicity\n\nWhenever a problem asks for the *minimum possible maximum* or *maximum possible minimum*, check if a `can_achieve(mid)` helper is monotonic.",
            resources: [
              { title: "Binary Search Templates.pdf", size: "1.5 MB", type: "PDF" },
            ],
            relatedProblemSlug: "binary-search",
          },
        ],
      },
    ],
  },
  {
    id: "c-fastapi-prod",
    slug: "fastapi-production-backend",
    title: "FastAPI & Async Python for Production",
    shortDescription:
      "Build high-performance REST APIs with FastAPI, Pydantic v2, SQLAlchemy, and Alembic.",
    description:
      "Learn how modern Python backends are architected in production. Cover dependency injection, async database sessions, JWT auth patterns, background tasks, and testing.",
    category: "FastAPI",
    difficulty: "Intermediate",
    isFree: false,
    price: 49,
    durationMinutes: 960,
    lessonsCount: 38,
    rating: 4.8,
    studentsCount: 15400,
    instructor: {
      name: "Riya Sharma",
      title: "Principal Backend Architect",
      company: "FinTech Scale",
    },
    thumbnailAccent: "from-emerald-600 to-teal-600",
    outcomes: [
      "Design clean layered FastAPI architectures",
      "Validate payloads with Pydantic v2",
      "Manage async PostgreSQL connections",
      "Write pytest integration tests",
    ],
    prerequisites: ["Intermediate Python", "Basic HTTP & REST concepts"],
    tags: ["FastAPI", "Python", "Backend", "API"],
    modules: [
      {
        id: "m-fa-1",
        title: "Module 1: FastAPI Core & Pydantic v2",
        lessons: [
          {
            id: "l-fa-1",
            title: "Project Structure & Dependency Injection",
            durationMinutes: 25,
            isFree: true,
            description:
              "Organize routers, schemas, services, and repositories cleanly.",
            markdownContent:
              "### Layered Architecture\n\nKeep route handlers thin. Delegate business logic to service classes and data access to repositories.",
            codeExample: {
              language: "python",
              code: `from fastapi import APIRouter, Depends

router = APIRouter(prefix="/courses", tags=["courses"])

@router.get("/")
async def list_courses():
    return {"items": []}`,
            },
            resources: [
              { title: "FastAPI Starter Template.zip", size: "2.1 MB", type: "ZIP" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "c-system-design",
    slug: "system-design-scalable-architectures",
    title: "System Design for Backend Engineers",
    shortDescription:
      "Design URL shorteners, rate limiters, notification systems, and distributed caches.",
    description:
      "Master High-Level Design (HLD) concepts including load balancing, sharding, consistent hashing, message queues, and observability.",
    category: "System Design",
    difficulty: "Advanced",
    isFree: false,
    price: 69,
    durationMinutes: 1200,
    lessonsCount: 42,
    rating: 4.9,
    studentsCount: 19200,
    instructor: {
      name: "Vikram Nair",
      title: "Principal Systems Engineer",
      company: "CloudScale",
    },
    thumbnailAccent: "from-violet-600 to-indigo-600",
    outcomes: [
      "Estimate QPS, storage, and bandwidth in interviews",
      "Design fault-tolerant distributed systems",
      "Choose between SQL, NoSQL, and NewSQL databases",
    ],
    prerequisites: ["Backend development experience", "Basic networking"],
    tags: ["HLD", "Distributed Systems", "Architecture"],
    modules: [
      {
        id: "m-sd-1",
        title: "Module 1: Scalability Fundamentals",
        lessons: [
          {
            id: "l-sd-1",
            title: "Load Balancing & Consistent Hashing",
            durationMinutes: 35,
            isFree: true,
            description:
              "Distribute traffic evenly and minimize cache misses during node scaling.",
            markdownContent:
              "### Consistent Hashing\n\nMap both servers and keys onto a hash ring `[0, 2^32 - 1]`. Virtual nodes prevent hotspots.",
            resources: [
              { title: "HLD Interview Checklist.pdf", size: "1.1 MB", type: "PDF" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "c-python-core",
    slug: "python-programming-bootcamp",
    title: "Modern Python 3.12 Engineering",
    shortDescription:
      "From fundamentals to decorators, generators, type hints, and async/await.",
    description:
      "Write idiomatic, type-safe Python code ready for backend and AI engineering roles.",
    category: "Python Programming",
    difficulty: "Beginner",
    isFree: true,
    durationMinutes: 720,
    lessonsCount: 30,
    rating: 4.7,
    studentsCount: 31500,
    instructor: {
      name: "Ananya Verma",
      title: "Senior Python Engineer",
      company: "DataFlow",
    },
    thumbnailAccent: "from-sky-600 to-cyan-600",
    outcomes: [
      "Master Python data model and dunder methods",
      "Use typing, dataclasses, and async IO",
    ],
    prerequisites: ["No prior programming experience required"],
    tags: ["Python", "Beginner", "Free"],
    modules: [
      {
        id: "m-py-1",
        title: "Module 1: Pythonic Foundations",
        lessons: [
          {
            id: "l-py-1",
            title: "List Comprehensions & Generators",
            durationMinutes: 22,
            isFree: true,
            description: "Write memory-efficient iteration pipelines.",
            markdownContent:
              "### Generators\n\nUse `yield` to produce items lazily without allocating the entire list in memory.",
            resources: [],
          },
        ],
      },
    ],
  },
  {
    id: "c-postgres-mastery",
    slug: "postgresql-internals-and-tuning",
    title: "PostgreSQL Internals & Query Tuning",
    shortDescription:
      "Indexes, B-Trees, MVCC, EXPLAIN ANALYZE, and schema design for scale.",
    description:
      "Go beyond basic SELECT queries and learn how PostgreSQL stores, indexes, and optimizes data.",
    category: "PostgreSQL",
    difficulty: "Intermediate",
    isFree: false,
    price: 39,
    durationMinutes: 600,
    lessonsCount: 24,
    rating: 4.8,
    studentsCount: 9800,
    instructor: {
      name: "Karan Patel",
      title: "Database Reliability Engineer",
      company: "ScaleDB",
    },
    thumbnailAccent: "from-blue-700 to-indigo-700",
    outcomes: [
      "Read EXPLAIN ANALYZE plans",
      "Design composite and partial indexes",
    ],
    prerequisites: ["Basic SQL"],
    tags: ["PostgreSQL", "SQL", "Databases"],
    modules: [],
  },
  {
    id: "c-genai-rag",
    slug: "generative-ai-rag-agents",
    title: "Generative AI, RAG & Agentic Systems",
    shortDescription:
      "Build production RAG pipelines, vector search, tool calling, and evaluation.",
    description:
      "Hands-on engineering course for building reliable LLM applications with Python.",
    category: "Generative AI",
    difficulty: "Intermediate",
    isFree: false,
    price: 59,
    durationMinutes: 840,
    lessonsCount: 28,
    rating: 4.9,
    studentsCount: 14200,
    instructor: {
      name: "Dr. Siddharth Rao",
      title: "AI Systems Lead",
      company: "NeuralStack",
    },
    thumbnailAccent: "from-fuchsia-600 to-purple-600",
    outcomes: [
      "Build hybrid search RAG pipelines",
      "Evaluate LLM outputs systematically",
    ],
    prerequisites: ["Python", "Basic APIs"],
    tags: ["GenAI", "LLM", "RAG"],
    modules: [],
  },
  {
    id: "c-docker-devops",
    slug: "docker-kubernetes-aws-devops",
    title: "Docker, CI/CD & AWS Cloud Deployment",
    shortDescription:
      "Containerize apps, automate GitHub Actions, and deploy reliably on AWS.",
    description:
      "Practical DevOps skills every backend and full-stack engineer needs.",
    category: "Docker",
    difficulty: "Beginner",
    isFree: true,
    durationMinutes: 540,
    lessonsCount: 22,
    rating: 4.7,
    studentsCount: 18600,
    instructor: {
      name: "Neha Kulkarni",
      title: "DevOps Architect",
      company: "CloudOps",
    },
    thumbnailAccent: "from-cyan-600 to-blue-600",
    outcomes: ["Write multi-stage Dockerfiles", "Set up CI/CD pipelines"],
    prerequisites: ["Basic Linux commands"],
    tags: ["Docker", "DevOps", "AWS"],
    modules: [],
  },
  {
    id: "c-lld-patterns",
    slug: "low-level-design-oop-patterns",
    title: "Low-Level Design & Design Patterns",
    shortDescription:
      "SOLID principles, Strategy, Factory, Observer, and machine coding rounds.",
    description:
      "Ace machine coding interviews by designing clean, extensible object-oriented systems.",
    category: "Low-Level Design",
    difficulty: "Intermediate",
    isFree: false,
    price: 45,
    durationMinutes: 780,
    lessonsCount: 26,
    rating: 4.8,
    studentsCount: 11300,
    instructor: {
      name: "Aarav Mehta",
      title: "Staff Software Engineer",
      company: "Ex-Google",
    },
    thumbnailAccent: "from-amber-600 to-orange-600",
    outcomes: ["Apply SOLID principles", "Design Parking Lot, Splitwise, Elevator"],
    prerequisites: ["OOP basics"],
    tags: ["LLD", "OOP", "Design Patterns"],
    modules: [],
  },
];
