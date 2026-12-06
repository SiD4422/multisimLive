import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useSchematicStore } from '../store/useSchematicStore';
import { openWelcomeTour } from '../utils/welcomeTour';

interface DemoBannerProps {
  show: boolean;
  onCleared?: () => void;
}

export function DemoBanner({ show, onCleared }: DemoBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (!show || dismissed) return null;

  const startBlankCircuit = () => {
    useSchematicStore.getState().importState(
      JSON.stringify({ components: [], wires: [], probes: [] }),
    );
    setDismissed(true);
    onCleared?.();
  };

  return (
    <div
      role="status"
      data-testid="starter-demo-banner"
      className="sim-floating-banner"
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '10px',
        padding: '7px 14px',
        background: 'linear-gradient(90deg, rgba(16, 185, 129, 0.2), rgba(15, 23, 42, 0.95))',
        border: '1px solid rgba(16, 185, 129, 0.35)',
        color: '#e2e8f0',
        fontSize: '12.5px',
      }}
    >
      <button
        type="button"
        onClick={() => window.dispatchEvent(new CustomEvent('open-examples'))}
        title="Open Starter Circuit Templates"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          background: 'transparent',
          border: 'none',
          padding: '2px 4px',
          borderRadius: 6,
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#6ee7b7', fontWeight: 700 }}>
          <Sparkles size={13} />
          Starter Demo
        </span>
        <span style={{ color: '#cbd5e1' }}>
          RC Low-Pass Filter — edit any value, drag wires, or start fresh.
        </span>
      </button>
      <button
        type="button"
        onClick={startBlankCircuit}
        style={{
          background: 'rgba(255, 255, 255, 0.08)',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          color: '#f8fafc',
          borderRadius: 6,
          padding: '3px 10px',
          fontSize: '12px',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        Start Blank Circuit
      </button>
      <button
        type="button"
        onClick={() => openWelcomeTour()}
        style={{
          background: 'transparent',
          border: 'none',
          color: '#93c5fd',
          textDecoration: 'underline',
          fontSize: '12px',
          fontWeight: 500,
          padding: '2px 4px',
          cursor: 'pointer',
        }}
      >
        Quick Tour
      </button>
      <button
        type="button"
        aria-label="Dismiss starter demo banner"
        onClick={() => setDismissed(true)}
        style={{
          marginLeft: 'auto',
          background: 'none',
          border: 'none',
          color: '#94a3b8',
          cursor: 'pointer',
          fontSize: '16px',
          padding: '0 4px',
          lineHeight: 1,
        }}
      >
        ×
      </button>
    </div>
  );
}
