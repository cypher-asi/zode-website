/** Single full copy, stored privately and served only after email entry. */
export const DECK_PDF = {
  pathname: "deck/zode-investor-deck-full.pdf",
  filename: "ZODE - Investor deck (confidential).pdf",
} as const;

/** Carries the print's `DECK_PRINT_KEY`, which shows it the full deck (access.ts). */
export const DECK_PRINT_HEADER = "x-zode-deck-print";
