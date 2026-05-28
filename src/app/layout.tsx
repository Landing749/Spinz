import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title:       "SPINZ — Competitive Table Tennis Platform",
  description: "Rank up. Compete. Dominate. The ultimate table tennis ecosystem.",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        {/* Preconnect for Google Fonts (already imported in globals.css) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
