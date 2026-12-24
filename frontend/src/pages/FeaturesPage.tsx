import { Zap, Activity, Waves, LineChart, Layers, MousePointer2, Check, X as XIcon, Sparkles, Share2, Cpu, Users, FileCode } from 'lucide-react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { useTheme } from '../contexts/useTheme';

const COMPARISON = [
  { feature: 'Price',                   us: 'Free forever (MIT Open Source)', them: 'Free Micro (10-item cap); $79–$399/yr', usWin: true },
  { feature: 'Account Required',        us: 'No — open instantly',              them: 'Yes (mandatory signup)',               usWin: true },
  { feature: 'Simulation Engine',       us: 'ngspice WASM (real SPICE)',        them: 'Simplified solver (Falstad)',          usWin: true },
  { feature: 'Works Offline',           us: 'Yes — runs in browser',            them: 'No / Limited',                         usWin: true },
  { feature: 'AI Circuit Tutor',        us: 'Built-in Gemini AI',               them: 'Paid / None',                          usWin: true },
  { feature: 'Animated Current Flow',   us: '60 FPS SPICE wire animation',      them: 'Static / Legacy canvas',               usWin: true },
  { feature: 'LTspice & KiCad Interop', us: 'Import .asc/.cir + export .net',   them: 'Proprietary / Limited',                usWin: true },
  { feature: 'Community Gallery',       us: 'Firebase-powered sharing + /c/',   them: 'Gated or minimal',                     usWin: true },
  { feature: 'SPICE Import / Export',   us: '.cir netlists + custom .lib',      them: 'Paywalled / Limited',                  usWin: true },
  { feature: 'Component Library',       us: '277 simulated models (344 catalog)', them: '~150 basic (Falstad)',               usWin: true },
  { feature: 'IEEE PDF Lab Reports',    us: 'Included free (4-pillar audit)',   them: 'None',                                 usWin: true },
];

const FEATURE_FAQS = [
  {
    question: 'What SPICE simulation modes does NodeSim include for free?',
    answer: 'NodeSim runs Transient (.tran), AC Frequency Bode Sweeps (.ac), DC Sweeps (.dc), Operating Point (.op), Spectral Noise (.noise), Parametric Sweeps (.step), and Temperature Sweeps (.step temp) directly in your browser using compiled ngspice WebAssembly.',
  },
  {
    question: 'Does NodeSim have a 10-component limit or signup gate?',
    answer: 'No. Unlike freemium browser simulators that cap free schematics at 10 items or lock sweeps behind paid tiers, NodeSim has zero part limits, zero paywalls, and requires no account.',
  },
  {
    question: 'How many verified SPICE models and transistor cards are built into NodeSim?',
    answer: 'NodeSim includes 277 simulated SPICE and behavioral models (out of 344 catalog entries), including PTM 45nm BSIM4 (LEVEL=54) and 180nm BSIM3v3 (LEVEL=49) MOSFETs, plus support for external LTspice .asc schematics, .lib/.mod/.sub SPICE models, and KiCad .net netlist export.',
  },
  {
    question: 'How does the Google Gemini AI Circuit Tutor inspect circuits?',
    answer: 'When triggered, the AI Tutor (powered by Google Gemini 3.5 Flash Lite) reads your schematic topology alongside measured ngspice node voltages, branch currents, and sweep waveforms to explain circuit behavior, compute gains/cutoffs, and pinpoint wiring or biasing errors.',
  },
];

const FEATURES_APP_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'NodeSim Online SPICE Circuit Simulator',
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Any (Web Browser)',
  url: 'https://www.nodesimapp.com/features',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
};

const NEW_BADGES = [
  { label: '🆕 KiCad PCB Export', color: '#7c3aed' },
  { label: '🆕 Animated Current Flow', color: '#0891b2' },
  { label: '🆕 Community Gallery', color: '#d97706' },
  { label: '🆕 250+ SPICE Models', color: '#16a34a' },
  { label: '🆕 Share via WhatsApp / LinkedIn', color: '#15803d' },
];

export default function FeaturesPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const C = {
    bgApp: isDark ? '#060a08' : '#f8fafc',
    bgCard: isDark ? '#0d1a12' : '#ffffff',
    textPrimary: isDark ? '#f1f5f9' : '#0f172a',
    textSecondary: isDark ? '#94a3b8' : '#475569',
    border: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
    primary: '#16a34a',
    primaryHover: '#15803d',
    primaryLight: isDark ? 'rgba(74,222,128,0.15)' : 'rgba(22,163,74,0.1)',
  };

  return (
    <>
      <SEO
        title="Online SPICE Simulator Features: ngspice, AI & PDF | NodeSim"
        description="Run AC, DC, Transient, Noise, and Step sweeps free in Chrome with no signup: 277 simulated SPICE models, PTM CMOS, AI debugger, and KiCad export."
        url="https://www.nodesimapp.com/features"
        canonical="https://www.nodesimapp.com/features"
        keywords={['circuit simulator features', 'online SPICE simulator', 'ngspice browser', 'AI circuit tutor', 'KiCad netlist export', '250+ SPICE components library', 'interactive oscilloscope']}
        faqs={FEATURE_FAQS}
        schema={FEATURES_APP_SCHEMA}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Features', path: '/features' }
        ]}
      />
      <div style={{ minHeight: '100vh', backgroundColor: C.bgApp, padding: '80px 20px', color: C.textPrimary, fontFamily: "'Inter', sans-serif", transition: 'background-color 0.25s ease, color 0.25s ease' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>

        {/* HEADER */}
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 64, height: 64, borderRadius: 16, background: C.primaryLight, color: C.primary, marginBottom: 24 }}>
            <Zap size={32} />
          </div>
          <h1 style={{ fontSize: 'clamp(2.1rem, 4.4vw, 3.4rem)', fontWeight: 800, margin: '0 0 20px', letterSpacing: '-1.2px', color: C.textPrimary }}>
            Free Online SPICE Simulator Features:<br />Schematic, Waveforms, AI &amp; PDF
          </h1>
          <p style={{ fontSize: '1.2rem', color: C.textSecondary, maxWidth: 680, margin: '0 auto 32px', lineHeight: 1.7 }}>
            NodeSim is the only browser-based circuit simulator with a real SPICE engine, built-in AI tutor, and direct KiCad PCB export — all 100% free, no account needed.
          </p>
          {/* New feature badges */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
            {NEW_BADGES.map(b => (
              <span key={b.label} style={{ background: b.color + '15', border: `1px solid ${b.color}40`, color: b.color, padding: '5px 14px', borderRadius: 999, fontSize: 13, fontWeight: 700 }}>
                {b.label}
              </span>
            ))}
          </div>
        </div>

        {/* BENTO GRID */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>

          {/* Hero card — SPICE engine */}
          <div style={{ backgroundColor: C.primary, color: '#fff', padding: '40px', borderRadius: 24, gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'relative', overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(22,163,74,0.2)' }}>
            <div style={{ position: 'relative', zIndex: 2, maxWidth: 600 }}>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.7, marginBottom: 12 }}>Core Engine</div>
              <h2 style={{ fontSize: '2.4rem', fontWeight: 800, marginBottom: 16, letterSpacing: '-0.5px' }}>100% Client-Side ngspice WASM</h2>
              <p style={{ fontSize: '1.1rem', lineHeight: 1.7, opacity: 0.92 }}>Your browser runs the same industry-standard ngspice engine used by professional engineers — entirely offline, with zero server latency. AC, DC, and Transient analyses all run locally on your device.</p>
              <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
                {['Transient Analysis', 'DC Operating Point', 'AC Sweep', 'Parametric Sweep'].map(t => (
                  <span key={t} style={{ background: 'rgba(255,255,255,0.2)', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 600 }}>{t}</span>
                ))}
              </div>
            </div>
            <Activity size={280} color="#15803d" style={{ position: 'absolute', right: '-40px', bottom: '-40px', opacity: 0.25 }} />
          </div>

          {/* AI Tutor card */}
          <div style={{ background: 'linear-gradient(135deg, #1e1b4b, #312e81)', color: '#fff', padding: '32px', borderRadius: 24, boxShadow: '0 10px 30px rgba(99,102,241,0.25)' }}>
            <div style={{ width: 48, height: 48, background: 'rgba(165,180,252,0.2)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <Sparkles size={24} color="#a5b4fc" />
            </div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 10 }}>Gemini AI Circuit Tutor</h3>
            <p style={{ color: '#c7d2fe', lineHeight: 1.7, fontSize: '0.95rem' }}>
              The only simulator with a built-in AI. It reads your actual simulation results — node voltages, currents, waveform data — and explains in plain English exactly why your circuit isn't working. Also generates full circuit theory explanations.
            </p>
            <div style={{ marginTop: 16, display: 'inline-block', background: 'rgba(165,180,252,0.15)', border: '1px solid rgba(165,180,252,0.3)', color: '#a5b4fc', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>Powered by Google Gemini (3.5 Flash Lite)</div>
          </div>

          {/* KiCad Export card */}
          <div style={{ background: 'linear-gradient(135deg, #2e1065, #4c1d95)', color: '#fff', padding: '32px', borderRadius: 24, boxShadow: '0 10px 30px rgba(124,58,237,0.25)' }}>
            <div style={{ width: 48, height: 48, background: 'rgba(196,181,253,0.2)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <Cpu size={24} color="#c4b5fd" />
            </div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 10 }}>KiCad PCB Export</h3>
            <p style={{ color: '#e9d5ff', lineHeight: 1.7, fontSize: '0.95rem' }}>
              Simulate in NodeSim, manufacture in KiCad. Export a complete <code style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: 4 }}>.net</code> netlist with real PCB footprints pre-assigned — DIP-8 for op-amps, TO-92 for transistors, DO-35 for diodes. Import into KiCad and start routing immediately.
            </p>
            <div style={{ marginTop: 16, display: 'inline-block', background: 'rgba(196,181,253,0.15)', border: '1px solid rgba(196,181,253,0.3)', color: '#c4b5fd', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>🆕 New Feature</div>
          </div>

          {/* Animated Current Flow */}
          <div style={{ background: 'linear-gradient(135deg, #083344, #0e7490)', color: '#fff', padding: '32px', borderRadius: 24, boxShadow: '0 10px 30px rgba(8,51,68,0.3)' }}>
            <div style={{ width: 48, height: 48, background: 'rgba(103,232,249,0.2)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
              <Waves size={24} color="#67e8f9" />
            </div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 10 }}>Animated Current Flow</h3>
            <p style={{ color: '#a5f3fc', lineHeight: 1.7, fontSize: '0.95rem' }}>
              Toggle "Flow" mode after simulation to see Falstad-style animated dots flowing through wires. Green dots flow in the direction of conventional current, with speed proportional to actual node voltage — making abstract SPICE results visual and intuitive.
            </p>
            <div style={{ marginTop: 16, display: 'inline-block', background: 'rgba(103,232,249,0.15)', border: '1px solid rgba(103,232,249,0.3)', color: '#67e8f9', padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>🆕 New Feature</div>
          </div>

          {/* Component Library */}
          <div style={{ backgroundColor: C.bgCard, padding: '32px', borderRadius: 24, border: `1px solid ${C.border}`, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
            <div style={{ width: 48, height: 48, backgroundColor: 'rgba(217, 119, 6, 0.15)', color: '#fbbf24', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}><Layers size={24} /></div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 10 }}>250+ Component Library</h3>
            <p style={{ color: C.textSecondary, lineHeight: 1.7 }}>
              277 simulated SPICE models across 344 catalog entries — resistors, capacitors, BJTs, MOSFETs, PTM 45nm BSIM4 (LEVEL=54) &amp; 180nm BSIM3v3 (LEVEL=49), IGBTs, op-amps, logic gates, flip-flops, 555 timer, optocouplers, SCR thyristors, and voltage regulators (7805, 7809, AMS1117).
            </p>
            <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['Basic', 'Analog', 'Digital', 'Power', 'Sensors', 'ICs'].map(cat => (
                <span key={cat} style={{ background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)', color: isDark ? '#e2e8f0' : '#334155', padding: '2px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700 }}>{cat}</span>
              ))}
            </div>
            <Link
              to="/components"
              style={{ display: 'inline-block', marginTop: 14, color: C.primary, fontWeight: 700, fontSize: 13, textDecoration: 'none' }}
            >
              Browse 277+ Simulated SPICE Models →
            </Link>
          </div>

          {/* Community Gallery */}
          <div style={{ backgroundColor: C.bgCard, padding: '32px', borderRadius: 24, border: `1px solid ${C.border}`, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
            <div style={{ width: 48, height: 48, backgroundColor: 'rgba(219, 39, 119, 0.15)', color: '#f472b6', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}><Users size={24} /></div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 10 }}>Community Circuit Gallery</h3>
            <p style={{ color: C.textSecondary, lineHeight: 1.7 }}>
              Build something cool? Publish it to the community gallery with one click. Browse circuits shared by other engineers and students, open any of them in the simulator instantly — no download, no account needed.
            </p>
            <Link
              to="/circuits"
              style={{ display: 'inline-block', marginTop: 14, color: C.primary, fontWeight: 700, fontSize: 13, textDecoration: 'none' }}
            >
              Explore Shared Circuits →
            </Link>
          </div>

          {/* Smart Wire Routing — wide card */}
          <div style={{ backgroundColor: C.bgCard, padding: '32px', borderRadius: 24, border: `1px solid ${C.border}`, gridColumn: 'auto / span 2', display: 'flex', gap: 28, alignItems: 'center', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 240 }}>
              <div style={{ width: 48, height: 48, backgroundColor: C.primaryLight, color: C.primary, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}><MousePointer2 size={24} /></div>
              <h3 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: 12 }}>Smart Wire Routing</h3>
              <p style={{ color: C.textSecondary, lineHeight: 1.7, fontSize: '1.05rem' }}>Wires snap to grid, auto-route cleanly around components, and visually encode voltage via color heatmaps. The animated current flow overlay makes SPICE data tangible for visual learners.</p>
            </div>
            <Link
              to="/simulator"
              style={{ flex: 1, minWidth: 220, background: 'linear-gradient(135deg, #071e12, #0d321d)', borderRadius: 16, minHeight: 160, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, border: '1px solid rgba(74,222,128,0.3)', padding: 16, textDecoration: 'none' }}
            >
              <span style={{ fontSize: 36 }} aria-hidden="true">⚡</span>
              <span style={{ color: '#4ade80', fontWeight: 700, fontSize: 13 }}>Try Live Voltage + Current Animation →</span>
              <span style={{ color: '#94a3b8', fontSize: 11 }}>Opens Simulator (run &amp; toggle Flow mode)</span>
            </Link>
          </div>

          {/* Share + SPICE */}
          <div style={{ backgroundColor: '#0f172a', color: '#fff', padding: '32px', borderRadius: 24, border: `1px solid ${C.border}`, boxShadow: '0 10px 15px -3px rgba(0,0,0,0.2)' }}>
            <div style={{ width: 48, height: 48, backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}><Share2 size={24} /></div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: 10 }}>Share Anywhere</h3>
            <p style={{ color: '#9ca3af', lineHeight: 1.7 }}>Generate a compressed shareable link and share your exact circuit to WhatsApp, Twitter, or LinkedIn — anyone who opens it sees your circuit loaded instantly, no account needed.</p>
          </div>

          <div style={{ backgroundColor: C.bgCard, padding: '32px', borderRadius: 24, border: `1px solid ${C.border}`, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
            <div style={{ width: 48, height: 48, backgroundColor: 'rgba(2, 132, 199, 0.15)', color: '#38bdf8', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}><FileCode size={24} /></div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 10 }}>Full SPICE Netlist Control</h3>
            <p style={{ color: C.textSecondary, lineHeight: 1.7 }}>Import/export <code style={{ background: 'rgba(255,255,255,0.08)', color: '#4ade80', padding: '1px 5px', borderRadius: 4, fontSize: '0.85em' }}>.cir</code> netlists, load custom SPICE <code style={{ background: 'rgba(255,255,255,0.08)', color: '#4ade80', padding: '1px 5px', borderRadius: 4, fontSize: '0.85em' }}>.lib</code> model files for any manufacturer component, and view the raw SPICE netlist update live as you draw.</p>
          </div>

          <div style={{ backgroundColor: C.bgCard, padding: '32px', borderRadius: 24, border: `1px solid ${C.border}`, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
            <div style={{ width: 48, height: 48, backgroundColor: 'rgba(147, 51, 234, 0.15)', color: '#c084fc', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}><LineChart size={24} /></div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 10 }}>Live Oscilloscope Grapher</h3>
            <p style={{ color: C.textSecondary, lineHeight: 1.7 }}>Oscilloscope-style waveform viewer with measurement cursors. Plot multiple channels, zoom in on glitches, export as PNG or CSV — all in the browser with zero plugins.</p>
          </div>

        </div>

        {/* COMPARISON TABLE */}
        <div style={{ marginTop: 80 }}>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <p style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: C.primary, marginBottom: 10 }}>Honest Comparison</p>
            <h2 style={{ fontSize: '2.2rem', fontWeight: 800, color: C.textPrimary, letterSpacing: '-0.03em', margin: '0 0 10px' }}>NodeSim vs. The Alternatives</h2>
            <p style={{ color: C.textSecondary, fontSize: '1rem', margin: 0 }}>
              NI Multisim Live shut down on September 15, 2026. NodeSim is the open successor.
            </p>
          </div>
          <div style={{ overflowX: 'auto', borderRadius: 16, boxShadow: '0 4px 24px rgba(0,0,0,0.07)', border: `1px solid ${C.border}`, maxWidth: 900, margin: '0 auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', background: C.bgCard }}>
              <thead>
                <tr style={{ background: isDark ? '#08120c' : '#f1f5f9', borderBottom: `2px solid ${C.border}` }}>
                  <th style={{ padding: '14px 20px', textAlign: 'left', fontSize: '0.82rem', fontWeight: 700, color: C.textSecondary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Feature</th>
                  <th style={{ padding: '14px 20px', textAlign: 'left', fontSize: '0.82rem', fontWeight: 700, color: C.primary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>NodeSim <span style={{ background: '#dcfce7', color: '#15803d', borderRadius: 9999, padding: '2px 8px', fontSize: '0.7rem', marginLeft: 4 }}>Free</span></th>
                  <th style={{ padding: '14px 20px', textAlign: 'left', fontSize: '0.82rem', fontWeight: 700, color: C.textSecondary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Falstad / CircuitLab</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row, i) => (
                  <tr key={row.feature} style={{ borderBottom: i < COMPARISON.length - 1 ? `1px solid ${C.border}` : 'none' }}>
                    <td style={{ padding: '13px 20px', fontWeight: 600, color: C.textPrimary, fontSize: '0.92rem' }}>{row.feature}</td>
                    <td style={{ padding: '13px 20px', fontSize: '0.92rem', fontWeight: row.usWin ? 500 : 400, background: row.usWin ? (isDark ? 'rgba(74,222,128,0.06)' : 'rgba(22,163,74,0.08)') : 'transparent' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: row.usWin ? (isDark ? '#4ade80' : '#15803d') : C.textSecondary }}>
                        {row.usWin && <Check size={14} color="#16a34a" />}
                        {row.us}
                      </span>
                    </td>
                    <td style={{ padding: '13px 20px', fontSize: '0.92rem', color: isDark ? '#94a3b8' : '#64748b' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {row.usWin && <XIcon size={13} color="#ef4444" style={{ opacity: 0.6 }} />}
                        {!row.usWin && <Check size={14} color="#6b7280" />}
                        {row.them}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* EXPLORE GUIDES & TEMPLATES (INTERNAL CRAWL LINKS) */}
        <div style={{ marginTop: 56, padding: '24px 28px', borderRadius: 16, backgroundColor: C.bgCard, border: `1px solid ${C.border}`, maxWidth: 900, margin: '56px auto 0' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 12px', color: C.textPrimary }}>Explore Comparisons, Tutorials &amp; Ready Circuits</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {[
              { to: '/benchmarks', label: 'Verified SPICE Benchmarks' },
              { to: '/compare/multisim', label: 'NI Multisim Live Alternative' },
              { to: '/compare/ltspice', label: 'NodeSim vs LTspice' },
              { to: '/compare/falstad', label: 'NodeSim vs Falstad' },
              { to: '/tutorials', label: '21 SPICE Tutorials' },
              { to: '/tools', label: 'Free Circuit Calculators' },
              { to: '/educators', label: 'Educator Lab Worksheets' },
              { to: '/circuits/rc-low-pass-filter', label: 'RC Low-Pass Filter' },
              { to: '/circuits/inverting-op-amp', label: 'Inverting Op-Amp' },
              { to: '/circuits/555-timer-astable', label: '555 Timer Astable' },
              { to: '/circuits/buck-converter', label: 'PWM Buck Converter' },
              { to: '/circuits/common-emitter-amplifier', label: 'Common-Emitter Amp' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: C.primary,
                  background: C.primaryLight,
                  border: `1px solid ${C.border}`,
                  borderRadius: 999,
                  padding: '6px 12px',
                  textDecoration: 'none',
                }}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        {/* VISIBLE AEO FAQ SECTION (SYNCED WITH FAQPAGE SCHEMA) */}
        <section style={{ maxWidth: 900, margin: '40px auto 0' }}>
          <h2 style={{ fontSize: '1.55rem', fontWeight: 800, marginBottom: 16, textAlign: 'center', color: C.textPrimary }}>
            NodeSim Features — Frequently Asked Questions
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {FEATURE_FAQS.map((faq, idx) => (
              <details
                key={faq.question}
                open={idx === 0}
                style={{
                  backgroundColor: C.bgCard,
                  border: `1px solid ${C.border}`,
                  borderRadius: 14,
                  overflow: 'hidden',
                }}
              >
                <summary style={{ fontWeight: 700, fontSize: 15.5, color: C.textPrimary, cursor: 'pointer', padding: '16px 20px', listStylePosition: 'inside' }}>
                  {faq.question}
                </summary>
                <p style={{ margin: 0, padding: '0 20px 16px', fontSize: 14.5, lineHeight: 1.65, color: C.textSecondary }}>
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA */}
        <div style={{ textAlign: 'center', marginTop: 64 }}>
          <p style={{ color: '#64748b', fontSize: 14, marginBottom: 20 }}>No account. No download. No credit card.</p>
          <Link
            to="/simulator"
            style={{ display: 'inline-block', textDecoration: 'none', backgroundColor: C.primary, color: '#fff', padding: '16px 44px', borderRadius: '50px', fontSize: '1.2rem', fontWeight: 700, boxShadow: '0 10px 20px -5px rgba(22,163,74,0.4)', transition: 'transform 0.2s, box-shadow 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 15px 25px -5px rgba(22,163,74,0.5)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 10px 20px -5px rgba(22,163,74,0.4)'; }}
          >
            Launch NodeSim Free →
          </Link>
        </div>

      </div>
    </div>
    </>
  );
}
