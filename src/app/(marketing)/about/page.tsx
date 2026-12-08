import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1 mx-auto max-w-4xl px-4 py-16 space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">About Alpha Intern</h1>
        <p className="text-muted-foreground leading-relaxed">
          Alpha Intern is a modern coding and engineering education platform
          built to help students and developers master Data Structures,
          Algorithms, Backend Development, System Design, and Generative AI.
        </p>
        <Card className="p-6 space-y-2">
          <h2 className="text-lg font-semibold">Our Mission</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Replace scattered tutorials with structured roadmaps, practical
            coding sheets, and AI-powered mentorship — so every learner can
            build real skills and get hired.
          </p>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
