import type { Metadata } from "next";
import { JetBrains_Mono, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://cine-vani.vercel.app"),
  title: "CineVani — Hindi & South Indian Movies & Web Series",
  description:
    "Discover Hindi original & Hindi-dubbed movies and web series, including Tamil, Telugu, Malayalam, and Kannada titles across Netflix, Prime Video, and top OTT platforms with IMDb ratings and personal watchlists.",
  openGraph: {
    title: "CineVani — Hindi & South Indian Movies & Web Series",
    description:
      "Discover Hindi original & Hindi-dubbed movies, including Tamil, Telugu, Malayalam, and Kannada cinema across Netflix, Prime Video, and top OTT platforms.",
    url: "https://cine-vani.vercel.app",
    siteName: "CineVani",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#0B0C10] text-[#F4F1EA]">
        {children}
      </body>
    </html>
  );
}
