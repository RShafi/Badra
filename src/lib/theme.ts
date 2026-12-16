"use client";

import { useSyncExternalStore } from "react";

import { THEME_COLOR, THEME_KEY, type ThemeName } from "./themeBoot";

export type { ThemeName } from "./themeBoot";

function read(): ThemeName {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

/** Apply and save a theme (the attribute drives every token in `globals.css`). */
export function setTheme(theme: ThemeName) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private mode: the choice still applies for this visit.
  }
}

/** The current theme. The server snapshot is the default (dark), so hydration never mismatches. */
export function useTheme(): ThemeName {
  return useSyncExternalStore(subscribe, read, () => "dark");
}
