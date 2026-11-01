import { useState } from 'react';
import { fmtNum, parseNum } from '../units';

interface Props {
  label: string;
  unit: string;
  placeholder?: string;
  /** Valor guardado (unidade canônica). */
  value: number | undefined;
  /** Converte o valor guardado para o que a pessoa vê. */
  toView?: (v: number) => number;
  /** Converte o que a pessoa digitou para o valor guardado. */
  fromView?: (v: number) => number;
  integer?: boolean;
  onChange: (v: number | undefined) => void;
}

export function NumField({ label, unit, placeholder, value, toView = (v) => v, fromView = (v) => v, integer, onChange }: Props) {
  const [text, setText] = useState(value === undefined ? '' : fmtNum(toView(value)));
  return (
    <label>
      {label} ({unit})
      <input
        inputMode={integer ? 'numeric' : 'decimal'}
        value={text}
        placeholder={placeholder}
        onChange={(e) => {
          setText(e.target.value);
          const n = parseNum(e.target.value);
          onChange(n === undefined ? undefined : integer ? Math.round(n) : Math.round(fromView(n) * 100) / 100);
        }}
      />
    </label>
  );
}
