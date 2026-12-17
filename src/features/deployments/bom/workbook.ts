import { strToU8, zipSync, type Zippable } from "fflate";
import { ITEM_COLUMNS, type PublicSheet } from "./publicSheet";

const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const pkg = "http://schemas.openxmlformats.org/package/2006";
const spreadsheet = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const mime = "application/vnd.openxmlformats-officedocument.spreadsheetml";

function escapeXml(value: string): string {
  // SpreadsheetML decodes _xHHHH_ sequences after XML entities.
  return value.replace(/_(?=x[0-9a-f]{4}_)/gi, "_x005F_")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function columnName(index: number): string {
  let name = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    name = String.fromCharCode(65 + (n - 1) % 26) + name;
  }
  return name;
}

// Indices into cellXfs below. Heading fills span explicit blank cells, without merges.
const style = { plain: 0, header: 1, phase: 2, section: 3, wrapped: 4, units: 5 } as const;
// Built-in Excel number format 3 is #,##0.
const styles = `<styleSheet xmlns="${spreadsheet}">
  <fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
  <fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${["FF293747", "FF315E76", "FFDCEAF0"].map(rgb => `<fill><patternFill patternType="solid"><fgColor rgb="${rgb}"/><bgColor indexed="64"/></patternFill></fill>`).join("")}</fills>
  <borders count="1"><border/></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="6"><xf xfId="0"/>
    <xf xfId="0" fontId="1" fillId="2" applyFill="1" applyFont="1"/>
    <xf xfId="0" fontId="1" fillId="3" applyFill="1" applyFont="1"/>
    <xf xfId="0" fontId="2" fillId="4" applyFill="1" applyFont="1"/>
    <xf xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf xfId="0" numFmtId="3" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

function worksheet({ columns, rows, headings }: PublicSheet): string {
  const itemSheet = columns.length === ITEM_COLUMNS.length && columns.every((name, i) => name === ITEM_COLUMNS[i]);
  const data = [columns, ...rows].map((row, i) => {
    const heading = headings?.[i - 1];
    const rowStyle = i === 0 ? style.header : heading ? style[heading] : itemSheet ? style.wrapped : style.plain;
    const cells = columns.map((column, j) => {
      const value = row[j] ?? "";
      const cellStyle = rowStyle === style.wrapped && column === "Units" && typeof value === "number" ? style.units : rowStyle;
      const attrs = `r="${columnName(j)}${i + 1}" s="${cellStyle}"`;
      // Inline strings keep identifiers (including leading zeroes) literal, never formulas.
      return typeof value === "number"
        ? `<c ${attrs}><v>${value}</v></c>`
        : `<c ${attrs} t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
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
  const links = [`<Relationship Id="styles" Type="${office}/styles" Target="styles.xml"/>`];
  files["xl/styles.xml"] = strToU8(styles);
  const overrides = [
    `<Override PartName="/xl/workbook.xml" ContentType="${mime}.sheet.main+xml"/>`,
    `<Override PartName="/xl/styles.xml" ContentType="${mime}.styles+xml"/>`,
  ];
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
