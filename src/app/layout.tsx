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
  metadataBase: new URL("https://ukkunnes.my.id"),
  title: "MENFESS: Natal UKK UNNES 2026",
  description:
    "Kirim pesan hangat, doa, dan ucapan kasih untuk orang-orang terkasih di perayaan Natal UKK UNNES 2026 bertema Starry Night.",
  alternates: {
    canonical: "/menfess",
  },
  openGraph: {
    title: "MENFESS: Natal UKK UNNES 2026",
    description:
      "Kirim pesan hangat, doa, dan ucapan kasih untuk orang-orang terkasih di perayaan Natal UKK UNNES 2026 bertema Starry Night.",
    url: "https://ukkunnes.my.id/menfess",
    siteName: "Menfess Natal UKK UNNES 2026",
    type: "website",
    images: [
      {
        url: "/menfess/og.png",
        width: 1200,
        height: 630,
        alt: "Menfess Natal UKK UNNES 2026, tema Starry Night",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "MENFESS: Natal UKK UNNES 2026",
    description:
      "Kirim pesan hangat, doa, dan ucapan kasih untuk orang-orang terkasih di perayaan Natal UKK UNNES 2026 bertema Starry Night.",
    images: ["/menfess/og.png"],
  },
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
      <body className="min-h-full flex flex-col bg-[#161d39] text-[#d6e6e6] selection:bg-[#d8cf74]/30 selection:text-[#f6f1ad]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
