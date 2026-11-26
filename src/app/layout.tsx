import type { Metadata, Viewport } from "next";
import { Amiri, Noto_Naskh_Arabic, Plus_Jakarta_Sans } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-ui",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-calligraphy",
  display: "swap",
});

const notoNaskhArabic = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  variable: "--font-arabic-body",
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
      className={`${plusJakartaSans.variable} ${amiri.variable} ${notoNaskhArabic.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-canvas text-ink">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
