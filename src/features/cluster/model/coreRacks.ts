import { coreDlc } from "./coreDlc";
import { FABRICS, SUPPORT } from "./catalog";
import type { PartKind, Rack, RackPart } from "./types";

export const networkTargetKw = 60;
const rearPdus = ["A1", "A2", "B1", "B2"];
const horizontal = ["B3", "B4", "B5", "A3", "A4", "A5"];

function part(id: string, kind: PartKind, label: string, model: string, uStart: number, uSize: number, kw = 0): RackPart {
  return { id, kind, label, model, uStart, uSize, kw, specs: [] };
}

export function coreCompute(rack: Rack, supermicro: boolean): Rack {
  const nodes = rack.parts.filter(p => p.kind === "gpu").map((p, i): RackPart => ({
    ...p, uStart: 5 + 4 * i,
    ...(supermicro ? {
      model: coreDlc.label, uSize: 4,
      specs: [
        ["GPUs", "NVIDIA HGX B300 · 8 GPUs"],
        ["CPUs", "Dual Intel Xeon 6700-series supported; installed SKUs unconfirmed"],
        ["Cooling", "Cold plates on CPUs, GPUs and NVSwitches"],
      ] as const,
    } : {}),
  }));
  return {
    ...rack, usedU: 48, rearPdus,
    ...(supermicro ? { powerNote: coreDlc.warning } : {}),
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

// OOB demand is fixed for the cluster; NET-C shares the management network.
export const coreOob = 10;

/** Revised storage-free CORE: split each HA pair across NET-A/B and protect
 * the same U01–05 blanking and U43–48 patching as the original elevations. */
export function revisedCoreNetwork(index: number, shape: { leaves: number; spines: number },
  counts: { mgmt: number; ufm: number; firewalls: number }): Rack {
  const id = `n${index + 1}`;
  const parts = [part(`${id}-reserve`, "reserve", "Reserved / blanking", "Blanking", 1, 5)];
  let u = 6;
  function place(kind: PartKind, model: string, quantity: number, size: number, kw: number) {
    for (let n = index + 1; n <= quantity && u + size <= 43; n += 2) {
      parts.push(part(`${kind}-${n}`, kind, `${model} ${n}`, model, u, size, kw));
      u += size;
    }
  }
  const sw = FABRICS.infiniband.compute;
  place("leaf", sw.model, shape.leaves, sw.uSize, sw.kw);
  place("spine", sw.model, shape.spines, sw.uSize, sw.kw);
  place("inBand", "SN5610", 4, 2, SUPPORT.storageSwitch.kw);
  place("oob", SUPPORT.oob.model, coreOob, 1, SUPPORT.oob.kw);
  place("edge", "MSN4700", 2, SUPPORT.edge.uSize, SUPPORT.edge.kw);
  place("firewall", "FG-3000G", counts.firewalls, SUPPORT.firewall.uSize, SUPPORT.firewall.kw);
  place("ufm", "R7725 UFM", counts.ufm, 2, SUPPORT.ufm.kw);
  place("console", "Serial console", 1, 1, 0);
  place("mgmt", "R7725 management server", counts.mgmt, 2, SUPPORT.mgmt.kw);
  parts.push(part(`${id}-patch`, "patching", "Patching / cable management", "Cable management", 43, 6));
  const usedU = u - 6;
  return {
    id, name: index ? "NET-B" : "NET-A", kind: "network", uHeight: 48, usedU,
    capacityNote: `${usedU}U equipment + 11U patching / reserve · ${43 - u}U free`,
    powerNote: `${networkTargetKw} kW design target per independent A or B path`,
    row: 0, slot: 0, x: 0, z: 0, facing: 1, feeds: 2, pdusPerFeed: 0,
    parts, kw: parts.reduce((sum, p) => sum + p.kw, 0),
  };
}

export function coreExpansion(counts: { ufm: number; firewalls: number; nas: number; mgmt: number }, storageSwitches: number): Rack {
  const parts: RackPart[] = [];
  let usedU = 0;
  function place(kind: PartKind, model: string, qty: number, size: number, kw: number) {
    for (let i = 1; i <= qty && usedU + size <= 48; i++) {
      parts.push(part(`n3-${kind}-${i}`, kind, `${model} ${i}`, model, usedU + 1, size, kw));
      usedU += size;
    }
  }
  place("ufm", "R7725 UFM", counts.ufm, 2, SUPPORT.ufm.kw);
  place("edge", "MSN4700", 2, SUPPORT.edge.uSize, SUPPORT.edge.kw);
  place("firewall", "FG-3000G", counts.firewalls, SUPPORT.firewall.uSize, SUPPORT.firewall.kw);
  place("oob", SUPPORT.oob.model, coreOob - 6, 1, SUPPORT.oob.kw);
  place("console", "Serial console", 1, 1, 0);
  place("mgmt", "2U management server", counts.mgmt - 6, 2, SUPPORT.mgmt.kw);
  place("storageSwitch", "SN5610", storageSwitches - 2, 2, SUPPORT.storageSwitch.kw);
  place("nas", "VAST EBox", counts.nas, 1, SUPPORT.nas.kw);
  return {
    id: "n3", name: "NET-C", kind: "network", uHeight: 48, usedU,
    capacityNote: `${usedU}U equipment · ${48 - usedU}U free`,
    powerNote: `Provisional loads, console TBD · ${networkTargetKw} kW target per A or B path`,
    row: 0, slot: 0, x: 0, z: 0, facing: 1, feeds: 2, pdusPerFeed: 0,
    parts, kw: parts.reduce((sum, p) => sum + p.kw, 0),
  };
}

/** Compare demand to the approved elevations, without consuming cable space
 * or counting unplaced equipment as commissioned power or storage. */
export function coreFit(network: Rack[], demand: {
  oob: number; storageSwitches: number; mgmt: number; nas: number; ufm: number; firewalls: number;
}) {
  const availableU = network.reduce((n, rack) => n + rack.uHeight, 0);
  const equipmentU = network.reduce((n, rack) => n + rack.usedU, 0);
  const parts = network.flatMap(r => r.parts);
  const reservedU = parts.reduce((sum, p) => sum + (p.kind === "reserve" || p.kind === "patching" ? p.uSize : 0), 0);
  const freeU = availableU - equipmentU - reservedU;
  const gap = (slot: string, label: string, kind: PartKind, required: number, unitU: number) => ({
    slot, label, unitU, quantity: required - parts.filter(p => p.kind === kind).length,
  });
  const unplaced = [
    gap("oob_switch", "SN2201", "oob", demand.oob, SUPPORT.oob.uSize),
    gap("storage_fabric_switch", "SN5610", "storageSwitch", demand.storageSwitches, SUPPORT.storageSwitch.uSize),
    gap("mgmt_server", "management server", "mgmt", demand.mgmt, 2),
    gap("fabric_manager", "R7725 UFM", "ufm", demand.ufm, 2),
    gap("edge_router", "edge router", "edge", 2, SUPPORT.edge.uSize),
    gap("firewall", "firewall", "firewall", demand.firewalls, SUPPORT.firewall.uSize),
    gap("storage_node", "VAST EBox", "nas", demand.nas, 1),
    gap("console_server", "console", "console", 1, 1),
  ].filter(item => item.quantity > 0);
  const shortfallU = unplaced.reduce((n, item) => n + item.quantity * item.unitU, 0);
  const requiredU = equipmentU + shortfallU;
  const summary = `NET-A/B${network.length === 3 ? "/C" : ""}: ${equipmentU}U equipment + ${reservedU}U patching and reserve + ${freeU}U free of ${availableU}U. ` +
    (shortfallU ? `${shortfallU}U unplaced: ${unplaced.map(i => `${i.quantity} × ${i.label} (${i.unitU}U each)`).join(", ")}.` : "All equipment placed.");
  return { availableU, equipmentU, reservedU, freeU, requiredU, shortfallU, unplaced, summary };
}
