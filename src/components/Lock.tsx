import { useState } from 'react';
import { hashPin } from '../storage';

export function Lock({ pinHash, onUnlock }: { pinHash: string; onUnlock: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const change = async (v: string) => {
    const clean = v.replace(/\D/g, '').slice(0, 4);
    setPin(clean);
    setError(false);
    if (clean.length === 4) {
      if ((await hashPin(clean)) === pinHash) onUnlock();
      else {
        setError(true);
        setPin('');
      }
    }
  };

  return (
    <main className="lock">
      <h1>Meu Ciclo</h1>
      <p className="muted">Digite seu PIN</p>
      <input autoFocus inputMode="numeric" type="password" maxLength={4} value={pin} onChange={(e) => change(e.target.value)} aria-label="PIN" />
      {error && <p className="err" role="alert">PIN incorreto</p>}
    </main>
  );
}
