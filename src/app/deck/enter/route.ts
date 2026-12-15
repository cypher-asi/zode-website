import { sameDeckOrigin } from "@/features/deck/origin";
import { enterDeck } from "@/features/deck/viewer";

export async function POST(request: Request): Promise<Response> {
  const reply = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  if (!sameDeckOrigin(request)) return reply(403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return reply(415);
  const data = await request.json().catch(() => null);
  try {
    return reply((await enterDeck(data?.email)) ? 204 : 400);
  } catch {
    // A database error may contain submission details; don't log it or return it.
    return reply(503);
  }
}
