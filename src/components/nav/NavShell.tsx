"use client";

import { LayoutGroup, motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { CustomGlyph } from "@/components/ceramic/CustomGlyph";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/motion";
import { VAULTS_PARKED } from "@/lib/featureFlags";

export type Milestone = 0 | 1 | 2 | 3 | 4;

type Tab = { href: string; label: string; minMilestone: Milestone; match: (pathname: string) => boolean };

/**
 * SPEC §4: the Journey (Home and `/learn`, one workspace) from M0; the Root Codex from M2. The Vaults tab is
 * parked (`VAULTS_PARKED`, v0.1.7): `/battle` still works by direct URL or from the `?dev=1` drawer.
 */
const TABS: readonly Tab[] = [
  { href: "/", label: "Journey", minMilestone: 0, match: (p) => p === "/" || p === "/learn" },
  { href: "/roots", label: "Root Codex", minMilestone: 2, match: (p) => p === "/roots" || p.startsWith("/roots/") },
  ...(VAULTS_PARKED
    ? []
    : [{ href: "/battle", label: "Vaults", minMilestone: 0, match: (p: string) => p.startsWith("/battle") } satisfies Tab]),
];

/** Full-screen routes where the shell steps aside entirely (SPEC §3). */
const FULL_SCREEN_ROUTE = /^\/learn\/[^/]+/;

const NavTakeoverContext = createContext<(active: boolean) => void>(() => {});

/** Hide the shell while `active` (e.g. an open Vault). Restores it on unmount. */
export function useNavTakeover(active: boolean) {
  const setTakeover = useContext(NavTakeoverContext);
  useEffect(() => {
    setTakeover(active);
    return () => setTakeover(false);
  }, [active, setTakeover]);
}

/** The Badra mark: a full moon (badr) over a gold seed, drawn in the theme's ink. */
export function BadraMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden className="shrink-0">
      <rect width="26" height="26" rx="7" fill="var(--ink)" />
      <circle cx="13" cy="13" r="6.5" fill="none" stroke="var(--canvas)" strokeWidth="2" />
      <circle cx="15.5" cy="11" r="4.6" fill="var(--ink)" />
      <circle cx="13" cy="19.5" r="1.3" fill="var(--gold-lip)" />
    </svg>
  );
}

const formatCount = new Intl.NumberFormat("en-US");

type NavShellProps = {
  children: ReactNode;
  milestone: Milestone;
  /** null until the store has hydrated. */
  words: number | null;
  /** null until hydrated; undefined hides the Ink counter (Vault game parked). */
  ink?: number | null;
  /** Opens the Settings drawer (theme, sound, Dev Mode) from the top bar's utility button. */
  onOpenSettings?: () => void;
  /** The Dev Mode strip (renders nothing unless Dev Mode is on); lesson routes show their own. */
  devBanner?: ReactNode;
  /** The live 2× Root Mastery Boost pill (renders nothing while no boost runs). */
  boostPill?: ReactNode;
};

/**
 * The app shell: one slim 56px top bar on every size (Badra mark, the Journey / Root Codex switcher, the live
 * 2× Mastery pill and the settings button). Lessons run full-screen and hide it.
 */
export function NavShell({ children, milestone, words, ink, onOpenSettings, devBanner, boostPill }: NavShellProps) {
  const pathname = usePathname();
  const [takeover, setTakeover] = useState(false);
  const fullScreenRoute = FULL_SCREEN_ROUTE.test(pathname);
  const hidden = takeover || fullScreenRoute;
  const tabs = TABS.filter((tab) => milestone >= tab.minMilestone);
  const countLabel =
    words === null ? undefined : ink === undefined ? `${formatCount.format(words)} words` : `${formatCount.format(words)} words, ${formatCount.format(ink ?? 0)} ink`;

  return (
    <NavTakeoverContext.Provider value={setTakeover}>
      {hidden ? null : (
        <header className="fixed inset-x-0 top-0 z-30 h-14 border-b border-divider bg-canvas" data-qa="top-bar">
          <div className="mx-auto flex h-full w-full max-w-[1320px] items-center gap-2.5 px-3.5 sm:gap-5 sm:px-5 lg:px-8">
            <Link href="/" className="flex shrink-0 items-center gap-2.5 rounded-lg" aria-label="Badra home">
              <BadraMark />
              <span className="hidden text-base font-extrabold tracking-[-0.03em] text-ink sm:inline">Badra</span>
            </Link>

            <LayoutGroup id="main-nav">
              <nav aria-label="Main" className="min-w-0">
                <ul className="flex rounded-full border border-divider bg-surface p-[3px]">
                  {tabs.map((tab) => {
                    const active = tab.match(pathname);
                    return (
                      <li key={tab.href} className="relative">
                        {active ? (
                          <motion.span
                            layoutId="main-nav-pill"
                            transition={SPRING}
                            aria-hidden
                            className="absolute inset-0 rounded-full bg-surface-elevated edge-light"
                          />
                        ) : null}
                        <Link
                          href={tab.href}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "relative z-[1] flex h-8 items-center rounded-full px-3 text-[13px] font-semibold whitespace-nowrap transition-colors duration-200 sm:px-3.5",
                            active ? "text-ink" : "text-ink-muted hover:text-ink",
                          )}
                        >
                          {tab.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </LayoutGroup>

            <div className="ml-auto flex min-w-0 items-center gap-2">
              {/* Compact on a phone, so the pill and the settings button share one 390px row. */}
              <span className="flex empty:hidden max-sm:[&>*]:h-7 max-sm:[&>*]:px-2 max-sm:[&>*]:text-[11px]">{boostPill}</span>
              {countLabel ? (
                <span className="hidden text-[13px] font-semibold whitespace-nowrap text-ink-muted tabular-nums lg:inline" data-qa="word-count">
                  {countLabel}
                </span>
              ) : null}
              <button
                type="button"
                onClick={onOpenSettings}
                disabled={!onOpenSettings}
                aria-label="Settings"
                data-qa="open-settings"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-ink disabled:opacity-60"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-divider bg-surface">
                  <CustomGlyph name="settings" size={18} />
                </span>
              </button>
            </div>
          </div>
        </header>
      )}

      <main className={cn("min-h-[100dvh]", !hidden && "pt-14 pb-[env(safe-area-inset-bottom)]")}>
        {fullScreenRoute ? null : devBanner}
        {/* Full-screen routes own their layout; a takeover (e.g. an open Vault) keeps the page frame. */}
        <div className={cn(!fullScreenRoute && "mx-auto w-full max-w-[1320px] px-3.5 py-4 sm:px-5 lg:px-8 lg:py-6")}>{children}</div>
      </main>
    </NavTakeoverContext.Provider>
  );
}
