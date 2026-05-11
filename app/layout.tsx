import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Parivestra QC — Creator Video QC Automation",
  description: "AI-powered video QC automation for influencer marketing campaigns. Auto-approve clean videos, flag issues, reduce manual review by 80%+.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
