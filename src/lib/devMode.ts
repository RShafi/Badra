"use client";

import { useSyncExternalStore } from "react";

/**
 * `?dev=1` turns the QA harness on for this tab (remembered in sessionStorage so it survives
 * client-side navigation); `?dev=0` turns it off. Always false on the server.
 */
const SESSION_KEY = "badra-dev";

function readDevMode(): boolean {
  const flag = new URLSearchParams(window.location.search).get("dev");
  if (flag === "1") window.sessionStorage.setItem(SESSION_KEY, "1");
  if (flag === "0") window.sessionStorage.removeItem(SESSION_KEY);
  return window.sessionStorage.getItem(SESSION_KEY) === "1";
}

const noopSubscribe = () => () => {};

export function useDevMode(): boolean {
  return useSyncExternalStore(noopSubscribe, readDevMode, () => false);
}
