import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Copy, Check, ArrowRight, Cpu, Activity, FileCode } from 'lucide-react';
import SEO from '../components/SEO';
import { useTheme } from '../contexts/useTheme';
import { VERIFIED_BENCHMARKS } from '../data/verifiedBenchmarks';

const BENCHMARK_FAQS = [
  {
    question: 'Does NodeSim compute real SPICE equations or approximations?',
    answer:
      'NodeSim runs real ngspice compiled to WebAssembly directly in your browser. It solves full Modified Nodal Analysis (MNA) matrices with Newton-Raphson non-linear iteration and trapezoidal/Gear transient integration—not simplified JavaScript lookup approximations.',
  },
  {
    question: 'How close are NodeSim waveforms to desktop LTspice or hardware measurements?',
    answer:
      'On standard passive filters, op-amps, BJT Q-points, diode rectifiers, Zener regulators, and buck converters using matched SPICE device cards, NodeSim matches closed-form theory and reference ngspice/SPICE3 outputs within < 0.01 dB / < 0.1% steady-state accuracy.',
  },
  {
    question: 'Can I reproduce these exact benchmark netlists myself?',
    answer:
      'Yes. Copy any raw SPICE .cir netlist on this page and import it into NodeSim (File / SPICE Netlist Import), run it locally via scripts/nodeSpiceRunner.mjs in our MIT repository, or run the same netlist in desktop LTspice/ngspice.',
  },
];

export default function BenchmarksPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedNetlist, setExpandedNetlist] = useState<string | null>(VERIFIED_BENCHMARKS[0].id);

  const C = {
    bg: isDark ? '#060a08' : '#f8fafc',
    card: isDark ? '#0d1a12' : '#ffffff',
    subCard: isDark ? '#09120d' : '#f1f5f9',
    text: isDark ? '#f1f5f9' : '#0f172a',
    muted: isDark ? '#94a3b8' : '#475569',
    border: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
    accent: isDark ? '#4ade80' : '#15803d',
    primaryBtn: '#16a34a',
  };

  const handleCopy = (id: string, netlist: string) => {
    void navigator.clipboard?.writeText(netlist).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  const benchmarkSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        headline: 'NodeSim ngspice WebAssembly Verification Benchmarks vs Closed-Form SPICE Theory',
        description:
          'Measured ngspice WebAssembly accuracy benchmarks across RC cutoff, RLC resonance, op-amp gain, BJT Q-point, bridge rectifier ripple, Zener breakdown, and 50 kHz buck conversion.',
        url: 'https://www.nodesimapp.com/benchmarks',
        dateModified: '2026-12-24',
        author: { '@type': 'Organization', name: 'NodeSim', url: 'https://www.nodesimapp.com' },
      },
      {
        '@type': 'Dataset',
        name: 'NodeSim Verified SPICE Benchmark Dataset (@o.z/ngspice-wasm)',
        description:
          'Eight reproducible SPICE benchmark circuits and netlists executed locally via @o.z/ngspice-wasm in CI against analytical SPICE equations.',
        url: 'https://www.nodesimapp.com/benchmarks',
        license: 'https://opensource.org/licenses/MIT',
        creator: { '@type': 'Organization', name: 'NodeSim', url: 'https://www.nodesimapp.com' },
        measurementTechnique:
          'Client-side compiled ngspice WebAssembly (@o.z/ngspice-wasm) Modified Nodal Analysis across AC, DC, Operating Point, and Transient sweeps',
        variableMeasured: [
          'RC low-pass -3 dB cutoff frequency and phase angle',
          'RC 1-tau and 5-tau transient step voltage',
          'Inverting op-amp closed-loop voltage gain',
          'Series RLC resonant passband amplitude and frequency',
          '2N3904 BJT common-emitter DC Q-point node voltages',
          '1N4007 full-wave bridge rectifier steady-state Vavg and ripple',
          '5.1 V Zener shunt regulator breakdown clamping',
          '50 kHz buck converter steady-state output regulation',
        ],
      },
    ],
  };

  return (
    <div style={{ minHeight: '100vh', background: C.bg, color: C.text, padding: '64px 20px 88px', fontFamily: "'Inter', system-ui, sans-serif" }}>
      <SEO
        title="Verified SPICE Benchmarks: NodeSim ngspice WASM Accuracy | NodeSim"
        description="Measured ngspice WebAssembly accuracy vs SPICE theory across RC cutoff, RLC resonance, op-amp gain, BJT Q-point, rectifier ripple, and 50 kHz buck."
        url="https://www.nodesimapp.com/benchmarks"
        canonical="https://www.nodesimapp.com/benchmarks"
        keywords={[
          'ngspice wasm accuracy benchmark',
          'online circuit simulator accuracy',
          'NodeSim vs LTspice accuracy',
          'browser SPICE verification',
          'free online SPICE circuit simulator',
        ]}
        faqs={BENCHMARK_FAQS}
        schema={benchmarkSchema}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Comparisons', path: '/compare/ltspice' },
          { name: 'SPICE Benchmarks', path: '/benchmarks' },
        ]}
      />

      <div style={{ maxWidth: 1120, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 14px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              background: isDark ? 'rgba(74,222,128,0.14)' : '#dcfce7',
              color: C.accent,
              marginBottom: 18,
            }}
          >
            <CheckCircle2 size={14} /> Empirically Verified in CI via @o.z/ngspice-wasm
          </span>

          <h1 style={{ fontSize: 'clamp(2rem, 4.2vw, 3.1rem)', fontWeight: 800, margin: '0 0 16px', letterSpacing: '-0.03em', lineHeight: 1.15 }}>
            Real SPICE Accuracy Benchmarks
          </h1>

          <p style={{ fontSize: '1.08rem', color: C.muted, maxWidth: 740, margin: '0 auto 28px', lineHeight: 1.7 }}>
            Most online circuit viewers rely on simplified JavaScript approximations. NodeSim executes real{' '}
            <strong style={{ color: C.text }}>ngspice WebAssembly</strong> locally in your browser. Every figure below is
            re-verified automatically in Vitest against real netlist runs.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Link
              to="/simulator"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: C.primaryBtn,
                color: '#fff',
                padding: '12px 24px',
                borderRadius: 10,
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Launch Simulator Free <ArrowRight size={16} />
            </Link>
            <Link
              to="/compare/ltspice"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: C.card,
                color: C.text,
                border: `1px solid ${C.border}`,
                padding: '12px 22px',
                borderRadius: 10,
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              Compare vs LTspice
            </Link>
          </div>
        </div>

        {/* Quick Answer (AEO / GEO Citation Summary) */}
        <section
          aria-label="Benchmark Summary"
          style={{
            background: C.card,
            border: `1px solid ${C.border}`,
            borderRadius: 16,
            padding: '18px 22px',
            marginBottom: 28,
          }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 700, color: C.accent, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
            Quick Summary
          </div>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.65, color: C.muted }}>
            Across all 8 CI-verified suites in <code style={{ fontSize: '0.9em' }}>benchmarks.test.ts</code>, NodeSim’s bundled{' '}
            <strong style={{ color: C.text }}>@o.z/ngspice-wasm</strong> engine matches analytical SPICE formulas within{' '}
            <strong style={{ color: C.text }}>&lt; 0.01 dB / 0.000°</strong> on RC cutoff,{' '}
            <strong style={{ color: C.text }}>0.001%</strong> on inverting op-amp gain (<code style={{ fontSize: '0.9em' }}>-9.9999 V/V</code>),{' '}
            <strong style={{ color: C.text }}>0.002%</strong> on RLC passband peak, and exact non-linear Gummel-Poon 2N3904 Q-point convergence in ~16–72 ms on the client CPU.
          </p>
        </section>

        {/* Summary KPI Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 36 }}>
          {[
            { icon: Cpu, label: 'Solver Kernel', value: 'ngspice WASM', note: 'Berkeley SPICE3f5 / XSPICE lineage' },
            { icon: Activity, label: 'Typical Solve Time', value: '16–72 ms', note: 'Locally on user CPU, zero server queue' },
            { icon: CheckCircle2, label: 'Closed-Form Delta', value: '< 0.1%', note: 'Verified across AC, DC, Op & Tran' },
            { icon: FileCode, label: 'Verified Catalog', value: '277 Models', note: '344 total catalog entries + .lib/.asc' },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                background: C.card,
                border: `1px solid ${C.border}`,
                borderRadius: 16,
                padding: '20px 22px',
              }}
            >
              <stat.icon size={20} color={C.accent} style={{ marginBottom: 10 }} />
              <div style={{ fontSize: 12, fontWeight: 700, color: C.muted, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {stat.label}
              </div>
              <div style={{ fontSize: '1.55rem', fontWeight: 800, margin: '4px 0' }}>{stat.value}</div>
              <div style={{ fontSize: 13, color: C.muted }}>{stat.note}</div>
            </div>
          ))}
        </div>

        {/* Master Comparison Table */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 18, overflowX: 'auto', marginBottom: 42 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 14 }}>
            <thead>
              <tr style={{ background: isDark ? '#0b1810' : '#0f172a', color: '#ffffff' }}>
                <th style={{ padding: '14px 16px' }}>Benchmark Circuit</th>
                <th style={{ padding: '14px 16px' }}>Analysis</th>
                <th style={{ padding: '14px 16px' }}>Closed-Form / Reference SPICE</th>
                <th style={{ padding: '14px 16px' }}>Measured NodeSim (ngspice WASM)</th>
                <th style={{ padding: '14px 16px' }}>Accuracy / Speed</th>
                <th style={{ padding: '14px 16px' }}>Open Live</th>
              </tr>
            </thead>
            <tbody>
              {VERIFIED_BENCHMARKS.map((item, idx) => (
                <tr
                  key={item.id}
                  style={{
                    borderTop: `1px solid ${C.border}`,
                    background: idx % 2 === 1 ? (isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc') : 'transparent',
                  }}
                >
                  <td style={{ padding: '14px 16px', fontWeight: 700 }}>
                    <div>{item.title}</div>
                    <div style={{ fontSize: 12, fontWeight: 500, color: C.muted, marginTop: 3 }}>{item.equationLabel}</div>
                  </td>
                  <td style={{ padding: '14px 16px', color: C.muted, whiteSpace: 'nowrap' }}>{item.analysisType}</td>
                  <td style={{ padding: '14px 16px', color: C.muted }}>{item.theoreticalExpected}</td>
                  <td style={{ padding: '14px 16px', color: C.accent, fontWeight: 600 }}>{item.measuredNgspice}</td>
                  <td style={{ padding: '14px 16px', fontSize: 13 }}>
                    <div style={{ fontWeight: 600 }}>{item.deviationNote}</div>
                    <div style={{ color: C.muted, marginTop: 2 }}>{item.sampleTimingMs}</div>
                  </td>
                  <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <Link to={item.circuitRoute} style={{ color: C.accent, fontWeight: 700, textDecoration: 'none' }}>
                        Circuit Template →
                      </Link>
                      <Link to={item.tutorialRoute} style={{ color: C.muted, fontSize: 12.5, textDecoration: 'none' }}>
                        Theory Guide
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Reproducible SPICE Netlists */}
        <h2 style={{ fontSize: '1.65rem', fontWeight: 800, marginBottom: 16 }}>
          Reproducible SPICE Netlists (.cir)
        </h2>
        <p style={{ color: C.muted, marginBottom: 24, maxWidth: 760 }}>
          Copy any benchmark deck below to inspect in NodeSim&apos;s SPICE importer, run via Node CLI (
          <code>scripts/nodeSpiceRunner.mjs</code>), or compare directly against desktop LTspice / ngspice.
        </p>

        <div style={{ display: 'grid', gap: 14, marginBottom: 48 }}>
          {VERIFIED_BENCHMARKS.map((item) => {
            const isOpen = expandedNetlist === item.id;
            return (
              <div
                key={item.id}
                style={{
                  background: C.card,
                  border: `1px solid ${C.border}`,
                  borderRadius: 14,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 18px',
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedNetlist(isOpen ? null : item.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: C.text,
                      fontWeight: 700,
                      fontSize: 15,
                      cursor: 'pointer',
                      textAlign: 'left',
                      padding: 0,
                    }}
                  >
                    {isOpen ? '▾' : '▸'} {item.title}{' '}
                    <span style={{ fontSize: 12, fontWeight: 500, color: C.muted, marginLeft: 8 }}>{item.analysisType}</span>
                  </button>

                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.netlist)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 12px',
                        borderRadius: 8,
                        border: `1px solid ${C.border}`,
                        background: C.subCard,
                        color: copiedId === item.id ? C.accent : C.text,
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {copiedId === item.id ? <Check size={14} /> : <Copy size={14} />}
                      {copiedId === item.id ? 'Copied' : 'Copy .cir'}
                    </button>
                    <Link
                      to={item.circuitRoute}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '6px 12px',
                        borderRadius: 8,
                        background: C.primaryBtn,
                        color: '#fff',
                        fontSize: 12.5,
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      Open Template
                    </Link>
                  </div>
                </div>

                {isOpen && (
                  <pre
                    style={{
                      margin: 0,
                      padding: '16px 18px',
                      background: isDark ? '#070d0a' : '#0f172a',
                      color: '#a7f3d0',
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                      fontSize: 13,
                      lineHeight: 1.6,
                      overflowX: 'auto',
                      borderTop: `1px solid ${C.border}`,
                    }}
                  >
                    {item.netlist}
                  </pre>
                )}
              </div>
            );
          })}
        </div>

        {/* Visible FAQs */}
        <section style={{ maxWidth: 860, margin: '0 auto' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 16 }}>Benchmark Methodology FAQ</h2>
          <div style={{ display: 'grid', gap: 12 }}>
            {BENCHMARK_FAQS.map((faq, idx) => (
              <details
                key={faq.question}
                open={idx === 0}
                style={{
                  background: C.card,
                  border: `1px solid ${C.border}`,
                  borderRadius: 12,
                  overflow: 'hidden',
                }}
              >
                <summary style={{ fontSize: '1.02rem', fontWeight: 700, padding: '16px 20px', cursor: 'pointer', listStylePosition: 'inside' }}>
                  {faq.question}
                </summary>
                <p style={{ margin: 0, padding: '0 20px 16px', color: C.muted, fontSize: 14.5, lineHeight: 1.65 }}>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
