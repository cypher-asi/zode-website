import { useState } from "react";
import styles from "./sim.module.css";

interface Props {
  label: string;
  value: number;
  max: number;
  min: number;
  step: number;
  onChange: (value: number) => void;
}

export function Field({ label, value, min, max, step, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  function edit(input: HTMLInputElement) {
    setDraft(input.value);
    if (input.validity.valid) onChange(input.valueAsNumber);
  }
  return (
    <div className={styles.field}>
      <label>
        {label}
        <input
          type="number"
          min={min}
          max={max}
          step={min === 1 ? 1 : "any"}
          required
          value={draft ?? value}
          onFocus={(e) => e.target.select()}
          onChange={(e) => edit(e.currentTarget)}
          onBlur={() => setDraft(null)}
        />
      </label>
      <input
        type="range"
        aria-label={`${label} slider`}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.valueAsNumber)}
      />
      <small>
        Enter {min} to {max}
        {min === 1 && " (whole numbers)"}
      </small>
    </div>
  );
}
