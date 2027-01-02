import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { SimulationData } from '../../utils/spiceTypes';
import { parseSpiceError } from '../../utils/spiceErrorParser';
import { useSchematicStore } from '../../store/useSchematicStore';
import { COLORS, OSC_COLORS, fmtNum, formatHz, formatTraceName } from './grapherUtils';

export const LoadingSpinner = () => (
  <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f9fafb', color: '#6b7280' }}>
    <div style={{ width: '2rem', height: '2rem', borderRadius: '50%', borderBottom: '2px solid #3b82f6', marginBottom: '1rem', animation: 'spin 1s linear infinite' }} />
    <p>Running SPICE Simulation...</p>
  </div>
);

export const EmptyView = () => (
  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f9fafb', padding: 24 }}>
    <button
      type="button"
      onClick={() => {
        void useSchematicStore.getState().runSimulation();
      }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        background: '#ffffff',
        color: '#4b5563',
        border: '1px solid #e5e7eb',
        borderRadius: 12,
        padding: '22px 28px',
        maxWidth: 400,
        cursor: 'pointer',
        textAlign: 'center',
        boxShadow: '0 4px 14px rgba(15, 23, 42, 0.06)',
      }}
    >
      <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, pointerEvents: 'none' }}>
        No simulation data yet. Run SPICE analysis to plot waveforms.
      </p>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          background: '#16a34a',
          color: '#ffffff',
          borderRadius: 8,
          padding: '8px 18px',
          fontSize: 13,
          fontWeight: 700,
          boxShadow: '0 2px 6px rgba(22,163,74,0.25)',
          pointerEvents: 'none',
        }}
      >
        Run Simulation
      </span>
    </button>
  </div>
);

export const ErrorView = ({ error }: { error: string }) => {
  const smart = parseSpiceError(error);
  const [showRaw, setShowRaw] = useState(false);
  const needsGroundFix = /(?:ground|singular matrix|reference node)/i.test(error);

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#f9fafb', padding: 24, overflowY: 'auto' }}>
      <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 672, width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg style={{ width: 24, height: 24, color: '#ef4444' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: '#b91c1c', margin: 0 }}>{smart.title}</h3>
        </div>

        <p style={{ fontSize: 14, color: '#374151', marginBottom: 16, lineHeight: 1.625 }}>{smart.message}</p>

        {smart.hints.length > 0 && (
          <div style={{ marginBottom: 16, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: 12 }}>
            <p style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#b45309', marginBottom: 8, marginTop: 0 }}>Possible Causes</p>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 4, margin: 0, padding: 0, listStyle: 'none' }}>
              {smart.hints.map((hint, i) => (
                <li key={i} style={{ fontSize: 14, color: '#78350f', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <span style={{ marginTop: 2, flexShrink: 0 }}>•</span>
                  <span>{hint}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {smart.fixSteps.length > 0 && (
          <div style={{ marginBottom: 16, background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: 12 }}>
            <p style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#1d4ed8', marginBottom: 8, marginTop: 0 }}>How to Fix</p>
            <ol style={{ display: 'flex', flexDirection: 'column', gap: 4, listStyle: 'decimal inside', margin: 0, padding: 0 }}>
              {smart.fixSteps.map((step, i) => (
                <li key={i} style={{ fontSize: 14, color: '#1e3a8a' }}>{step}</li>
              ))}
            </ol>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              {needsGroundFix && (
                <button
                  type="button"
                  onClick={() => {
                    const state = useSchematicStore.getState();
                    state.setPendingComponent({ type: 'Ground', value: '0' });
                    state.setSimulationError(null);
                    window.dispatchEvent(new CustomEvent('nodesim-focus-schematic'));
                  }}
                  style={{
                    background: '#1d4ed8',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: 6,
                    padding: '6px 12px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Select Ground (GND) to Place
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  void useSchematicStore.getState().runSimulation();
                }}
                style={{
                  background: '#ffffff',
                  color: '#1d4ed8',
                  border: '1px solid #93c5fd',
                  borderRadius: 6,
                  padding: '6px 12px',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Retry Simulation
              </button>
            </div>
          </div>
        )}

        {(smart.offendingNode || smart.offendingModel) && (
          <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#6b7280' }}>
            <span>Affected:</span>
            {smart.offendingNode && (
              <span style={{ fontFamily: 'monospace', background: '#f3f4f6', border: '1px solid #d1d5db', padding: '2px 8px', borderRadius: 4, color: '#b91c1c' }}>
                node: {smart.offendingNode}
              </span>
            )}
            {smart.offendingModel && (
              <span style={{ fontFamily: 'monospace', background: '#f3f4f6', border: '1px solid #d1d5db', padding: '2px 8px', borderRadius: 4, color: '#b91c1c' }}>
                model: {smart.offendingModel}
              </span>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowRaw(!showRaw)}
          style={{ fontSize: 12, color: '#9ca3af', textDecoration: 'underline', textAlign: 'left', marginBottom: 8, background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
        >
          {showRaw ? '▲ Hide raw ngspice output' : '▼ Show raw ngspice output'}
        </button>
        {showRaw && (
          <div style={{ background: '#111827', borderRadius: 8, padding: 12, overflowX: 'auto' }}>
            <pre style={{ fontSize: 12, fontFamily: 'monospace', color: '#fca5a5', whiteSpace: 'pre-wrap', margin: 0 }}>{error}</pre>
          </div>
        )}
      </div>
    </div>
  );
};

export function OpPointView({ data }: { data: { node: string; value: number; unit: string }[] }) {
  const nodeRows = data.filter((d) => d.node && !d.node.startsWith('i('));
  const branchRows = data.filter((d) => d.node && d.node.startsWith('i('));
  const fmt = (v: number, u: string) => {
    const abs = Math.abs(v);
    if (u === 'V') return abs >= 1000 ? `${(v / 1000).toFixed(4)} kV` : `${v.toFixed(4)} V`;
    if (u === 'A') return abs < 1e-6 ? `${(v * 1e9).toFixed(3)} nA` : abs < 1e-3 ? `${(v * 1e6).toFixed(3)} uA` : abs < 1 ? `${(v * 1e3).toFixed(3)} mA` : `${v.toFixed(4)} A`;
    return `${v.toFixed(4)} ${u}`;
  };
  const rowBg = (i: number): React.CSSProperties => ({ background: i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'transparent', borderBottom: '1px solid rgba(255,255,255,0.05)' });
  const thS: React.CSSProperties = { padding: '8px 16px', color: '#4ade80', fontWeight: 700, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: 'left', borderBottom: '2px solid rgba(74,222,128,0.3)' };
  const tdL: React.CSSProperties = { padding: '7px 16px', color: '#cbd5e1', fontFamily: 'monospace', fontSize: 13 };
  const tdR: React.CSSProperties = { padding: '7px 16px', color: '#f1f5f9', fontFamily: 'monospace', fontSize: 13, textAlign: 'right', fontWeight: 600 };

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'auto', background: '#060f1a', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px 16px' }}>
      <div style={{ width: '100%', maxWidth: 560 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <div style={{ width: 8, height: 36, borderRadius: 4, background: '#4ade80', flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: '#f1f5f9' }}>DC Operating Point</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Bias point converged · {data.length} variable{data.length !== 1 ? 's' : ''} solved</div>
          </div>
        </div>
        {nodeRows.length > 0 && (
          <div style={{ background: '#0d1f0d', border: '1px solid rgba(74,222,128,0.18)', borderRadius: 12, overflow: 'hidden', marginBottom: 16, boxShadow: '0 4px 24px rgba(0,0,0,0.5)' }}>
            <div style={{ padding: '10px 16px', background: 'rgba(74,222,128,0.06)', borderBottom: '1px solid rgba(74,222,128,0.12)', fontSize: 11, fontWeight: 700, color: '#4ade80', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Node Voltages</div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr><th style={thS}>Node</th><th style={{ ...thS, textAlign: 'right' }}>Voltage</th></tr></thead>
              <tbody>{nodeRows.map((d, i) => (<tr key={d.node} style={rowBg(i)}><td style={tdL}>{d.node}</td><td style={tdR}>{fmt(d.value, d.unit || 'V')}</td></tr>))}</tbody>
            </table>
          </div>
        )}
        {branchRows.length > 0 && (
          <div style={{ background: '#0d1824', border: '1px solid rgba(96,165,250,0.18)', borderRadius: 12, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.5)' }}>
            <div style={{ padding: '10px 16px', background: 'rgba(96,165,250,0.06)', borderBottom: '1px solid rgba(96,165,250,0.12)', fontSize: 11, fontWeight: 700, color: '#60a5fa', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Branch Currents</div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr><th style={{ ...thS, color: '#60a5fa', borderBottom: '2px solid rgba(96,165,250,0.3)' }}>Branch</th><th style={{ ...thS, color: '#60a5fa', borderBottom: '2px solid rgba(96,165,250,0.3)', textAlign: 'right' }}>Current</th></tr></thead>
              <tbody>{branchRows.map((d, i) => (<tr key={d.node} style={rowBg(i)}><td style={tdL}>{d.node}</td><td style={{ ...tdR, color: '#93c5fd' }}>{fmt(d.value, d.unit || 'A')}</td></tr>))}</tbody>
            </table>
          </div>
        )}
        {data.length === 0 && <div style={{ color: '#64748b', textAlign: 'center', padding: 32 }}>No operating point data available.</div>}
      </div>
    </div>
  );
}

export const MeasurementsPanel = ({ data, traces, plotType, probeMap, isOscilloscope }: {
  data: SimulationData;
  traces: string[];
  plotType: string;
  probeMap: Record<string, string>;
  isOscilloscope?: boolean;
}) => {
  const [isMinimized, setIsMinimized] = useState(false);

  if (plotType !== 'transient' || !data || data.length < 2 || traces.length === 0) return null;

  const measurements = traces.map((trace) => {
    let min = Infinity;
    let max = -Infinity;
    let sumVdt = 0;
    let totalTMean = 0;

    for (let i = 1; i < data.length; i++) {
      const v1 = data[i - 1][trace];
      const v2 = data[i][trace];
      const t1 = data[i - 1].time;
      const t2 = data[i].time;
      if (v1 === undefined || v2 === undefined || t1 === undefined || t2 === undefined) continue;
      const dt = t2 - t1;
      sumVdt += 0.5 * (v1 + v2) * dt;
      totalTMean += dt;
      if (v1 < min) min = v1;
      if (v1 > max) max = v1;
    }

    if (data.length > 0) {
      const vLast = data[data.length - 1][trace];
      if (vLast !== undefined) {
        if (vLast < min) min = vLast;
        if (vLast > max) max = vLast;
      }
    }

    const mean = totalTMean > 0 ? sumVdt / totalTMean : 0;
    let sumSqInt = 0;
    const crossings: number[] = [];

    for (let i = 1; i < data.length; i++) {
      const v1 = data[i - 1][trace];
      const v2 = data[i][trace];
      const t1 = data[i - 1].time;
      const t2 = data[i].time;
      if (v1 === undefined || v2 === undefined || t1 === undefined || t2 === undefined) continue;
      const dt = t2 - t1;
      sumSqInt += 0.5 * (v1 * v1 + v2 * v2) * dt;
      if (v1 <= mean && v2 > mean && v2 !== v1) {
        const fraction = (mean - v1) / (v2 - v1);
        crossings.push(t1 + fraction * dt);
      }
    }

    const totalT = data.length > 1 ? data[data.length - 1].time - data[0].time : 0;
    const rms = totalT > 0 ? Math.sqrt(sumSqInt / totalT) : 0;
    const pkpk = max === -Infinity ? 0 : max - min;

    let freqStr = 'DC';
    if (crossings.length >= 2) {
      const numPeriods = crossings.length - 1;
      const totalPeriodTime = crossings[crossings.length - 1] - crossings[0];
      if (totalPeriodTime > 0) freqStr = formatHz(1 / (totalPeriodTime / numPeriods));
    }

    return { trace, min, max, pkpk, rms, freqStr };
  });

  const colors = isOscilloscope ? OSC_COLORS : COLORS;

  return (
    <div style={{
      position: 'relative', width: '100%', flexShrink: 0,
      background: isOscilloscope ? 'rgba(5, 14, 8, 0.95)' : 'rgba(255, 255, 255, 0.96)',
      backdropFilter: 'blur(8px)',
      borderTop: isOscilloscope ? '1px solid rgba(74, 222, 128, 0.25)' : '1px solid #cbd5e1',
      boxShadow: isOscilloscope ? '0 -4px 15px rgba(0, 0, 0, 0.6)' : '0 -4px 12px rgba(0, 0, 0, 0.08)',
      overflow: 'hidden', display: 'flex', flexDirection: 'column', zIndex: 10, fontSize: 12,
      color: isOscilloscope ? '#f1f5f9' : '#0f172a',
    }}>
      <button
        type="button"
        onClick={() => setIsMinimized((m) => !m)}
        style={{
          background: isOscilloscope ? '#0d2818' : '#f1f5f9',
          padding: '6px 12px',
          border: 'none',
          borderBottom: isMinimized ? 'none' : (isOscilloscope ? '1px solid rgba(74, 222, 128, 0.2)' : '1px solid #cbd5e1'),
          fontWeight: 700,
          color: isOscilloscope ? '#4ade80' : '#1e293b',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          cursor: 'pointer', userSelect: 'none', width: '100%', textAlign: 'left',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <ChevronDown size={13} style={{ transform: isMinimized ? 'rotate(-90deg)' : 'rotate(0deg)', transition: 'transform 0.15s ease' }} />
          Measurements
        </span>
        <span style={{ fontSize: 11, fontWeight: 500, color: isOscilloscope ? '#86efac' : '#64748b' }}>
          {isMinimized ? 'Click to expand' : `${measurements.length} trace${measurements.length > 1 ? 's' : ''}`}
        </span>
      </button>
      {!isMinimized && (
        <div style={{ display: 'flex', flexDirection: 'row', overflowX: 'auto', padding: 8, gap: 16 }}>
          {measurements.map((m, idx) => {
            const displayName = probeMap[m.trace] || probeMap[m.trace.toLowerCase()] || formatTraceName(m.trace);
            const summaryText = `${displayName}: Vpp=${fmtNum(m.pkpk)}V, RMS=${fmtNum(m.rms)}V, Freq=${m.freqStr}`;
            return (
              <button
                key={m.trace}
                type="button"
                onClick={() => {
                  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                    void navigator.clipboard.writeText(summaryText).catch(() => {});
                  }
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('nodesim-toast', {
                      detail: { message: `Copied ${summaryText}`, type: 'success' },
                    }));
                  }
                }}
                title={`Click to copy ${displayName} metrics`}
                style={{
                  display: 'flex', flexDirection: 'column', minWidth: 120,
                  background: isOscilloscope ? '#060a08' : '#f8fafc',
                  border: isOscilloscope ? '1px solid rgba(74, 222, 128, 0.2)' : '1px solid #cbd5e1',
                  borderRadius: 8, padding: 8, fontSize: 12,
                  color: isOscilloscope ? '#f1f5f9' : '#0f172a',
                  cursor: 'pointer', textAlign: 'left',
                }}
              >
                <span
                  style={{
                    fontWeight: 700, marginBottom: 4,
                    borderBottom: isOscilloscope ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #e2e8f0',
                    paddingBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    color: colors[idx % colors.length],
                    pointerEvents: 'none', width: '100%',
                  }}
                >
                  {displayName}
                </span>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, width: '100%', pointerEvents: 'none' }}>
                  <span style={{ color: isOscilloscope ? '#94a3b8' : '#64748b', fontWeight: 500 }}>Vpp:</span>
                  <span style={{ fontFamily: 'monospace', color: isOscilloscope ? '#4ade80' : '#0f172a', fontWeight: 600 }}>{fmtNum(m.pkpk)}V</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, width: '100%', pointerEvents: 'none' }}>
                  <span style={{ color: isOscilloscope ? '#94a3b8' : '#64748b', fontWeight: 500 }}>RMS:</span>
                  <span style={{ fontFamily: 'monospace', color: isOscilloscope ? '#38bdf8' : '#0f172a', fontWeight: 600 }}>{fmtNum(m.rms)}V</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, width: '100%', pointerEvents: 'none' }}>
                  <span style={{ color: isOscilloscope ? '#94a3b8' : '#64748b', fontWeight: 500 }}>Freq:</span>
                  <span style={{ fontFamily: 'monospace', color: isOscilloscope ? '#facc15' : '#0f172a', fontWeight: 600 }}>{m.freqStr}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
