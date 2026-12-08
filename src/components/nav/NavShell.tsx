"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { CustomGlyph, type GlyphName } from "@/components/ceramic/CustomGlyph";
import { SurfacePlate } from "@/components/ceramic/SurfacePlate";
import { cn } from "@/lib/cn";
import { VAULTS_PARKED } from "@/lib/featureFlags";

export type Milestone = 0 | 1 | 2 | 3 | 4;

type Tab = { href: string; label: string; glyph: GlyphName; minMilestone: Milestone };

/**
 * SPEC §4: Home and Learn from M0; Roots from M2. The Vaults tab is parked (`VAULTS_PARKED`, v0.1.7):
 * `/battle` still works by direct URL or from the `?dev=1` drawer.
 */
const TABS: readonly Tab[] = [
  { href: "/", label: "Home", glyph: "home", minMilestone: 0 },
  { href: "/learn", label: "Learn", glyph: "learn", minMilestone: 0 },
  { href: "/roots", label: "Roots", glyph: "roots", minMilestone: 2 },
  ...(VAULTS_PARKED ? [] : [{ href: "/battle", label: "Vaults", glyph: "vault", minMilestone: 0 } satisfies Tab]),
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

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

const formatCount = new Intl.NumberFormat("en-US");

function Wordmark({ className }: { className?: string }) {
  return <span className={cn("text-[15px] font-extrabold tracking-[0.16em] text-ink", className)}>BADRA</span>;
}

const show = (value: number | null) => (value === null ? "–" : formatCount.format(value));

/** `ink` undefined: the Ink counter is hidden (the Vault game is parked). */
function Counters({ words, ink, layout }: { words: number | null; ink?: number | null; layout: "inline" | "stacked" }) {
  const hasInk = ink !== undefined;
  if (layout === "inline") {
    return (
      <p className="flex items-center gap-2 text-sm font-semibold whitespace-nowrap text-ink tabular-nums" aria-label={hasInk ? `${show(words)} words, ${show(ink ?? null)} ink` : `${show(words)} words`}>
        <span className="flex items-center gap-1">
          <CustomGlyph name="seed" size={16} className="text-learn" />
          {show(words)} Words
        </span>
        {hasInk ? (
          <>
            <span className="text-divider" aria-hidden>
              ·
            </span>
            <span className="flex items-center gap-1">
              <CustomGlyph name="ink" size={16} className="text-gold-lip" />
              {show(ink ?? null)} Ink
            </span>
          </>
        ) : null}
      </p>
    );
  }
  return (
    <SurfacePlate tone="elevated" padding="sm" className="flex flex-col gap-2 text-sm font-semibold">
      <span className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-ink-muted">
          <CustomGlyph name="seed" size={18} className="text-learn" />
          Words
        </span>
        <span className="text-ink tabular-nums">{show(words)}</span>
      </span>
      {hasInk ? (
        <span className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-ink-muted">
            <CustomGlyph name="ink" size={18} className="text-gold-lip" />
            Ink
          </span>
          <span className="text-ink tabular-nums">{show(ink ?? null)}</span>
        </span>
      ) : null}
    </SurfacePlate>
  );
}

type NavShellProps = {
  children: ReactNode;
  milestone: Milestone;
  /** null until the store has hydrated. */
  words: number | null;
  /** null until hydrated; undefined hides the Ink counter (Vault game parked). */
  ink?: number | null;
  /** Opens the Settings drawer (mobile top bar + PC rail). */
  onOpenSettings?: () => void;
  /** The Dev Mode strip (renders nothing unless Dev Mode is on); lesson routes show their own. */
  devBanner?: ReactNode;
  /** The live 2× Root Mastery Boost pill (renders nothing while no boost runs). */
  boostPill?: ReactNode;
};

export function NavShell({ children, milestone, words, ink, onOpenSettings, devBanner, boostPill }: NavShellProps) {
  const pathname = usePathname();
  const [takeover, setTakeover] = useState(false);
  const fullScreenRoute = FULL_SCREEN_ROUTE.test(pathname);
  const hidden = takeover || fullScreenRoute;
  const tabs = TABS.filter((tab) => milestone >= tab.minMilestone);

  return (
    <NavTakeoverContext.Provider value={setTakeover}>
      {hidden ? null : (
        <>
          {/* Mobile: read-only top bar */}
          <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-divider bg-canvas px-4 lg:hidden">
            <Wordmark />
            <div className="flex min-w-0 items-center gap-2">
              {/* Compact on a phone, so the pill, the counter and Settings share one 390px row. */}
              <span className="flex empty:hidden [&>*]:h-6 [&>*]:px-2 [&>*]:text-[11px]">{boostPill}</span>
              <Counters words={words} ink={ink} layout="inline" />
              <button
                type="button"
                onClick={onOpenSettings}
                disabled={!onOpenSettings}
                aria-label="Settings"
                className="-mr-2 flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted hover:text-ink disabled:opacity-60"
              >
                <CustomGlyph name="settings" size={22} />
              </button>
            </div>
          </header>

          {/* Mobile: pinned labeled bottom tab bar */}
          <nav
            aria-label="Main"
            className="fixed inset-x-0 bottom-0 z-30 border-t border-divider bg-surface-elevated pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden"
          >
            <ul className="mx-auto grid max-w-xl" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
              {tabs.map((tab) => {
                const active = isActive(pathname, tab.href);
                return (
                  <li key={tab.href}>
                    <Link
                      href={tab.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-bold",
                        active ? "text-learn" : "text-ink-muted hover:text-ink",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn("absolute inset-x-6 top-0 h-[3px] rounded-b-full", active ? "bg-learn" : "bg-transparent")}
                      />
                      <CustomGlyph name={tab.glyph} size={24} />
                      {tab.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* PC: fixed 220px left rail */}
          <aside className="fixed inset-y-0 left-0 z-30 hidden w-[220px] flex-col border-r border-divider bg-surface px-4 py-6 lg:flex">
            <Link href="/" className="px-3 pb-6">
              <Wordmark className="text-base" />
            </Link>
            <nav aria-label="Main" className="flex-1">
              <ul className="flex flex-col gap-1">
                {tabs.map((tab) => {
                  const active = isActive(pathname, tab.href);
                  return (
                    <li key={tab.href}>
                      <Link
                        href={tab.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-11 items-center gap-3 rounded-xl border px-3 text-[15px] font-bold",
                          active
                            ? "border-divider bg-surface-elevated text-learn"
                            : "border-transparent text-ink-muted hover:bg-canvas hover:text-ink",
                        )}
                      >
                        <CustomGlyph name={tab.glyph} size={22} />
                        {tab.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="flex flex-col gap-2">
              <div className="flex px-1 empty:hidden">{boostPill}</div>
              <Counters words={words} ink={ink} layout="stacked" />
              <button
                type="button"
                onClick={onOpenSettings}
                disabled={!onOpenSettings}
                className="flex min-h-11 items-center gap-3 rounded-xl border border-transparent px-3 text-[15px] font-bold text-ink-muted hover:bg-canvas hover:text-ink disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent disabled:hover:text-ink-muted"
              >
                <CustomGlyph name="settings" size={22} />
                Settings
              </button>
            </div>
          </aside>
        </>
      )}

      <main
        className={cn(
          "min-h-[100dvh]",
          !hidden && "pt-14 pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pt-0 lg:pb-0 lg:pl-[220px]",
        )}
      >
        {fullScreenRoute ? null : devBanner}
        {/* Full-screen routes own their layout; a takeover (e.g. an open Vault) keeps the page frame. */}
        <div className={cn(!fullScreenRoute && "mx-auto w-full max-w-5xl px-4 py-5 lg:px-8 lg:py-8")}>{children}</div>
      </main>
    </NavTakeoverContext.Provider>
  );
}
