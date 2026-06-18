import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SecureScan AI | Actionable Website Security for Growing Businesses",
  description: "Identify common security issues, verify domain ownership, crawl public pages, scan security headers, examine SSL certificates, and download actionable vulnerability reports without an expensive penetration tester.",
  keywords: ["website scanner", "security scanner", "website vulnerability check", "SSL cert checker", "OWASP top 10", "security header scanner", "startup security"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full scroll-smooth">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-full flex flex-col antialiased">
        {children}
      </body>
    </html>
  );
}
