import { strToU8, zipSync, type Zippable } from "fflate";
import type { PublicSheet } from "./publicSheet";

const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const pkg = "http://schemas.openxmlformats.org/package/2006";
const spreadsheet = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const mime = "application/vnd.openxmlformats-officedocument.spreadsheetml";

function escapeXml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function columnName(index: number): string {
  let name = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    name = String.fromCharCode(65 + (n - 1) % 26) + name;
  }
  return name;
}

function worksheet({ columns, rows }: PublicSheet): string {
  const data = [columns, ...rows].map((row, i) => {
    const cells = row.map((value, j) => {
      const ref = `${columnName(j)}${i + 1}`;
      // Inline strings keep identifiers (including leading zeroes) literal, never formulas.
      return typeof value === "number"
        ? `<c r="${ref}"><v>${value}</v></c>`
        : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
    });
    return `<row r="${i + 1}">${cells.join("")}</row>`;
  });
  const widths = columns.map((column, index) => {
    const length = rows.reduce((max, row) => Math.max(max, String(row[index]).length), column.length);
    return `<col min="${index + 1}" max="${index + 1}" width="${Math.min(70, length + 4)}" customWidth="1"/>`;
  });
  const view = '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>';
  return `<worksheet xmlns="${spreadsheet}">${view}<cols>${widths.join("")}</cols><sheetData>${data.join("")}</sheetData></worksheet>`;
}

function relationships(entries: string[]): string {
  return `<Relationships xmlns="${pkg}/relationships">${entries.join("")}</Relationships>`;
}

/** Build only from the visible public tables; safe to import on demand from a download handler. */
export function workbook(sheets: PublicSheet[]): Uint8Array<ArrayBuffer> {
  if (!sheets.length) throw new Error("A workbook needs at least one worksheet.");
  const files: Zippable = {};
  const names: string[] = [];
  const links: string[] = [];
  const overrides = [`<Override PartName="/xl/workbook.xml" ContentType="${mime}.sheet.main+xml"/>`];
  sheets.forEach((sheet, index) => {
    const id = index + 1;
    const path = `worksheets/sheet${id}.xml`;
    files[`xl/${path}`] = strToU8(worksheet(sheet));
    names.push(`<sheet name="${escapeXml(sheet.name)}" sheetId="${id}" r:id="rId${id}"/>`);
    links.push(`<Relationship Id="rId${id}" Type="${office}/worksheet" Target="${path}"/>`);
    overrides.push(`<Override PartName="/xl/${path}" ContentType="${mime}.worksheet+xml"/>`);
  });
  files["[Content_Types].xml"] = strToU8(`<Types xmlns="${pkg}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>${overrides.join("")}</Types>`);
  files["_rels/.rels"] = strToU8(relationships([`<Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/>`]));
  files["xl/workbook.xml"] = strToU8(`<workbook xmlns="${spreadsheet}" xmlns:r="${office}"><sheets>${names.join("")}</sheets></workbook>`);
  files["xl/_rels/workbook.xml.rels"] = strToU8(relationships(links));
  return zipSync(files);
}
