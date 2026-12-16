/** Server-safe theme constants: imported by the root layout (a server component) and by `theme.ts`. */

/** The two themes: Eclipse Observatory (dark, the default) and Daylight Astrolabe (light). */
export type ThemeName = "dark" | "light";

export const THEME_KEY = "badra-theme";

/** Browser chrome color per theme (`<meta name="theme-color">`). */
export const THEME_COLOR: Readonly<Record<ThemeName, string>> = { dark: "#07090F", light: "#F5F4F0" };

/**
 * Runs inline in `<head>` before first paint, so the saved theme applies with zero flash: a saved
 * choice in localStorage, otherwise dark. Kept tiny and dependency-free on purpose.
 */
export const THEME_BOOT_SCRIPT = `(function(){var t="dark";try{if(localStorage.getItem("${THEME_KEY}")==="light")t="light"}catch(e){}var d=document.documentElement;d.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",t==="light"?"${THEME_COLOR.light}":"${THEME_COLOR.dark}")})();`;
