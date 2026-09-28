import type { Metadata, Viewport } from "next";
import "./globals.css";
import LayoutWrapper from "@/components/LayoutWrapper";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0F172A",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://vacancyservices.com"),
  title: "VacancyServices | AI-Powered Job Search with Match Scoring",
  description: "Find your dream job 10x faster. Upload your resume and get instant match scores for thousands of developer, designer, and business roles in India's top startups.",
  keywords: ["jobs in india", "ai matching", "job search", "software engineer jobs", "startup jobs", "resume scoring"],
  openGraph: {
    title: "VacancyServices - The Future of Job Searching",
    description: "Get instant AI Match Scores for every job listing. Stop applying blindly.",
    url: "https://vacancyservices.com",
    siteName: "VacancyServices",
    images: [
      {
        url: "/og-image.png", // Make sure to place an image at public/og-image.png
        width: 1200,
        height: 630,
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "VacancyServices | AI-Powered Job Search",
    description: "Find the jobs that actually fit you with AI Match Scoring.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </head>
      <body className="font-sans antialiased text-slate-800">
        <LayoutWrapper>
          {children}
        </LayoutWrapper>
      </body>
    </html>
  );
}
