import * as React from "react";

interface NumberInputProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function NumberInput({ value, min = 1, max = 100, step = 1, onChange, disabled }: NumberInputProps) {
  const handleDecrement = () => {
    if (value > min) onChange(value - step);
  };
  const handleIncrement = () => {
    if (value < max) onChange(value + step);
  };
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="px-2 py-1 rounded bg-gray-200 text-lg font-bold disabled:opacity-50"
        onClick={handleDecrement}
        disabled={disabled || value <= min}
        aria-label="Decrease"
      >
        -
      </button>
      <input
        type="number"
        className="w-16 text-center border rounded"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={e => onChange(Number(e.target.value))}
        disabled={disabled}
      />
      <button
        type="button"
        className="px-2 py-1 rounded bg-gray-200 text-lg font-bold disabled:opacity-50"
        onClick={handleIncrement}
        disabled={disabled || value >= max}
        aria-label="Increase"
      >
        +
      </button>
    </div>
  );
}
