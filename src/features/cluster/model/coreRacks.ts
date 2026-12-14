import { FABRICS, SUPPORT } from "./catalog";
import type { PartKind, Rack, RackPart } from "./types";

export const networkTargetKw = 60;
const rearPdus = ["A1", "A2", "B1", "B2"];
const horizontal = ["B3", "B4", "B5", "A3", "A4", "A5"];

function part(id: string, kind: PartKind, label: string, model: string, uStart: number, uSize: number, kw = 0): RackPart {
  return { id, kind, label, model, uStart, uSize, kw, specs: [] };
}

export function coreCompute(rack: Rack): Rack {
  const nodes = rack.parts.filter(p => p.kind === "gpu").map((p, i) => ({ ...p, uStart: 5 + 4 * i }));
  return {
    ...rack, usedU: 48, rearPdus,
    capacityNote: "48U equipment · no bottom clearance",
    parts: [
      part(`${rack.id}-cdu`, "cdu", "KC0150 CDU", "KC0150", 1, 4),
      ...nodes,
      ...horizontal.map((name, i) => part(`${rack.id}-${name}`, "pdu", `${name} · 2U PDU`, "Horizontal PDU", 37 + 2 * i, 2)),
    ],
  };
}

export function coreNetwork(index: number): Rack {
  const id = `n${index + 1}`;
  const ib = FABRICS.infiniband.compute;
  const parts = [part(`${id}-reserve`, "reserve", "Reserved / blanking", "Blanking", 1, 5)];
  for (let i = 0; i < 3; i++) {
    const n = index * 3 + i + 1;
    parts.push(part(`mgmt-${n}`, "mgmt", `Management server ${n}`, "2U management server", 10 - i * 2, 2, SUPPORT.mgmt.kw));
    parts.push(part(`oob-${n}`, "oob", "OOB · SN2201", SUPPORT.oob.model, 42 - i, 1, SUPPORT.oob.kw));
  }
  for (const kind of ["leaf", "spine"] as const) {
    const count = kind === "leaf" ? 4 : 2;
    for (let i = 0; i < count; i++) {
      const n = index * count + i + 1;
      parts.push(part(`${kind}-${n}`, kind, `IB ${kind} ${n} / Q3400`, ib.model, (kind === "leaf" ? 24 : 32) - 4 * i, 4, ib.kw));
    }
  }
  // Reserve U01–05 for blanking and U43–48 for patching in both cabinets.
  parts.push(
    part(`${id}-storage`, "storageSwitch", "Storage / SN5610", "SN5610", 36, 2, SUPPORT.storageSwitch.kw),
    part(`${id}-inband`, "inBand", "In-band / SN5610", "SN5610", 38, 2, SUPPORT.storageSwitch.kw),
    part(`${id}-patch`, "patching", "Patching / cable management", "Cable management", 43, 6),
  );
  return {
    id, name: index ? "NET-B" : "NET-A", kind: "network", uHeight: 48, usedU: 37,
    capacityNote: "37U equipment + 11U patching / reserve",
    powerNote: `50.45 kW provisional budget · ${networkTargetKw} kW design target per A or B path`,
    row: 0, slot: 0, x: 0, z: 0, facing: 1, feeds: 2, pdusPerFeed: 0,
    parts: parts.sort((a, b) => a.uStart - b.uStart), kw: parts.reduce((sum, p) => sum + p.kw, 0),
  };
}
