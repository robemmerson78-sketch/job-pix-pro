import { useEffect, useState } from "react";

/** Browser connectivity hint only; it does not claim that the AI service is reachable. */
export function useOnlineStatus() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  return online;
}

export const OFFLINE_AI_MESSAGE =
  "You're offline. AI features need a connection; your saved jobs and documents still work on this device.";

export function aiFailureMessage(error: unknown, fallback: string) {
  if (typeof navigator !== "undefined" && !navigator.onLine) return OFFLINE_AI_MESSAGE;
  const message = error instanceof Error ? error.message : "";
  if (
    error instanceof TypeError ||
    /failed to fetch|networkerror|network request failed/i.test(message)
  ) {
    return "The AI service couldn't be reached. Your job is unchanged; check your connection and try again.";
  }
  return message || fallback;
}
