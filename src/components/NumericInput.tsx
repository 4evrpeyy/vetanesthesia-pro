"use client";

import React, { useEffect, useState } from "react";

interface NumericInputProps {
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
  id?: string;
  min?: number;
  max?: number;
  allowDecimal?: boolean;
  disabled?: boolean;
  onEnter?: () => void;
  useTouchKeypad?: boolean;
  onOpenKeypad?: () => void;
}

/**
 * Custom text-based decimal input (NEVER raw <input type="number">)
 * with >= 16px (text-base) to prevent iPadOS Safari auto-zoom,
 * zero "01" leading-zero bug, and optional Touch Keypad integration.
 */
export function NumericInput({
  value,
  onChange,
  placeholder = "",
  className = "",
  ariaLabel,
  id,
  min,
  max,
  allowDecimal = true,
  disabled = false,
  onEnter,
  useTouchKeypad = false,
  onOpenKeypad,
}: NumericInputProps) {
  const [text, setText] = useState<string>(value === null ? "" : String(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setText(value === null ? "" : String(value));
    }
  }, [value, isFocused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === "") {
      setText("");
      onChange(null);
      return;
    }

    const pattern = allowDecimal ? /^\d*\.?\d*$/ : /^\d*$/;
    if (!pattern.test(raw)) return;

    let normalized = raw;
    if (raw.length > 1 && raw.startsWith("0") && raw[1] !== ".") {
      normalized = raw.replace(/^0+/, "") || "0";
    }

    setText(normalized);

    if (normalized === "." || normalized.endsWith(".")) {
      return;
    }

    const num = Number(normalized);
    if (!Number.isFinite(num)) return;
    if (min !== undefined && num < min) {
      onChange(min);
      return;
    }
    if (max !== undefined && num > max) {
      onChange(max);
      return;
    }
    onChange(num);
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (text === "" || text === ".") {
      setText("");
      onChange(null);
      return;
    }
    const num = Number(text);
    if (!Number.isFinite(num)) {
      setText(value === null ? "" : String(value));
      return;
    }
    let clamped = num;
    if (min !== undefined && clamped < min) clamped = min;
    if (max !== undefined && clamped > max) clamped = max;
    setText(String(clamped));
    onChange(clamped);
  };

  return (
    <input
      id={id}
      type="text"
      inputMode={useTouchKeypad ? "none" : allowDecimal ? "decimal" : "numeric"}
      readOnly={useTouchKeypad && Boolean(onOpenKeypad)}
      value={text}
      onChange={handleChange}
      onFocus={() => {
        setIsFocused(true);
        if (useTouchKeypad && onOpenKeypad) {
          onOpenKeypad();
        }
      }}
      onClick={() => {
        if (useTouchKeypad && onOpenKeypad) {
          onOpenKeypad();
        }
      }}
      onBlur={handleBlur}
      onKeyDown={(e) => {
        if (e.key === "Enter" && onEnter) {
          e.preventDefault();
          onEnter();
        }
      }}
      placeholder={placeholder}
      aria-label={ariaLabel}
      disabled={disabled}
      autoComplete="off"
      className={`text-base ${className}`}
    />
  );
}
