"use client";

import { useSyncExternalStore } from "react";
import { getAudioStatus, getServerAudioStatus, subscribeAudioStatus, type AudioStatus } from "@/lib/audio";

/** Live audio status: `blocked` (autoplay refused, tap the Speaker) and `noArabicVoice`. */
export function useAudioStatus(): AudioStatus {
  return useSyncExternalStore(subscribeAudioStatus, getAudioStatus, getServerAudioStatus);
}
