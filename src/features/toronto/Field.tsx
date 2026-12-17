import { useState } from "react";
import styles from "./sim.module.css";

const groupedNumber = new Intl.NumberFormat("en-US", { maximumFractionDigits: 20 });
const decimal = /^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)$/;

interface Props {
  grouped?: boolean;
  label: string;
  value: number;
  max: number;
  min: number;
  step: number;
  onChange: (value: number) => void;
}

export function Field({ grouped = false, label, value, min, max, step, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  function edit(input: HTMLInputElement) {
    setDraft(input.value);
    if (!grouped) {
      if (input.validity.valid) onChange(input.valueAsNumber);
      return;
    }
    const text = input.value.trim();
    const amount = Number(text.replaceAll(",", ""));
    const valid = decimal.test(text) && amount >= min && amount <= max;
    input.setCustomValidity(valid ? "" : "Enter a valid amount within range.");
    if (valid) onChange(amount);
  }
  return (
    <div className={styles.field}>
      <label>
        {label}
        <input
          type={grouped ? "text" : "number"}
          inputMode={grouped ? "decimal" : undefined}
          min={min}
          max={max}
          step={min === 1 ? 1 : "any"}
          required
          value={draft ?? (grouped ? groupedNumber.format(value) : value)}
          onFocus={(e) => {
            if (grouped) setDraft(String(value));
            e.currentTarget.select();
          }}
          onChange={(e) => edit(e.currentTarget)}
          onBlur={(e) => {
            e.currentTarget.setCustomValidity("");
            setDraft(null);
          }}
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
