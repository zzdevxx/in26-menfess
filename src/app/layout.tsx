import type { Metadata } from "next";
import { Cinzel, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/ToastProvider";

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "MENFESS — NATAL UKK UNNES 2026",
  description:
    "Kirim pesan hangat, doa, dan ucapan kasih untuk orang-orang terkasih di perayaan Natal UKK UNNES 2026 bertema Starry Night.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${cinzel.variable} ${plusJakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#131a36] text-[#D6E5E5] selection:bg-[#D8CE73]/30 selection:text-[#F5F1AD]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
