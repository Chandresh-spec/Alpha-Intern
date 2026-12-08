import { InterviewQuestion } from "@/types";

export const INTERVIEW_CATEGORIES = [
  "Python",
  "SQL",
  "Backend Development",
  "Operating Systems",
  "Computer Networks",
  "DBMS",
  "Object-Oriented Programming",
  "System Design",
  "Behavioral",
] as const;

export const mockInterviewQuestions: InterviewQuestion[] = [
  {
    id: "iq-1",
    category: "Python",
    difficulty: "Medium",
    question: "What is the Global Interpreter Lock (GIL) in CPython, and how does it affect concurrency?",
    answer:
      "The GIL is a mutex in CPython that allows only one thread to execute Python bytecode at a time. It simplifies memory management (reference counting) but limits CPU-bound multithreading. For CPU-bound tasks, use `multiprocessing`; for I/O-bound tasks, `asyncio` or `threading` works well because the GIL is released during I/O.",
    keyPoints: [
      "Only one thread executes Python bytecode at a time",
      "Use `asyncio` / `threading` for I/O-bound work",
      "Use `multiprocessing` for CPU-bound parallelism",
    ],
  },
  {
    id: "iq-2",
    category: "SQL",
    difficulty: "Medium",
    question: "Explain the difference between `WHERE` and `HAVING` clauses in SQL.",
    answer:
      "`WHERE` filters individual rows *before* grouping (`GROUP BY`) and cannot reference aggregate functions. `HAVING` filters groups *after* `GROUP BY` and can use aggregate functions like `COUNT()`, `SUM()`, or `AVG()`.",
    keyPoints: [
      "WHERE filters rows before aggregation",
      "HAVING filters groups after GROUP BY",
    ],
  },
  {
    id: "iq-3",
    category: "Backend Development",
    difficulty: "Medium",
    question: "What is idempotency in REST APIs, and why does it matter for payments?",
    answer:
      "An operation is idempotent if making the same request multiple times produces the same server state as making it once. `GET`, `PUT`, and `DELETE` are idempotent by specification; `POST` is not, so payment APIs use an `Idempotency-Key` header to prevent duplicate charges on network retries.",
    keyPoints: [
      "Safe retries without duplicate side effects",
      "Use Idempotency-Key for POST endpoints",
    ],
  },
  {
    id: "iq-4",
    category: "Operating Systems",
    difficulty: "Easy",
    question: "What is the difference between a process and a thread?",
    answer:
      "A process is an independent program in execution with its own isolated memory space. A thread is the smallest unit of execution within a process; threads share the process's heap and code memory but have their own stack and registers.",
    keyPoints: [
      "Processes have isolated memory; threads share memory",
      "Thread context switching is faster than process switching",
    ],
  },
  {
    id: "iq-5",
    category: "Computer Networks",
    difficulty: "Medium",
    question: "Compare TCP and UDP. When would you choose UDP?",
    answer:
      "TCP is connection-oriented, reliable, and guarantees ordered delivery with congestion control. UDP is connectionless, lightweight, and does not guarantee delivery or order. Choose UDP for low-latency real-time applications like video conferencing, gaming, and DNS lookups.",
    keyPoints: [
      "TCP: reliable, ordered, higher overhead",
      "UDP: low-latency, connectionless, best-effort",
    ],
  },
  {
    id: "iq-6",
    category: "DBMS",
    difficulty: "Medium",
    question: "What are the ACID properties in database transactions?",
    answer:
      "Atomicity (all or nothing), Consistency (valid state transitions), Isolation (concurrent transactions don't corrupt each other), and Durability (committed data survives crashes).",
    keyPoints: ["Atomicity", "Consistency", "Isolation", "Durability"],
  },
  {
    id: "iq-7",
    category: "Object-Oriented Programming",
    difficulty: "Easy",
    question: "Explain Composition vs Inheritance.",
    answer:
      "Inheritance models an 'is-a' relationship and couples subclasses tightly to parent internals. Composition models a 'has-a' relationship by combining smaller, focused objects, making code easier to test and extend.",
    keyPoints: ["Favor composition over inheritance", "Reduces tight coupling"],
  },
  {
    id: "iq-8",
    category: "System Design",
    difficulty: "Hard",
    question: "How would you design a distributed rate limiter?",
    answer:
      "Use an API gateway or middleware backed by Redis. Implement Token Bucket or Sliding Window Log using atomic Redis Lua scripts (`INCR` + `EXPIRE` or `ZREMRANGEBYSCORE`) to avoid race conditions across multiple API servers.",
    keyPoints: [
      "Redis + atomic Lua scripts for distributed state",
      "Token Bucket vs Sliding Window trade-offs",
    ],
  },
  {
    id: "iq-9",
    category: "Behavioral",
    difficulty: "Easy",
    question: "Tell me about a time you debugged a difficult production or project issue.",
    answer:
      "Use the STAR method (Situation, Task, Action, Result). Focus on how you isolated the root cause using logs/metrics, what trade-offs you considered, and what preventive measure (tests, monitoring) you added afterward.",
    keyPoints: ["Structure with STAR", "Highlight root-cause analysis & prevention"],
  },
];
