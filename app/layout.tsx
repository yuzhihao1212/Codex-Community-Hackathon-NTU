import type { Metadata } from "next";
import { Familjen_Grotesk, Newsreader } from "next/font/google";
import "./globals.css";

// Sans for the interface and the AI. Serif only for words taken from a student's project.
const sans = Familjen_Grotesk({ variable: "--font-sans", subsets: ["latin"] });
const serif = Newsreader({ variable: "--font-serif", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Counterpart",
  description: "Compare two projects against a brief. You judge first, AI argues both sides, a professor has the last word.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
