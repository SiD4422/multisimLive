import { useState } from 'react';
import { useSchematicStore } from '../store/useSchematicStore';

interface RestoreBannerProps {
  show: boolean;
}

export function RestoreBanner({ show }: RestoreBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  const clearAll = () =>
    useSchematicStore.getState().importState(
      JSON.stringify({ components: [], wires: [], probes: [] })
    );

  if (!show || dismissed) return null;

  return (
    <div
      role="status"
      className="sim-floating-banner"
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '8px 14px',
        background: 'rgba(15, 23, 42, 0.94)',
        border: '1px solid rgba(15, 169, 104, 0.42)',
        fontSize: '12.5px',
      }}
    >
      <span style={{ color: '#4ade80', fontWeight: 600 }}>
        Restored your last circuit.
      </span>
      <button
        type="button"
        onClick={() => { clearAll(); setDismissed(true); }}
        style={{
          background: 'rgba(255, 255, 255, 0.08)',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          borderRadius: 6,
          color: '#e2e8f0',
          cursor: 'pointer',
          fontSize: '12px',
          fontWeight: 600,
          padding: '3px 10px',
        }}
      >
        Start a new circuit
      </button>
      <button
        type="button"
        aria-label="Dismiss restore notice"
        onClick={() => setDismissed(true)}
        style={{
          marginLeft: '4px',
          background: 'none',
          border: 'none',
          color: '#94a3b8',
          cursor: 'pointer',
          fontSize: '16px',
          padding: '0 4px',
          lineHeight: '1',
        }}
      >
        ×
      </button>
    </div>
  );
}
