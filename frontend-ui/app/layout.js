import { DM_Sans, Caveat, Kalam, Instrument_Serif } from "next/font/google";
import "./globals.css";

const body = DM_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
// Handwriting, used only for notes and sketches.
const hand = Caveat({ subsets: ["latin"], variable: "--font-hand", display: "swap" });
const note = Kalam({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-note", display: "swap" });
// Italic serif, only for the one big word in the landing headline.
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", variable: "--font-serif", display: "swap" });

export const metadata = {
  title: "Alpha Intern | Free placement prep",
  description:
    "Subject-wise learning sheets, curated resources, roadmaps and progress tracking for placement preparation. Free for students.",
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#0a0a0c", viewportFit: "cover" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${body.variable} ${hand.variable} ${note.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
