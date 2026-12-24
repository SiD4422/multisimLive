import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { useTheme } from '../contexts/useTheme';
import comparisonsData from '../data/compareIndex.json';

const COMPARISONS = comparisonsData;

const COMPARE_HUB_FAQS = [
  {
    question: 'Which free browser circuit simulator uses real SPICE instead of simplified math?',
    answer: 'NodeSim compiles industry-standard @o.z/ngspice-wasm directly to WebAssembly, solving full Modified Nodal Analysis equations locally in your browser without server queues, 10-part caps, or simplified approximations.',
  },
  {
    question: 'How does NodeSim compare to LTspice and NI Multisim Live?',
    answer: 'LTspice requires desktop installation on Windows or macOS, and NI Multisim Live enforces accounts and tier caps. NodeSim runs instantaneously in any modern browser, imports LTspice .asc and .lib/.subckt models, and exports KiCad .net netlists and IEEE PDF lab reports.',
  },
  {
    question: 'When should I choose Tinkercad or Wokwi over NodeSim?',
    answer: 'Choose Tinkercad Circuits or Wokwi when you need full Arduino, ESP32, or C++ microcontroller firmware simulation alongside peripherals. Choose NodeSim for analog SPICE waveforms, Bode sweeps, noise analysis, PTM BSIM CMOS, and digital logic timing.',
  },
];

const CompareIndex: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const C = {
    bg: isDark ? '#0b0e14' : '#f8fafc',
    card: isDark ? 'rgba(255,255,255,0.04)' : '#ffffff',
    border: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
    text: isDark ? '#ffffff' : '#0f172a',
    muted: isDark ? '#94a3b8' : '#475569',
    ctaBg: isDark ? 'rgba(16,185,129,0.08)' : '#f0fdf4',
    ctaBorder: isDark ? 'rgba(16,185,129,0.25)' : '#bbf7d0',
  };

  return (
    <div style={{ minHeight: '100vh', background: C.bg, color: C.text, padding: '3rem 1.5rem 5rem', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <SEO
        title="NodeSim vs LTspice, Multisim, Falstad & EasyEDA | NodeSim"
        description="Technical comparisons of NodeSim vs LTspice, NI Multisim, CircuitLab, EasyEDA, Tinkercad, Falstad, and Wokwi across SPICE sweeps, cost, and exports."
        url="https://www.nodesimapp.com/compare"
        canonical="https://www.nodesimapp.com/compare"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Compare', path: '/compare' },
        ]}
        faqs={COMPARE_HUB_FAQS}
      />
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: 'inline-block', padding: '4px 12px', borderRadius: 99, background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.3)', color: isDark ? '#60a5fa' : '#2563eb', fontSize: 12, fontWeight: 700, marginBottom: 12 }}>
            COMPARISONS
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 800, color: C.text, marginBottom: 10 }}>
            How NodeSim Compares to Other Circuit Simulators
          </h1>
          <p style={{ fontSize: 16, color: C.muted, maxWidth: 660 }}>
            Honest, technical comparisons across SPICE accuracy, frequency Bode sweeps, pricing, login requirements, PCB handoff, and platform support.
          </p>
        </div>

        <div style={{ padding: '16px 20px', borderRadius: 12, background: C.card, border: `1px solid ${C.border}`, marginBottom: 28 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
            Quick Summary
          </div>
          <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: C.muted }}>
            NodeSim pairs client-side <strong style={{ color: C.text }}>@o.z/ngspice-wasm</strong> SPICE simulation (277 models, AC Bode, .noise, .step, PTM BSIM CMOS) with zero login, LTspice <code style={{ fontSize: '0.9em' }}>.asc</code> import, KiCad <code style={{ fontSize: '0.9em' }}>.net</code> export, and IEEE PDF reports—bridging the gap between lightweight browser sketchpads and desktop SPICE tools.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16, marginBottom: 42 }}>
          {COMPARISONS.map((c) => (
            <Link
              key={c.path}
              to={c.path}
              style={{
                display: 'block',
                padding: '22px 20px',
                borderRadius: 14,
                background: C.card,
                border: `1px solid ${C.border}`,
                textDecoration: 'none',
              }}
            >
              {c.badge && (
                <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 99, background: 'rgba(16,185,129,0.15)', color: '#10b981', fontSize: 11, fontWeight: 700, marginBottom: 8 }}>
                  {c.badge}
                </span>
              )}
              <div style={{ fontSize: 16, fontWeight: 700, color: C.text, marginBottom: 6 }}>{c.title}</div>
              <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.55 }}>{c.desc}</div>
            </Link>
          ))}
        </div>

        <section style={{ marginBottom: 42 }}>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: C.text, marginBottom: 14 }}>Simulator Comparison FAQ</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {COMPARE_HUB_FAQS.map((faq, idx) => (
              <details key={faq.question} open={idx === 0} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden' }}>
                <summary style={{ fontWeight: 700, fontSize: 15, color: C.text, cursor: 'pointer', padding: '14px 18px', listStylePosition: 'inside' }}>
                  {faq.question}
                </summary>
                <p style={{ margin: 0, padding: '0 18px 14px', fontSize: 14, lineHeight: 1.6, color: C.muted }}>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <div style={{ textAlign: 'center', padding: '32px', borderRadius: 16, background: C.ctaBg, border: `1px solid ${C.ctaBorder}` }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, marginBottom: 8 }}>Try NodeSim right now — free, no signup</h2>
          <p style={{ fontSize: 14, color: C.muted, marginBottom: 18 }}>Real ngspice WASM simulation, animated current particles, AI circuit tutor, and 1-click IEEE lab reports in your browser.</p>
          <Link to="/simulator" style={{ display: 'inline-block', padding: '12px 28px', borderRadius: 10, background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', fontWeight: 700, textDecoration: 'none', fontSize: 15 }}>
            Launch Simulator Free
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CompareIndex;
