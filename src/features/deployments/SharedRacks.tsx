"use client";

import { useState } from "react";
import { RackElevation } from "@/features/cluster/RackElevation";
import type { Rack } from "@/features/cluster/model/types";
import styles from "./shared.module.css";

type Props = { racks: Rack[] };

export function SharedRacks({ racks }: Props) {
  const [rackId, setRackId] = useState(racks[0]?.id ?? "");
  const [partId, setPartId] = useState<string | null>(null);
  function selectRack(id: string) {
    setRackId(id);
    setPartId(null);
  }
  const rack = racks.find(item => item.id === rackId);
  if (!racks.length) return <p>No rack elevation is available for this phase.</p>;
  return <div className={styles.rackPicker}>
    <label>Rack <select value={rackId} onChange={event => selectRack(event.target.value)}>
      <option value="">Choose a rack</option>
      {racks.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select></label>
    {rack && <RackElevation rack={rack} partId={partId} onSelectPart={setPartId} onClose={() => selectRack("")} />}
  </div>;
}
