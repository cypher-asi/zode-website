/** The entire public contract, shared by the table and Excel writer. */
export interface PublicSheet {
  name: string;
  columns: string[];
  rows: (string | number)[][];
}
