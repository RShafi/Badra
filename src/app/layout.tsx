import type { Metadata, Viewport } from "next";
import { Amiri, Noto_Naskh_Arabic, Plus_Jakarta_Sans } from "next/font/google";
import { NavShell, type Milestone } from "@/components/nav/NavShell";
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

/**
 * Sprint 0 shell preview: every tab visible so the shell can be verified.
 * S1-04/S1-05 replace this with the store-derived milestone (Milestone 0 shows Home + Learn only).
 */
const SHELL_PREVIEW_MILESTONE: Milestone = 4;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${amiri.variable} ${notoNaskhArabic.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-canvas text-ink">
        <NavShell milestone={SHELL_PREVIEW_MILESTONE} words={0} ink={0}>
          {children}
        </NavShell>
      </body>
    </html>
  );
}
