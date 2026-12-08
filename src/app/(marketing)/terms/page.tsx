import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1 mx-auto max-w-4xl px-4 py-16 space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">Terms of Service</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          By accessing Alpha Intern, you agree to use the educational materials,
          coding practice sheets, and AI Mentor responsibly for personal
          learning and interview preparation.
        </p>
      </main>
      <Footer />
    </div>
  );
}
