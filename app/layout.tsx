import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Font Inter — lebih cocok untuk website profesional/bisnis
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "PIPHT RENT — Rental HT & Walkie Talkie Profesional",
  description:
    "Sewa HT (Handy Talky / Walkie Talkie) untuk event, proyek, keamanan, dan operasional. Harga terbaik, unit siap pakai, pengiriman cepat.",
  keywords: ["rental HT", "sewa walkie talkie", "rental handy talky", "sewa HT event"],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col font-sans antialiased bg-white text-gray-900">
        {children}
      </body>
    </html>
  );
}
