import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';

const COMPARISONS = [
  {
    path: '/compare/ltspice',
    title: 'NodeSim vs LTspice',
    desc: 'Browser-based vs desktop. No install, cross-platform (Linux/Chromebook/Mac/Windows), free — vs the industry standard for desktop SPICE.',
    badge: 'Most Searched',
  },
  {
    path: '/compare/multisim',
    title: 'Multisim Alternative (NodeSim vs NI Multisim)',
    desc: 'NI Multisim Live was retired and desktop Multisim costs thousands. NodeSim is the 100% free, modern in-browser ngspice replacement.',
    badge: 'Top Alternative',
  },
  {
    path: '/compare/circuitlab',
    title: 'NodeSim vs CircuitLab',
    desc: 'CircuitLab caps free Micro schematics at 10 items (non-commercial) and charges $79–$399/yr for full access. NodeSim gives unlimited real ngspice simulation free forever.',
    badge: 'Save $79–$399/yr',
  },
  {
    path: '/compare/easyeda',
    title: 'NodeSim vs EasyEDA',
    desc: 'EasyEDA excels at PCB layout and JLCPCB manufacturing, while NodeSim focuses on friction-free ngspice simulation with zero login.',
    badge: 'New Comparison',
  },
  {
    path: '/compare/tinkercad',
    title: 'NodeSim vs Tinkercad',
    desc: 'Tinkercad focuses on 3D breadboards and Arduino blocks. NodeSim runs real ngspice for accurate transient, AC Bode, and DC analysis.',
    badge: 'Real SPICE',
  },
  {
    path: '/compare/falstad',
    title: 'NodeSim vs Falstad',
    desc: 'SPICE-accurate ngspice simulation + animated current flow vs Falstad visual applet solver. See when each tool wins.',
    badge: 'SPICE Math',
  },
  {
    path: '/compare/wokwi',
    title: 'NodeSim vs Wokwi',
    desc: 'Wokwi emulates Arduino/ESP32 firmware. NodeSim runs real SPICE for analog front-ends. Different tools — learn when to use each.',
    badge: 'Makers',
  },
];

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
