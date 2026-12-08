import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1 mx-auto max-w-4xl px-4 py-16 space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">Privacy Policy</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Alpha Intern respects your privacy. In this frontend preview, all
          learning progress, bookmarks, and notes are stored locally in your
          browser&apos;s localStorage and are never transmitted to external
          servers.
        </p>
      </main>
      <Footer />
    </div>
  );
}
