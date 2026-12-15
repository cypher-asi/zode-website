import type { z } from "zod";
import { MAX_INTERVAL_MS, type deckInterval } from "./engagement";

type Interval = z.infer<typeof deckInterval>;

function postInterval(interval: Interval) {
  // keepalive lets the final small write outlive navigation. Delivery is best effort.
  void fetch("/deck/interval", {
    method: "POST", credentials: "same-origin", mode: "same-origin", referrerPolicy: "strict-origin", keepalive: true,
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(interval),
  }).catch(() => {});
}

/** One instance per page opening. Pausing (including effect cleanup) never resets its visit. */
export function createDeckTracker(session: string, send = postInterval, now = Date.now, uuid = () => crypto.randomUUID()) {
  let visit: string | null = null;
  let active: { slide: string; start: number } | null = null;

  function update(slide: string | null, visible: boolean, focused: boolean) {
    const end = now();
    if (active && visit && end > active.start) {
      send({ session, visit, event: uuid(), slide: active.slide, end, duration: Math.min(end - active.start, MAX_INTERVAL_MS) });
    }
    if (!visit && visible && slide) {
      visit = uuid();
      send({ session, visit, event: uuid(), slide, end, duration: 0 });
    }
    active = visible && focused && slide ? { slide, start: end } : null;
  }
  return { update, pause: () => update(null, false, false) };
}

export function watchDeckSlide(tracker: ReturnType<typeof createDeckTracker>, slide: string) {
  let pageHidden = false;
  const sync = () => tracker.update(slide, !pageHidden && document.visibilityState === "visible", document.hasFocus());
  const hide = () => { pageHidden = true; tracker.pause(); };
  const show = () => { pageHidden = false; sync(); };
  sync();
  const timer = window.setInterval(sync, 10_000);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("focus", sync);
  window.addEventListener("blur", tracker.pause);
  window.addEventListener("pagehide", hide);
  window.addEventListener("pageshow", show);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("focus", sync);
    window.removeEventListener("blur", tracker.pause);
    window.removeEventListener("pagehide", hide);
    window.removeEventListener("pageshow", show);
    tracker.pause();
  };
}
