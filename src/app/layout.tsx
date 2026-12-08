import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/shared/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Alpha Intern — Learn. Build. Get Hired.",
    template: "%s | Alpha Intern",
  },
  description:
    "Master data structures, algorithms, backend development, system design, and modern AI engineering through structured roadmaps, hands-on projects, and AI-powered learning.",
  keywords: [
    "Alpha Intern",
    "DSA",
    "Data Structures and Algorithms",
    "System Design",
    "Backend Development",
    "FastAPI",
    "Python",
    "Coding Interview Preparation",
  ],
  openGraph: {
    title: "Alpha Intern — Learn. Build. Get Hired.",
    description:
      "Master the skills that get you hired with structured roadmaps, DSA practice sheets, and AI-powered learning.",
    type: "website",
    siteName: "Alpha Intern",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
