import React from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Play, LayoutGrid, CheckCircle2, Activity, BookOpen, Calculator, Waves } from 'lucide-react';
import LZString from 'lz-string';
import { EXAMPLES } from '../data/circuitExamples';
import { CIRCUIT_TEMPLATE_THEORY } from '../data/circuitTemplateTheory';
import SEO from '../components/SEO';

const C = {
  bgApp: '#f9fafb',
  bgCard: '#ffffff',
  textPrimary: '#1f2937',
  textSecondary: '#4b5563',
  border: '#e5e7eb',
  primary: '#16a34a',
  primaryHover: '#15803d',
};

const CANONICAL_MAPPINGS: Record<string, string> = {
  lpf: 'https://www.nodesimapp.com/circuits/rc-low-pass-filter',
  opamp: 'https://www.nodesimapp.com/circuits/inverting-op-amp',
  '555': 'https://www.nodesimapp.com/circuits/555-timer-astable',
  rectifier: 'https://www.nodesimapp.com/circuits/full-wave-rectifier',
  half_wave: 'https://www.nodesimapp.com/circuits/half-wave-rectifier',
  ce_amp: 'https://www.nodesimapp.com/circuits/common-emitter-amplifier',
  vdivider: 'https://www.nodesimapp.com/circuits/voltage-divider',
  zener: 'https://www.nodesimapp.com/circuits/zener-diode',
  mosfet_sw: 'https://www.nodesimapp.com/circuits/mosfet-switch',
};

export default function CircuitTemplatePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const circuit = EXAMPLES.find(ex => ex.id === id);

  if (!circuit) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: C.bgApp, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter', sans-serif" }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 700, color: C.textPrimary, marginBottom: 16 }}>Circuit Not Found</h1>
        <p style={{ color: C.textSecondary, marginBottom: 24 }}>The circuit template you're looking for doesn't exist or was removed.</p>
        <Link to="/circuits" style={{ padding: '10px 20px', backgroundColor: C.primary, color: 'white', borderRadius: 8, textDecoration: 'none', fontWeight: 600 }}>Back to Circuits</Link>
      </div>
    );
  }

  const handleLaunch = () => {
    try {
      sessionStorage.setItem('nodesim-pending-circuit', JSON.stringify(circuit.data));
    } catch {
      // sessionStorage unavailable in private/sandboxed browsers
    }
    navigate('/simulator');
  };

  const theory = CIRCUIT_TEMPLATE_THEORY[circuit.id];
  const encodedCircuit = LZString.compressToEncodedURIComponent(JSON.stringify(circuit.data));
  const simulatorHref = `/simulator#circuit=${encodedCircuit}`;
  const canonicalUrl = (circuit.id && CANONICAL_MAPPINGS[circuit.id]) || `https://www.nodesimapp.com/circuits/${circuit.id}`;

  return (
    <>
      <SEO 
        title={`${circuit.name} | Free Circuit Simulator Template`} 
        description={`Interactive simulation template for the ${circuit.name}. ${circuit.description} Load and run it instantly in NodeSim's browser-based SPICE simulator.`}
        url={canonicalUrl}
        canonical={canonicalUrl}
        keywords={theory ? [...theory.keywords] : undefined}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Circuits', path: '/circuits' },
          { name: circuit.name, path: `/circuits/${circuit.id}` },
        ]}
      />
      <div style={{ minHeight: '100vh', backgroundColor: C.bgApp, padding: '60px 20px', color: C.textPrimary, fontFamily: "'Inter', sans-serif" }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          
          <Link to="/circuits" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: C.textSecondary, textDecoration: 'none', fontSize: 14, fontWeight: 500, marginBottom: 40, transition: 'color 0.2s' }}>
            <ArrowLeft size={16} /> Back to Circuits
          </Link>

          <div style={{ backgroundColor: C.bgCard, borderRadius: 24, border: `1px solid ${C.border}`, overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}>
            
            {/* Header Area */}
            <div style={{ padding: '48px 48px 32px', borderBottom: `1px solid ${C.border}`, backgroundColor: `${circuit.accent}08` }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 12px', borderRadius: 999, backgroundColor: 'white', color: circuit.accent, fontSize: 13, fontWeight: 700, border: `1px solid ${circuit.accent}30`, marginBottom: 24 }}>
                <circuit.Icon size={16} /> {circuit.category}
              </div>
              <h1 style={{ fontSize: '3rem', fontWeight: 800, margin: '0 0 16px', letterSpacing: '-1px', color: '#111827' }}>
                {circuit.name}
              </h1>
              <p style={{ fontSize: '1.25rem', color: C.textSecondary, lineHeight: 1.6, maxWidth: 700, margin: 0 }}>
                {circuit.description}
              </p>

              <div style={{ marginTop: 36, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                <button 
                  onClick={handleLaunch}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 28px', backgroundColor: C.primary, color: 'white', borderRadius: 12, fontWeight: 600, fontSize: '1.1rem', border: 'none', cursor: 'pointer', boxShadow: '0 4px 6px -1px rgba(22,163,74,0.3)', transition: 'transform 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                >
                  <Play size={20} /> Open in Simulator
                </button>
                <a
                  href={simulatorHref}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '14px 22px', backgroundColor: '#ffffff', color: C.textPrimary, borderRadius: 12, fontWeight: 600, fontSize: '1rem', border: `1px solid ${C.border}`, textDecoration: 'none' }}
                >
                  Shareable Launch Link
                </a>
              </div>
            </div>

            {/* Details Area */}
            <div style={{ padding: '40px 48px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 40 }}>
              
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <LayoutGrid size={20} color={C.primary} /> Key Components
                </h3>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {circuit.components.map((comp, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, color: C.textSecondary, fontSize: '1.05rem' }}>
                      <CheckCircle2 size={18} color={C.primary} opacity={0.6} /> {comp}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 20 }}>Simulation Analysis</h3>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px', backgroundColor: '#f3f4f6', borderRadius: 8, fontSize: '1.05rem', fontWeight: 600, color: circuit.analysisColor }}>
                  <Activity size={20} /> {circuit.analysis}
                </div>
                <p style={{ marginTop: 16, color: C.textSecondary, lineHeight: 1.5 }}>
                  This template comes pre-configured with a {circuit.analysis.toLowerCase()} profile. Just click the "Run" button inside the simulator to instantly view the waveform output.
                </p>
              </div>
            </div>

            {theory && (
              <div style={{ padding: '0 48px 40px', borderTop: `1px solid ${C.border}`, paddingTop: 36, display: 'flex', flexDirection: 'column', gap: 28 }}>
                <section>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8, color: '#111827' }}>
                    <BookOpen size={20} color={C.primary} /> Circuit Theory &amp; Operating Principle
                  </h2>
                  <p style={{ color: C.textSecondary, lineHeight: 1.7, fontSize: '1rem', margin: '0 0 12px' }}>
                    {theory.operatingPrinciple}
                  </p>
                  <p style={{ color: C.textSecondary, lineHeight: 1.7, fontSize: '1rem', margin: 0 }}>
                    {theory.designInsights}
                  </p>
                </section>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 24 }}>
                  <section style={{ backgroundColor: '#f8fafc', borderRadius: 14, padding: 20, border: `1px solid ${C.border}` }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 0, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8, color: '#111827' }}>
                      <Calculator size={18} color={C.primary} /> Key Design Equations
                    </h3>
                    <ul style={{ margin: 0, paddingLeft: 18, color: '#0f172a', fontFamily: 'monospace', fontSize: '0.92rem', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {theory.equations.map((eq, idx) => (
                        <li key={idx}>{eq}</li>
                      ))}
                    </ul>
                  </section>

                  <section style={{ backgroundColor: '#f8fafc', borderRadius: 14, padding: 20, border: `1px solid ${C.border}` }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 0, marginBottom: 12, color: '#111827' }}>
                      Typical Component Values
                    </h3>
                    <ul style={{ margin: 0, paddingLeft: 18, color: C.textSecondary, fontSize: '0.95rem', lineHeight: 1.55, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {theory.typicalValues.map((val, idx) => (
                        <li key={idx}>{val}</li>
                      ))}
                    </ul>
                  </section>
                </div>

                <section style={{ backgroundColor: '#f0fdf4', borderRadius: 14, padding: 20, border: '1px solid #bbf7d0' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 0, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8, color: '#166534' }}>
                    <Waves size={18} color={C.primary} /> Expected SPICE Simulation Result
                  </h3>
                  <p style={{ margin: 0, color: '#14532d', lineHeight: 1.65, fontSize: '0.98rem' }}>
                    {theory.expectedWaveform}
                  </p>
                </section>

                <section>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, marginTop: 0, marginBottom: 14, color: '#111827' }}>
                    Related Circuits &amp; Interactive Guides
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                    {theory.relatedLinks.map((rel) => (
                      <Link
                        key={rel.to}
                        to={rel.to}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          padding: '12px 14px',
                          borderRadius: 10,
                          border: `1px solid ${C.border}`,
                          backgroundColor: '#ffffff',
                          color: C.textPrimary,
                          textDecoration: 'none',
                          fontSize: '0.92rem',
                          fontWeight: 600,
                        }}
                      >
                        <span>{rel.label}</span>
                        {rel.badge && (
                          <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: 999, backgroundColor: '#ecfdf5', color: '#15803d', fontWeight: 700 }}>
                            {rel.badge}
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* Optional Video Section */}
            {circuit.videoUrl && (
              <div style={{ padding: '0 48px 48px', borderTop: `1px solid ${C.border}`, paddingTop: 40 }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Play size={20} color={C.primary} /> Video Reference
                </h3>
                <div style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid #cbd5e1', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}>
                  <iframe 
                    src={circuit.videoUrl} 
                    style={{ width: '100%', aspectRatio: '16/9', border: 'none', display: 'block' }}
                    title={`${circuit.name} Build Tutorial`}
                  />
                  <div style={{ padding: '12px 20px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', fontSize: '14px', color: '#64748b' }}>
                    Watch this reference video to learn how to build this circuit step-by-step.
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </>
  );
}
