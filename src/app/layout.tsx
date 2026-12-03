import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LabLog — Pre-Flight Rubric Auditor",
  description:
    "Automated lab report & rubric pre-flight checker. In-memory analysis only — nothing is stored.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
