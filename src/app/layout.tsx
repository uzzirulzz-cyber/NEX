import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://nextradepro.top"),
  title: "NEXTRADEPRO — Cryptocurrency Trading",
  description:
    "NEXTRADEPRO — Trade Bitcoin, Ethereum and 10+ cryptocurrencies with up to 50% returns. Bollinger Bands, Moving Averages, and Support/Resistance pattern analysis for registered traders.",
  keywords: [
    "NEXTRADEPRO", "cryptocurrency", "trading", "bitcoin", "ethereum",
    "binary options", "crypto exchange", "BTC", "ETH", "trading platform",
  ],
  authors: [{ name: "NEXTRADEPRO" }],
  openGraph: {
    title: "NEXTRADEPRO — Cryptocurrency Trading",
    description: "Trade crypto smarter with up to 50% returns. Pattern analysis locked to registered traders.",
    url: "https://nextradepro.top",
    siteName: "NEXTRADEPRO",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "NEXTRADEPRO — Cryptocurrency Trading",
    description: "Trade crypto smarter with up to 50% returns.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
