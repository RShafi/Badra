"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CustomGlyph } from "@/components/ceramic/CustomGlyph";
import { CrescentSeedMark, CrescentSunIcon, SkyLayer } from "@/components/observatory/Celestial";
import { ATLAS_UI } from "@/data/promptTemplates";
import { TAB_MILESTONE } from "@/engine/milestones";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/motion";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { whisperIn } from "@/lib/routeTransitions";
import { setTheme, useTheme, type ThemeName } from "@/lib/theme";
import { useTransitionStore } from "@/lib/transitionStore";
import { useDevModeStore } from "@/store/devMode";

export type Milestone = 0 | 1 | 2 | 3 | 4;

type Tab = { href: string; label: string; minMilestone: Milestone; match: (pathname: string) => boolean };

/**
 * SPEC §4: the Journey (Home and `/learn`, one workspace) from M0; the Root Codex and the Atlas from M2. The Vaults tab is
 * parked (`VAULTS_PARKED`, v0.1.7): `/battle` still works by direct URL or from the `?dev=1` drawer.
 */
const TABS: readonly Tab[] = [
  { href: "/", label: "Journey", minMilestone: 0, match: (p) => p === "/" || p === "/learn" },
  { href: "/roots", label: "Root Codex", minMilestone: 2, match: (p) => p === "/roots" || p.startsWith("/roots/") },
  { href: "/atlas", label: ATLAS_UI.tab, minMilestone: TAB_MILESTONE.atlas, match: (p) => p === "/atlas" },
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

/** The Badra mark: a crescent holding a gold seed (the Celestial Observatory mark). */
export function BadraMark({ size = 34 }: { size?: number }) {
  return <CrescentSeedMark size={size} />;
}

const formatCount = new Intl.NumberFormat("en-US");

type NavShellProps = {
  children: ReactNode;
  milestone: Milestone;
  /** null until the store has hydrated. */
  words: number | null;
  /** null until hydrated; undefined hides the Ink counter (Vault game parked). */
  ink?: number | null;
  /** Opens the Settings drawer (sound, auto-play, language tier, Dev tools) from the appearance popover. */
  onOpenSettings?: () => void;
  /** The Dev Mode strip (renders nothing unless Dev Mode is on); lesson routes show their own. */
  devBanner?: ReactNode;
  /** The live 2× Root Mastery Boost pill (renders nothing while no boost runs). */
  boostPill?: ReactNode;
};

/**
 * The app shell: a floating 52px glass pill centered at the top (the Badra mark, the Journey / Root Codex
 * switcher with a sliding pill, the live `2× Mastery · MM:SS` pill and the crescent-sun appearance button), the
 * fixed sky behind every screen, and a 1440px content frame. Lessons run full-screen and hide the header.
 */
export function NavShell({ children, milestone, words, ink, onOpenSettings, devBanner, boostPill }: NavShellProps) {
  const pathname = usePathname();
  const [takeover, setTakeover] = useState(false);
  const fullScreenRoute = FULL_SCREEN_ROUTE.test(pathname);
  const hidden = takeover || fullScreenRoute;
  const tabs = TABS.filter((tab) => milestone >= tab.minMilestone);
  const view = useRef<HTMLDivElement>(null);
  const lastPath = useRef(pathname);

  // Whisper Crossfade: switching Journey <-> Root Codex fades the main view in with a 6px settle while the header
  // (and its sliding pill) stays put. Runs before paint, on the view only, and leaves no inline style behind.
  useLayoutEffect(() => {
    const from = lastPath.current;
    lastPath.current = pathname;
    const fromTab = TABS.find((t) => t.match(from));
    const toTab = TABS.find((t) => t.match(pathname));
    if (!fromTab || !toTab || fromTab === toTab) return;
    useTransitionStore.getState().setIntent("tab");
    const animation = whisperIn(view.current);
    if (animation) animation.onfinish = () => useTransitionStore.getState().takeIntent();
  }, [pathname]);

  const countLabel =
    words === null ? undefined : ink === undefined ? `${formatCount.format(words)} words` : `${formatCount.format(words)} words, ${formatCount.format(ink ?? 0)} ink`;

  return (
    <NavTakeoverContext.Provider value={setTakeover}>
      <SkyLayer />
      {hidden ? null : (
        <header className="pointer-events-none fixed inset-x-0 top-2.5 z-30 flex justify-center px-3 sm:top-3.5" data-qa="top-bar">
          <nav
            aria-label="Main"
            className="glass group/nav pointer-events-auto relative flex h-[52px] w-full items-center justify-between gap-1.5 rounded-full pr-2 pl-[9px] sm:w-auto sm:justify-start sm:gap-2.5"
          >
            {/* On a phone, while the 2× pill runs, the mark steps aside so the three tabs and the pill fit (Journey still leads home). */}
            <Link href="/" className="flex shrink-0 items-center rounded-full max-sm:group-has-[[data-qa=boost-pill]]/nav:hidden" aria-label="Badra home">
              <BadraMark />
            </Link>

            <LayoutGroup id="main-nav">
              <ul className="flex min-w-0 rounded-full bg-well p-[3px]">
                {tabs.map((tab) => {
                  const active = tab.match(pathname);
                  return (
                    <li key={tab.href} className="relative">
                      {active ? (
                        <motion.span
                          layoutId="main-nav-pill"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          aria-hidden
                          className="absolute inset-0 rounded-full bg-[var(--ind)] shadow-[var(--ind-sh)]"
                        />
                      ) : null}
                      <Link
                        href={tab.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative z-[1] flex h-9 items-center rounded-full px-3 text-[13.5px] font-semibold whitespace-nowrap transition-colors duration-200 max-sm:group-has-[[data-qa=boost-pill]]/nav:px-2 sm:px-3.5",
                          active ? "text-ink" : "text-mut hover:text-ink",
                        )}
                      >
                        {tab.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </LayoutGroup>

            <span className="flex empty:hidden">{boostPill}</span>
            <AppearanceMenu onOpenSettings={onOpenSettings} countLabel={countLabel} />
          </nav>
        </header>
      )}

      <main className={cn("min-h-[100dvh]", !hidden && "pt-[76px] pb-[env(safe-area-inset-bottom)] sm:pt-[84px]")}>
        {fullScreenRoute ? null : devBanner}
        {/* Full-screen routes own their layout; a takeover (e.g. an open Vault) keeps the page frame. */}
        <div ref={view} className={cn(!fullScreenRoute && "mx-auto w-full max-w-[1440px] px-4 pb-8 sm:px-6 lg:pb-6")} data-qa="main-view">
          {children}
        </div>
      </main>
    </NavTakeoverContext.Provider>
  );
}

const THEMES: ReadonlyArray<{ value: ThemeName; label: string }> = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
];

/**
 * The crescent-sun button and its glass popover: Dark / Light (saved on this device), the word count, a way into
 * the full Settings (sound, auto-play, language tier) and, once revealed, the Dev Mode switch.
 */
function AppearanceMenu({ onOpenSettings, countLabel }: { onOpenSettings?: () => void; countLabel?: string }) {
  const [open, setOpen] = useState(false);
  const theme = useTheme();
  const toolsRevealed = useDevModeStore((s) => s.toolsRevealed || s.devMode);
  const devMode = useDevModeStore((s) => s.devMode);
  const toggleDevMode = useDevModeStore((s) => s.toggleDevMode);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Appearance and settings"
        aria-expanded={open}
        aria-haspopup="dialog"
        data-qa="appearance-trigger"
        className="satin-press flex h-9 w-9 items-center justify-center rounded-full border border-line text-mut transition-colors hover:text-ink"
      >
        <CrescentSunIcon />
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            role="dialog"
            aria-label="Appearance"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={SPRING}
            className="glass absolute top-[calc(100%+14px)] -right-2 z-40 flex w-[248px] flex-col gap-3 rounded-2xl p-3"
            data-qa="appearance-menu"
          >
            <div>
              <p className="mb-2 text-[12.5px] font-semibold text-mut">Appearance</p>
              <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Appearance">
                {THEMES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    role="radio"
                    aria-checked={theme === t.value}
                    onClick={() => setTheme(t.value)}
                    data-qa={`theme-${t.value}`}
                    className={cn(
                      "satin-press min-h-10 rounded-xl border text-[13.5px] font-semibold",
                      theme === t.value ? "border-transparent bg-cta text-cta-ink shadow-[var(--cta-sh)]" : "border-line text-ink hover:bg-hover",
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            {toolsRevealed ? (
              <button
                type="button"
                role="switch"
                aria-checked={devMode}
                onClick={toggleDevMode}
                className="flex min-h-10 items-center justify-between rounded-xl border border-line px-3 text-[13.5px] font-semibold text-ink hover:bg-hover"
                data-qa="appearance-dev-mode"
              >
                Dev Mode (Unlock All)
                <span aria-hidden className={cn("relative h-5 w-9 rounded-full transition-colors", devMode ? "bg-cta" : "bg-well border border-line")}>
                  <span className={cn("absolute top-0.5 h-3.5 w-3.5 rounded-full transition-[left]", devMode ? "left-[18px] bg-cta-ink" : "left-0.5 bg-mut")} />
                </span>
              </button>
            ) : null}
            <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5">
              {countLabel ? (
                <span className="text-[12.5px] font-semibold text-mut tabular-nums" data-qa="word-count">
                  {countLabel}
                </span>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenSettings?.();
                }}
                disabled={!onOpenSettings}
                className="flex min-h-10 items-center gap-1.5 rounded-xl px-2 text-[13.5px] font-semibold text-ink underline decoration-line2 underline-offset-4 hover:decoration-ink disabled:opacity-50"
                data-qa="open-settings"
              >
                <CustomGlyph name="settings" size={16} />
                Settings
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
