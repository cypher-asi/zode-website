import { sameDeckOrigin } from "@/features/deck/origin";
import { deckInterval } from "@/features/deck/engagement";
import { FULL_SLIDES } from "@/features/deck/slides.full";
import { deckSession } from "@/features/deck/viewer";
import { homeDb } from "@/lib/db";

const slides = new Set(FULL_SLIDES.map(({ id }) => id));
const reply = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request): Promise<Response> {
  if (!sameDeckOrigin(request)) return reply(403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return reply(415);
  const parsed = deckInterval.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply(400);
  const { session, visit, event, slide, end, duration } = parsed.data;
  const age = Date.now() - end;
  if (!slides.has(slide) || age < -30_000 || age > 60_000) return reply(400);
  try {
    if (await deckSession() !== session) return reply(403);
    await homeDb()`insert into deck_intervals (session_id, visit_id, event_id, slide_id, started_ms, ended_ms)
      values (${session}, ${visit}, ${event}, ${slide}, ${end - duration}, ${end}) on conflict do nothing`;
    return reply(204);
  } catch {
    // Don't expose session or event details through logs or error bodies.
    return reply(503);
  }
}
