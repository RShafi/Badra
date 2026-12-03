import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Scheherazade_New } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-ui",
  display: "swap",
});

/** The one Arabic face (v0.1.7): tall, open Naskh with generous harakat room for learners. */
const scheherazadeNew = Scheherazade_New({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Badra", template: "%s · Badra" },
  description: "Grow everyday Arabic from its roots.",
};

export const viewport: Viewport = {
  themeColor: "#F7F3EA",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${scheherazadeNew.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-canvas text-ink">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
