import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Code2,
  Compass,
  FileCode2,
  Layers,
  Sparkles,
  Terminal,
  Trophy,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { mockCourses } from "@/mocks/courses";
import { mockRoadmaps } from "@/mocks/roadmaps";
import { mockFaqs, mockPlans, mockTestimonials } from "@/mocks/user-and-plans";
import { formatDuration } from "@/lib/utils";

export default function LandingPage() {
  const featuredCourses = mockCourses.slice(0, 3);
  const popularRoadmaps = mockRoadmaps.slice(0, 3);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border/60 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
              <div className="space-y-6">
                <Badge className="px-3 py-1 text-xs font-medium">
                  Learn. Build. Get Hired.
                </Badge>
                <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
                  Master the Skills That Get You{" "}
                  <span className="text-primary">Hired.</span>
                </h1>
                <p className="max-w-xl text-base text-muted-foreground sm:text-lg leading-relaxed">
                  Learn data structures, algorithms, backend development, system
                  design, and modern technologies through structured roadmaps,
                  hands-on projects, and AI-powered learning.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link href="/dashboard">
                    <Button size="lg" className="gap-2">
                      Start Learning
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/courses">
                    <Button size="lg" variant="outline">
                      Explore Courses
                    </Button>
                  </Link>
                </div>
                <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-muted-foreground sm:text-sm">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    180+ Curated DSA Problems
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    7 Career Roadmaps
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    AI Coding Mentor
                  </span>
                </div>
              </div>

              {/* Dashboard Visual Preview */}
              <div className="rounded-2xl border border-border bg-card p-4 shadow-xl sm:p-6">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <span className="ml-2 text-xs font-medium text-muted-foreground">
                      Alpha Intern Workspace
                    </span>
                  </div>
                  <Badge variant="success">14-Day Streak</Badge>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-xs text-muted-foreground">DSA Solved</p>
                    <p className="mt-1 text-xl font-bold">68 / 180</p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-xs text-muted-foreground">Course Progress</p>
                    <p className="mt-1 text-xl font-bold">74%</p>
                  </div>
                  <div className="col-span-2 rounded-xl border border-border bg-background p-3 sm:col-span-1">
                    <p className="text-xs text-muted-foreground">AI Credits</p>
                    <p className="mt-1 text-xl font-bold">42 left</p>
                  </div>
                </div>
                <div className="mt-4 rounded-xl border border-border bg-slate-950 p-4 font-mono text-xs text-slate-200">
                  <div className="flex items-center justify-between text-slate-400 pb-2">
                    <span>two_sum.py</span>
                    <span className="text-emerald-400">O(n) Optimal</span>
                  </div>
                  <pre className="overflow-x-auto leading-relaxed">
{`def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Courses */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Featured Courses
                </h2>
                <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
                  Structured engineering courses built for real-world interviews and production.
                </p>
              </div>
              <Link href="/courses">
                <Button variant="outline" size="sm" className="gap-1.5">
                  View All Courses
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredCourses.map((course) => (
                <Link key={course.id} href={`/courses/${course.slug}`}>
                  <Card className="h-full transition-all hover:border-primary/50 hover:shadow-md">
                    <div
                      className={`h-32 w-full rounded-t-xl bg-gradient-to-br ${course.thumbnailAccent} p-5 flex flex-col justify-between text-white`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-black/25 px-2.5 py-0.5 text-xs font-medium">
                          {course.category}
                        </span>
                        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">
                          {course.isFree ? "Free" : "Pro"}
                        </span>
                      </div>
                      <span className="text-xs opacity-90">
                        {course.lessonsCount} lessons • {formatDuration(course.durationMinutes)}
                      </span>
                    </div>
                    <CardHeader>
                      <CardTitle className="text-lg">{course.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {course.shortDescription}
                      </p>
                      <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                        <span>{course.instructor.name}</span>
                        <Badge variant="secondary">{course.difficulty}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Popular Roadmaps */}
        <section className="border-t border-border/60 bg-card/30 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Popular Learning Roadmaps
                </h2>
                <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
                  Follow step-by-step paths with milestones, projects, and progress tracking.
                </p>
              </div>
              <Link href="/roadmaps">
                <Button variant="outline" size="sm" className="gap-1.5">
                  All Roadmaps
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {popularRoadmaps.map((rm) => (
                <Link key={rm.id} href={`/roadmaps/${rm.slug}`}>
                  <Card className="h-full transition-all hover:border-primary/50 hover:shadow-md">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <Compass className="h-5 w-5 text-primary" />
                        <Badge variant="secondary">{rm.estimatedWeeks} weeks</Badge>
                      </div>
                      <CardTitle className="mt-3 text-lg">{rm.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">{rm.description}</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Why Alpha Intern + Features */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Why Alpha Intern?
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Everything you need to go from fundamentals to cracking software engineering interviews.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: Layers,
                  title: "Structured Roadmaps",
                  desc: "Zero guesswork. Follow curated phases with topics, courses, and capstone projects.",
                },
                {
                  icon: Code2,
                  title: "DSA Practice Sheet",
                  desc: "Topic-wise problems with revision tracking, editorials, and Monaco code editor.",
                },
                {
                  icon: Bot,
                  title: "AI Learning Mentor",
                  desc: "Switch between Course Assistant, Coding Mentor, and Interview Coach anytime.",
                },
                {
                  icon: Trophy,
                  title: "Interview Readiness",
                  desc: "Curated Python, SQL, OS, DBMS, Networking, and System Design Q&A banks.",
                },
              ].map((item) => (
                <Card key={item.title}>
                  <CardHeader>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="mt-3 text-base">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Coding & AI Preview */}
        <section className="border-t border-border/60 bg-card/30 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 text-primary">
                  <Terminal className="h-5 w-5" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Coding Workspace
                  </span>
                </div>
                <CardTitle className="text-xl">
                  Practice with Monaco Editor
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Write Python, JavaScript, C++, or Java in a distraction-free
                  split-pane workspace with test cases, editorials, and AI hints.
                </p>
                <Link href="/practice/two-sum">
                  <Button variant="outline" size="sm" className="gap-1.5">
                    Try Coding Workspace
                    <FileCode2 className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 text-primary">
                  <Sparkles className="h-5 w-5" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    AI Mentor
                  </span>
                </div>
                <CardTitle className="text-xl">
                  3 Specialized AI Modes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Get instant explanations on course concepts, debug tricky edge
                  cases, or practice mock technical interviews.
                </p>
                <Link href="/ai-mentor">
                  <Button variant="outline" size="sm" className="gap-1.5">
                    Open AI Mentor
                    <BookOpen className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Free vs Premium */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Simple, Transparent Pricing
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Start for free and upgrade when you are ready for full interview acceleration.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {mockPlans.map((plan) => (
                <Card
                  key={plan.id}
                  className={
                    plan.popular ? "border-primary shadow-md" : undefined
                  }
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-xl">{plan.name}</CardTitle>
                      {plan.popular && <Badge>Most Popular</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">{plan.tagline}</p>
                    <div className="pt-2">
                      <span className="text-3xl font-bold">
                        ${plan.monthlyPrice}
                      </span>
                      <span className="text-sm text-muted-foreground">/mo</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <ul className="space-y-2 text-sm">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href="/pricing" className="block pt-2">
                      <Button
                        className="w-full"
                        variant={plan.popular ? "default" : "outline"}
                      >
                        {plan.ctaLabel}
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials (Placeholder) */}
        <section className="border-t border-border/60 bg-card/30 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <Badge variant="secondary">Placeholder Testimonials</Badge>
              <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                Built for Focused Learners
              </h2>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {mockTestimonials.map((t) => (
                <Card key={t.id}>
                  <CardContent className="pt-6 space-y-4">
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                    <div>
                      <p className="text-sm font-semibold">{t.name}</p>
                      <p className="text-xs text-muted-foreground">{t.role}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
              Frequently Asked Questions
            </h2>
            <div className="mt-8 space-y-4">
              {mockFaqs.map((faq) => (
                <Card key={faq.q}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{faq.q}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{faq.a}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-border/60 bg-primary/5 py-16">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to Start Your Engineering Journey?
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Join Alpha Intern today and access structured roadmaps, DSA sheets,
              and your personal AI Mentor.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/register">
                <Button size="lg" className="gap-2">
                  Get Started Free
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/courses">
                <Button size="lg" variant="outline">
                  Browse Courses
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
