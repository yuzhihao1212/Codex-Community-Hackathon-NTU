import type { Metadata } from "next";
import "./globals.css";
import "./studio.css";

// Fonts come from the system (Avenir Next on a Mac), so the page needs no network to look right.
export const metadata: Metadata = {
  title: "Point of You",
  description: "Compare two projects against a brief. You judge first, AI argues both sides, and a professor can weigh in.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
