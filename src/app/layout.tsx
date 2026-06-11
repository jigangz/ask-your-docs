import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Ask Your Docs — Answers with receipts",
  description:
    "Turn any PDF, handbook, or contract into an assistant that answers with cited sources — and honestly says 'I don't know' when the answer isn't there.",
  openGraph: {
    title: "Ask Your Docs — Answers with receipts",
    description:
      "Document Q&A with citations on every answer. No hallucinations, no guessing.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`}>
      <head>
        <link
          href="https://api.fontshare.com/v2/css?f[]=satoshi@500,700,900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="grain min-h-full flex flex-col">{children}</body>
    </html>
  );
}
