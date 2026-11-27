import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { CrewConnectProvider } from "@/hooks/useCrewConnectStore";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "CrewConnect — Need Workers? Share Workers.",
  description: "Minimal B2B workforce exchange platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-white text-[#101828] font-sans">
        <CrewConnectProvider>{children}</CrewConnectProvider>
      </body>
    </html>
  );
}
