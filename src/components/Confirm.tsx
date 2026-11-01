import { useState } from 'react';

/** Botão que pede um segundo toque para confirmar (window.confirm pode ser bloqueado em alguns ambientes). */
export function Confirm({ label, confirmLabel, onConfirm, disabled }: { label: string; confirmLabel: string; onConfirm: () => void; disabled?: boolean }) {
  const [armed, setArmed] = useState(false);
  return armed ? (
    <span className="confirm">
      <button
        className="btn danger small"
        onClick={() => {
          setArmed(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </button>
      <button className="btn ghost small" onClick={() => setArmed(false)}>
        Cancelar
      </button>
    </span>
  ) : (
    <button className="btn ghost small" disabled={disabled} onClick={() => setArmed(true)}>
      {label}
    </button>
  );
}
