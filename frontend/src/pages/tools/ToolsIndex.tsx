import React from 'react';
import SEO from '../../components/SEO';
import { Link } from 'react-router-dom';
import { useTheme } from '../../contexts/useTheme';

const tools = [
  { path: '/tools/ohms-law', name: "Ohm's Law Calculator", desc: 'Calculate Voltage, Current, or Resistance using V=IR.', icon: '⚡' },
  { path: '/tools/voltage-divider', name: 'Voltage Divider', desc: 'Calculate Vout for a resistor divider circuit.', icon: '➗' },
  { path: '/tools/rc-calculator', name: 'RC Time Constant', desc: 'Calculate tau (τ) and cutoff frequency.', icon: '⏱️' },
  { path: '/tools/555-timer', name: '555 Timer Calculator', desc: 'Calculate astable frequency and duty cycle.', icon: '⏲️' },
  { path: '/tools/resistor-color-code', name: 'Resistor Color Code', desc: 'Decode 4-band resistor values easily.', icon: '🎨' }
];

const TOOLS_FAQS = [
  {
    question: "Are NodeSim's engineering calculators free and verified against SPICE?",
    answer: "Yes. Every calculator—Ohm's Law, Voltage Divider, RC Time Constant, 555 Timer Astable, and 4-Band Resistor Color Code—is 100% free with zero signup and uses exact closed-form electronics formulas matching ngspice WebAssembly benchmarks.",
  },
  {
    question: 'Can I launch my calculated values directly in a circuit simulator?',
    answer: 'Yes. Each calculator links directly into NodeSim interactive templates and tutorials so you can verify transient charging, Bode cutoff roll-off, loading sag, and astable oscillation in real time.',
  },
];

export default function ToolsIndex() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const C = {
    bg: isDark ? '#060a08' : '#ffffff',
    card: isDark ? '#0d1a12' : '#ffffff',
    text: isDark ? '#f1f5f9' : '#111827',
    muted: isDark ? '#94a3b8' : '#6b7280',
    heading: isDark ? '#e2e8f0' : '#1f2937',
    border: isDark ? 'rgba(255,255,255,0.1)' : '#e5e7eb',
    ctaBg: isDark ? 'rgba(22,163,74,0.12)' : '#f0fdf4',
    ctaTitle: isDark ? '#4ade80' : '#166534',
    ctaText: isDark ? '#bbf7d0' : '#15803d',
  };

  return (
    <div style={{ background: C.bg, minHeight: '100vh' }}>
      <div style={{ fontFamily: 'Inter, system-ui, sans-serif', maxWidth: 800, margin: '0 auto', padding: '3rem 1.5rem', color: C.text }}>
        <SEO
          title="Free Engineering Calculators & Tools | NodeSim"
          description="Free online engineering calculators: Ohm's Law, Voltage Divider, RC Filter, 555 Timer, and Resistor Color Code. Instant results, no install required."
          url="https://www.nodesimapp.com/tools"
          canonical="https://www.nodesimapp.com/tools"
          breadcrumbs={[
            { name: 'Home', path: '/' },
            { name: 'Tools', path: '/tools' },
          ]}
          faqs={TOOLS_FAQS}
        />

        <div style={{ marginBottom: 8, fontSize: 13, color: C.muted }}><Link to="/" style={{ color: '#16a34a', textDecoration: 'none', fontWeight: 600 }}>NodeSim</Link> › Tools</div>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: 16, color: C.text }}>Free Engineering Calculators</h1>
        <p style={{ color: C.muted, marginBottom: '3rem', lineHeight: 1.6, fontSize: '1.1rem' }}>
          A collection of free, easy-to-use tools for electronics and electrical engineering students. Calculate values instantly and verify them in the NodeSim circuit simulator.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {tools.map(t => (
            <Link key={t.path} to={t.path} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
              <div style={{ padding: '1.5rem', border: `1px solid ${C.border}`, borderRadius: 12, transition: 'box-shadow 0.2s, border-color 0.2s', background: C.card, height: '100%', boxSizing: 'border-box' }} onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = '#16a34a'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'; }} onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = C.border; (e.currentTarget as HTMLDivElement).style.boxShadow = 'none'; }}>
                <div style={{ fontSize: '2rem', marginBottom: 12 }}>{t.icon}</div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 8, color: C.heading }}>{t.name}</h2>
                <p style={{ color: C.muted, fontSize: '0.95rem', lineHeight: 1.5, margin: 0 }}>{t.desc}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* Visible FAQ section synced with FAQPage schema */}
        <section style={{ marginTop: '3.5rem' }}>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 14, color: C.text }}>Engineering Calculators FAQ</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {TOOLS_FAQS.map((faq, idx) => (
              <details key={faq.question} open={idx === 0} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden' }}>
                <summary style={{ fontWeight: 700, fontSize: 15, color: C.text, cursor: 'pointer', padding: '14px 18px', listStylePosition: 'inside' }}>
                  {faq.question}
                </summary>
                <p style={{ margin: 0, padding: '0 18px 14px', fontSize: 14, lineHeight: 1.6, color: C.muted }}>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <div style={{ marginTop: '3rem', padding: '2rem', background: C.ctaBg, borderRadius: 12, textAlign: 'center', border: `1px solid ${C.border}` }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 8, color: C.ctaTitle }}>Want to simulate these circuits?</h3>
          <p style={{ color: C.ctaText, marginBottom: '1.5rem' }}>Try our free browser-based circuit simulator. No signup required.</p>
          <Link to="/simulator" style={{ display: 'inline-block', background: '#16a34a', color: '#fff', textDecoration: 'none', padding: '12px 24px', borderRadius: 8, fontWeight: 600 }}>Launch NodeSim →</Link>
        </div>
      </div>
    </div>
  );
}
