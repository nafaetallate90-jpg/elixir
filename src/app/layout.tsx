import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ÉLIXIR | عطور فاخرة | Luxury Perfumes",
  description: "مجموعة حصرية من العطور الفاخرة | Discover an exclusive collection of luxury perfumes crafted for the refined individual.",
  keywords: ["luxury perfumes", "عطور فاخرة", "premium fragrances", "designer perfumes", "men's cologne", "women's perfume"],
  authors: [{ name: "ÉLIXIR" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "ÉLIXIR | عطور فاخرة | Luxury Perfumes",
    description: "مجموعة حصرية من العطور الفاخرة",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;700&display=swap" rel="stylesheet" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#0A0A0A] text-[#F5F0E8] noise-bg`}
        style={{ fontFamily: "'Tajawal', 'DejaVu Sans', 'Geist', sans-serif" }}
      >
        {children}
      </body>
    </html>
  );
}
