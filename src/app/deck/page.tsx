import type { Metadata } from "next";
import { Suspense } from "react";
import { isDeckPrint } from "@/features/deck/access";
import { Deck } from "@/features/deck/Deck";
import { DeckGate } from "@/features/deck/DeckGate";
import { deckSession } from "@/features/deck/viewer";
import { FULL_SLIDES as slides } from "@/features/deck/slides.full";
import { getPolicyMap } from "@/features/deck/policy";

const DESCRIPTION =
  "ZODE's investor presentation: factory-made AI data centers, online in 120 days and selling compute through offtake, merchant and token sales.";

export const metadata: Metadata = {
  title: "Investor deck | ZODE",
  description: DESCRIPTION,
  openGraph: { title: "ZODE investor deck", description: DESCRIPTION },
  // Shared by link from Resources, but kept out of search.
  robots: { index: false, follow: false },
  // A data room's share token can ride in the address (`?room=`); its outbound links mustn't pass it on.
  referrer: "no-referrer",
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

/**
 * The investor deck, a resource linked from the footer and header menus.
 * Lives outside the `(site)` group, like /compute-model, so the slides fill
 * the viewport without the landscape footer. `?slide=N` (1-based) opens it on
 * a given slide, so shared links land where they were copied.
 */
export default function DeckPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={null}>
      <DeckAtSlide searchParams={searchParams} />
    </Suspense>
  );
}

/** The policy slide's map comes from the tracker tables; without them the slide says so and the rest of the deck stands. */
async function DeckAtSlide({ searchParams }: { searchParams: SearchParams }) {
  const { slide, room: roomParam } = await searchParams;
  const room = typeof roomParam === "string" ? roomParam : undefined;
  const print = await isDeckPrint();
  const session = print ? null : await deckSession();
  if (!print && !session) return <DeckGate />;

  const policy = await getPolicyMap().catch((error: unknown) => {
    console.error("[deck] policy tracker unavailable", error);
    return null;
  });
  const requested = typeof slide === "string" ? Number.parseInt(slide, 10) : 1;
  const initial = Number.isFinite(requested) ? Math.min(Math.max(requested, 1), slides.length) - 1 : 0;

  const pdfHref = room ? `/deck/pdf?${new URLSearchParams({ room })}` : "/deck/pdf";

  return <Deck session={session} slides={slides} initialSlide={initial} policy={policy} pdfHref={pdfHref} />;
}
