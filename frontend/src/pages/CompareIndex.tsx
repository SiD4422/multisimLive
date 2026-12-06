import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import comparisonsData from '../data/compareIndex.json';

const COMPARISONS = comparisonsData;

const CompareIndex: React.FC = () => {
  return (
    <div style={{ minHeight: '100vh', background: '#0b0e14', color: '#e2e8f0', padding: '3rem 1.5rem 5rem', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <SEO
        title="Compare NodeSim vs LTspice, Multisim, CircuitLab, EasyEDA, Falstad | NodeSim"
        description="Honest feature comparisons of NodeSim against LTspice, NI Multisim, CircuitLab, EasyEDA, Tinkercad Circuits, Falstad, and Wokwi. Find the right free online circuit simulator."
        url="https://www.nodesimapp.com/compare"
        canonical="https://www.nodesimapp.com/compare"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Compare', path: '/compare' },
        ]}
      />
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div style={{ marginBottom: 40 }}>
          <div style={{ display: 'inline-block', padding: '4px 12px', borderRadius: 99, background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.3)', color: '#60a5fa', fontSize: 12, fontWeight: 700, marginBottom: 12 }}>
            COMPARISONS
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 800, color: '#fff', marginBottom: 10 }}>
            How NodeSim Compares to Other Circuit Simulators
          </h1>
          <p style={{ fontSize: 16, color: '#94a3b8', maxWidth: 660 }}>
            Honest, technical comparisons across SPICE accuracy, frequency Bode sweeps, pricing, login requirements, PCB handoff, and platform support.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16, marginBottom: 48 }}>
          {COMPARISONS.map((c) => (
            <Link
              key={c.path}
              to={c.path}
              style={{
                display: 'block',
                padding: '22px 20px',
                borderRadius: 14,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
                textDecoration: 'none',
              }}
            >
              {c.badge && (
                <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 99, background: 'rgba(16,185,129,0.15)', color: '#34d399', fontSize: 11, fontWeight: 700, marginBottom: 8 }}>
                  {c.badge}
                </span>
              )}
              <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', marginBottom: 6 }}>{c.title}</div>
              <div style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.55 }}>{c.desc}</div>
            </Link>
          ))}
        </div>

        <div style={{ textAlign: 'center', padding: '32px', borderRadius: 16, background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)' }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>Try NodeSim right now — free, no signup</h2>
          <p style={{ fontSize: 14, color: '#94a3b8', marginBottom: 18 }}>Real ngspice WASM simulation, animated current particles, AI circuit tutor, and 1-click IEEE lab reports in your browser.</p>
          <Link to="/simulator" style={{ display: 'inline-block', padding: '12px 28px', borderRadius: 10, background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', fontWeight: 700, textDecoration: 'none', fontSize: 15 }}>
            Launch Simulator Free
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CompareIndex;
