import { useState } from "react";
import styles from "./sim.module.css";

const groupedNumber = new Intl.NumberFormat("en-US", { maximumFractionDigits: 20 });
const decimal = /^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)$/;

interface Props {
  grouped?: boolean;
  cents?: boolean;
  label: string;
  value: number;
  max: number;
  min: number;
  step: number;
  onChange: (value: number) => void;
}

export function Field({ grouped = false, cents = false, label, value, min, max, step, onChange }: Props) {
  const wholeNumbers = min === 1 && step === 1;
  const [draft, setDraft] = useState<string | null>(null);
  function edit(input: HTMLInputElement) {
    setDraft(input.value);
    if (!grouped) {
      const amount = input.valueAsNumber;
      if (input.validity.valid && (!cents || Math.round(amount * 100) / 100 === amount)) onChange(amount);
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
          step={wholeNumbers || cents ? step : "any"}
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
        {wholeNumbers && " (whole numbers)"}
      </small>
    </div>
  );
}
