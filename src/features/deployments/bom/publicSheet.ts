/** The entire public contract, shared by the table and Excel writer. */
export interface PublicSheet {
  name: string;
  columns: string[];
  rows: (string | number)[][];
  /** Zero-based indices of heading rows. The first cell holds the heading, others are blank. */
  headings?: Record<number, "phase" | "section">;
}

export const ITEM_COLUMNS = ["Hardware", "Design specification", "Allocation", "Verified part", "Units"];
