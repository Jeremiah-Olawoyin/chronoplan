import type { Metadata } from "next";
import { Syne, Manrope } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";

const syne = Syne({
  subsets: ["latin"],
  display: "optional",
  weight: ["400", "700", "800"],
  variable: "--font-syne",
});

const manrope = Manrope({
  subsets: ["latin"],
  display: "optional",
  weight: ["400", "600", "700"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  title: "ChronoPlan | Organize Your Day Easily",
  description:
    "An algorithmic, priority-driven daily activity planner that automatically slots flexible tasks into your calendar gaps.",
};

/* eslint-disable @next/next/google-font-display */
/* eslint-disable @next/next/no-page-custom-font */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${syne.variable} ${manrope.variable}`}>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0"
          rel="stylesheet"
        />
      </head>
      <body className="font-body-md text-on-background antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
