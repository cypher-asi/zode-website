import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { homeDb } from "@/lib/db";
import { submittedEmail } from "./engagement";

const COOKIE = "deck_viewer";
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Always a new session, even for an existing address. Never retrieve history by submission. */
export async function enterDeck(input: unknown): Promise<boolean> {
  const email = submittedEmail.safeParse(input);
  if (!email.success) return false;
  const token = randomBytes(32).toString("hex");
  await homeDb()`insert into deck_sessions (token_hash, email) values (${hash(token)}, ${email.data})`;
  (await cookies()).set(COOKIE, token, {
    path: "/deck", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 86400,
  });
  return true;
}

/** Public correlation ID, not a credential. Check the bearer cookie on every request. */
export async function deckSession(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const [row] = await homeDb()`select id from deck_sessions where token_hash = ${hash(token)} and expires_at > now()`;
  return row?.id ?? null;
}
