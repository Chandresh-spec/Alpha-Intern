import { SubscriptionPlan, User } from "@/types";

export const mockUser: User = {
  id: "u-1",
  name: "Chandresh Shaniyar",
  email: "chandresh@alphaintern.dev",
  role: "student",
  plan: "pro",
  streakDays: 14,
  problemsSolved: 68,
  aiCreditsRemaining: 42,
  aiCreditsLimit: 100,
  joinedAt: "2026-01-15",
  bio: "Aspiring Backend & AI Engineer preparing for product-based internships and SDE roles.",
  targetRole: "Backend / AI Engineer",
};

export const mockPlans: SubscriptionPlan[] = [
  {
    id: "free",
    name: "Free",
    tagline: "Start your coding journey with core fundamentals",
    monthlyPrice: 0,
    yearlyPrice: 0,
    aiCredits: "10 AI Mentor messages / day",
    ctaLabel: "Current Plan",
    features: [
      "Access to all free courses & DSA basics",
      "100+ DSA practice problems",
      "Basic learning roadmaps",
      "10 AI Mentor messages per day",
      "Community discussion access",
    ],
  },
  {
    id: "pro",
    name: "Alpha Pro",
    tagline: "Everything you need to crack software engineering interviews",
    monthlyPrice: 19,
    yearlyPrice: 14,
    popular: true,
    aiCredits: "100 AI Mentor messages / day",
    ctaLabel: "Upgrade to Pro",
    features: [
      "All Pro courses (FastAPI, System Design, PostgreSQL)",
      "Full interactive roadmaps with projects",
      "All 180+ DSA sheet problems & editorials",
      "Interview Preparation question bank",
      "100 AI Mentor messages per day",
      "Downloadable cheat sheets & certificates",
    ],
  },
  {
    id: "premium",
    name: "Alpha Premium",
    tagline: "1-on-1 career acceleration & unlimited AI mentorship",
    monthlyPrice: 39,
    yearlyPrice: 29,
    aiCredits: "Unlimited AI Mentor & Interview Coach",
    ctaLabel: "Go Premium",
    features: [
      "Everything in Alpha Pro",
      "Unlimited AI Coding Mentor & Mock Interviews",
      "Priority resume & GitHub portfolio review",
      "Exclusive GenAI & Distributed Systems workshops",
      "Early access to new courses",
    ],
  },
];

export const mockTestimonials = [
  {
    id: "t-1",
    name: "Placeholder Student A",
    role: "SDE Intern (Placeholder)",
    quote:
      "The structured DSA sheet and FastAPI backend roadmap helped me go from scattered tutorials to shipping real projects and clearing technical rounds.",
  },
  {
    id: "t-2",
    name: "Placeholder Student B",
    role: "Backend Engineer (Placeholder)",
    quote:
      "Having the video lesson, markdown notes, and AI Coding Mentor in one workspace saved me hours every week.",
  },
  {
    id: "t-3",
    name: "Placeholder Student C",
    role: "AI Engineer Intern (Placeholder)",
    quote:
      "The System Design and Generative AI tracks focus on practical production patterns rather than surface-level theory.",
  },
];

export const mockFaqs = [
  {
    q: "Is Alpha Intern suitable for complete beginners?",
    a: "Yes. Our Python Programming and DSA A to Z tracks start from the fundamentals and gradually build up to advanced interview-level problems.",
  },
  {
    q: "How is Alpha Intern different from generic video platforms?",
    a: "Every course is paired with structured roadmaps, curated DSA problem sheets, downloadable cheat sheets, and an integrated AI Mentor.",
  },
  {
    q: "Can I use Alpha Intern for free?",
    a: "Yes! Our Free tier includes core DSA, Python, and Docker courses, 100+ practice problems, and daily AI Mentor credits.",
  },
  {
    q: "Is code execution in the coding workspace real?",
    a: "In this frontend preview, code execution and AI responses are simulated so you can test the full workflow without a backend.",
  },
];
