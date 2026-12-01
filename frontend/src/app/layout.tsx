import type { Metadata } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
});

const sans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Superfuel Growth OS",
  description: "Self-improving seller acquisition dashboard for Superfuel AI",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${sans.variable} font-sans antialiased`}>
        <style>{`.font-display{font-family:var(--font-display),Georgia,serif}.font-sans{font-family:var(--font-sans),system-ui,sans-serif}`}</style>
        {children}
      </body>
    </html>
  );
}
