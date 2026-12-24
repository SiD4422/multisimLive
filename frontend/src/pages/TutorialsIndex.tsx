import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { useTheme } from '../contexts/useTheme';

const TUTORIALS = [
  { path: '/tutorials/voltage-divider', title: 'Voltage Divider (Loaded vs Unloaded)', desc: 'Derive Vout = Vin·R2/(R1+R2), Thevenin loading sag, ADC source impedance, and resistor power budgets.', tag: 'DC Fundamentals' },
  { path: '/tutorials/rc-circuit', title: 'RC Circuit & Time Constants', desc: 'Master τ = RC step charging, exponential decay, and -3 dB low-pass cutoff fc = 1/(2πRC) with live SPICE plots.', tag: 'Passive Circuits' },
  { path: '/tutorials/rlc-circuit', title: 'RLC Circuit & Resonance', desc: 'Series RLC resonant frequency f0 = 1/(2π√LC), quality factor Q, bandwidth, and underdamped transient ringing.', tag: 'Resonance' },
  { path: '/tutorials/diode-rectifier', title: 'Diode Rectifier (Half & Bridge)', desc: 'PN junction barrier voltage (~0.7 V), pulsating DC rectification, peak inverse voltage, and smoothing ripple.', tag: 'Diodes' },
  { path: '/tutorials/power-supply', title: 'Linear Power Supply Design', desc: 'Step-down AC transformer, bridge rectifier, reservoir capacitor sizing, and 7805 linear regulation.', tag: 'Power Supply' },
  { path: '/tutorials/buck-converter', title: 'Buck Converter (DC-DC Step-Down)', desc: 'PWM duty cycle Vout = D·Vin, inductor current ripple ΔIL, CCM vs DCM boundary, and Schottky flyback diodes.', tag: 'SMPS Power' },
  { path: '/tutorials/op-amp', title: 'Op-Amp Fundamentals & Topologies', desc: 'Inverting and non-inverting gain derivations, virtual short feedback, gain-bandwidth limits, and slew rate.', tag: 'Op-Amps' },
  { path: '/tutorials/inverting-op-amp', title: 'Inverting Op-Amp Amplifier', desc: 'Deep dive into Av = -Rf/Rin, virtual ground summing nodes, input impedance, and dual-rail saturation.', tag: 'Op-Amps' },
  { path: '/tutorials/voltage-follower', title: 'Voltage Follower (Unity Buffer)', desc: 'Av = +1 high-Z to low-Z buffer stage to eliminate resistive divider sag and shield weak sensor bridges.', tag: 'Op-Amps' },
  { path: '/tutorials/differential-amplifier', title: 'Differential Amplifier & CMRR', desc: 'Amplify sensor differences while cancelling common-mode 50/60 Hz hum using matched precision bridge resistors.', tag: 'Instrumentation' },
  { path: '/tutorials/active-filter', title: 'Active Filter (Sallen-Key Butterworth)', desc: '2nd-order active low-pass filter with -40 dB/decade roll-off, Q = 0.707 maximally flat tuning, and Bode plots.', tag: 'Filters' },
  { path: '/tutorials/schmitt-trigger', title: 'Schmitt Trigger & Hysteresis', desc: 'Positive feedback trigger thresholds V_UT / V_LT for noisy sensor debouncing and relaxation oscillators.', tag: 'Comparators' },
  { path: '/tutorials/transistor-amplifier', title: 'BJT Common-Emitter Amplifier', desc: 'NPN Q-point voltage-divider biasing, hybrid-pi transconductance gain Av ≈ -gm·RC, and AC bypass coupling.', tag: 'BJT Analog' },
  { path: '/tutorials/darlington-pair', title: 'Darlington Pair High-Gain Stage', desc: 'Super-beta β_total ≈ β1 × β2 current gain, ~1.4 V dual-BE drop, thermal runaway, and solenoid driving.', tag: 'BJT Power' },
  { path: '/tutorials/mosfet-switch', title: 'MOSFET Low-Side Switching', desc: 'N-channel V_GS threshold physics, Rds(on) I²R losses, gate charge ringing, and inductive flyback protection.', tag: 'Power Switching' },
  { path: '/tutorials/555-timer', title: '555 Timer Astable & Monostable', desc: 'Internal comparator thresholds (1/3 & 2/3 Vcc), frequency f = 1.44/((RA+2RB)C), and one-shot pulse generation.', tag: 'Timing ICs' },
  { path: '/tutorials/pwm-circuit', title: 'PWM Modulation with 555 Timer', desc: 'Steering diodes for variable duty cycle D = RA/(RA+RB), motor/LED power modulation, and filtering.', tag: 'Control' },
  { path: '/tutorials/wheatstone-bridge', title: 'Wheatstone Bridge & Strain Gauges', desc: 'Precision resistance ratio balance R1/R2 = R3/R4, millivolt differential bridge output, and thermistor sensing.', tag: 'Sensors' },
  { path: '/tutorials/colpitts-oscillator', title: 'Colpitts LC RF Oscillator', desc: 'Tapped capacitive feedback tank, Barkhausen loop gain, Ceq = (C1·C2)/(C1+C2), and RF sinusoidal startup.', tag: 'RF Oscillators' },
  { path: '/tutorials/wien-bridge-oscillator', title: 'Wien Bridge Sine Oscillator', desc: 'Lead-lag zero-phase RC bridge, mandatory Av = 3.00 loop gain condition, and soft diode AGC amplitude control.', tag: 'Audio Oscillators' },
  { path: '/tutorials/logic-gates', title: 'Digital Logic Gates & CMOS NAND', desc: 'Truth tables, De Morgan duality NAND(A,B) = NOT(A AND B), CMOS pull-up/pull-down switching, and propagation delay.', tag: 'Digital CMOS' },
];

const TUTORIAL_HUB_FAQS = [
  {
    question: 'Do NodeSim tutorials require downloading desktop software or logging in?',
    answer: 'No. Every electronics guide on NodeSim pairs worked equations and schematics with an interactive #circuit= link that launches directly in your browser using compiled @o.z/ngspice-wasm.',
  },
  {
    question: 'What topics are covered across the 21 interactive SPICE guides?',
    answer: 'Topics span DC voltage dividers, RC/RLC filters and resonance, bridge rectifiers, 50 kHz buck converters, inverting/differential/Sallen-Key op-amps, BJT & MOSFET amplifiers, 555 timers, PWM, Colpitts & Wien oscillators, and CMOS logic gates.',
  },
  {
    question: 'Can I modify resistor, capacitor, or MOSFET values inside tutorial simulations?',
    answer: 'Yes. Clicking any pre-wired simulation link opens the live schematic editor where you can swap part values, add probes, run .tran/.ac/.dc/.noise/.step sweeps, and export IEEE PDF reports.',
  },
];

export default function TutorialsIndex() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const titleColor = isDark ? '#f8fafc' : '#1e293b';
  const mutedColor = isDark ? '#94a3b8' : '#64748b';
  const cardBg = isDark ? 'rgba(15,23,42,0.72)' : '#f8fafc';
  const cardBorder = isDark ? 'rgba(148,163,184,0.22)' : '#e2e8f0';
  const tagBg = isDark ? 'rgba(16,185,129,0.16)' : '#dcfce7';
  const tagText = isDark ? '#34d399' : '#15803d';
  const ctaBg = isDark ? 'rgba(16,185,129,0.08)' : '#f0fdf4';
  const ctaBorder = isDark ? 'rgba(16,185,129,0.3)' : '#bbf7d0';

  return (
    <>
      <SEO
        title="21 Free Electronics & SPICE Circuit Tutorials | NodeSim"
        description="21 step-by-step electronics and SPICE simulation tutorials with worked equations, inline schematics, expected waveforms, and pre-loaded NodeSim simulations."
        url="https://www.nodesimapp.com/tutorials"
        canonical="https://www.nodesimapp.com/tutorials"
        keywords={[
          'circuit simulation tutorials',
          'electronics tutorials',
          'RC circuit analysis',
          '555 timer tutorial',
          'transistor amplifier tutorial',
          'op amp tutorials',
          'buck converter tutorial',
          'schmitt trigger tutorial',
        ]}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Tutorials', path: '/tutorials' },
        ]}
        faqs={TUTORIAL_HUB_FAQS}
      />
      <div style={{ maxWidth: 1020, margin: '0 auto', padding: '48px 24px', fontFamily: 'Inter, system-ui, sans-serif' }}>
        <div style={{ marginBottom: 40 }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, color: titleColor, marginBottom: 12 }}>
            Circuit Simulation Tutorials ({TUTORIALS.length} Guides)
          </h1>
          <p style={{ fontSize: 16, color: mutedColor, lineHeight: 1.7, maxWidth: 680 }}>
            Deep, university-grade electronics tutorials paired with live pre-wired ngspice WebAssembly schematics. Every guide includes full derivations, expected waveform tables, troubleshooting tips, and a one-click simulation link.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 20, marginBottom: 48 }}>
          {TUTORIALS.map((t) => (
            <Link
              key={t.path}
              to={t.path}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                background: cardBg,
                border: `1px solid ${cardBorder}`,
                borderRadius: 12,
                padding: 22,
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <div>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '3px 9px',
                    borderRadius: 999,
                    background: tagBg,
                    color: tagText,
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {t.tag}
                </span>
              </div>
              <div style={{ fontWeight: 700, fontSize: 16, color: titleColor }}>{t.title}</div>
              <div style={{ fontSize: 13.5, color: mutedColor, lineHeight: 1.6, flex: 1 }}>{t.desc}</div>
              <div style={{ color: tagText, fontSize: 13, fontWeight: 600 }}>Read guide &amp; simulate →</div>
            </Link>
          ))}
        </div>

        <section style={{ marginBottom: 42 }}>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: titleColor, marginBottom: 14 }}>SPICE Tutorials FAQ</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {TUTORIAL_HUB_FAQS.map((faq, idx) => (
              <details key={faq.question} open={idx === 0} style={{ background: cardBg, border: `1px solid ${cardBorder}`, borderRadius: 12, overflow: 'hidden' }}>
                <summary style={{ fontWeight: 700, fontSize: 15, color: titleColor, cursor: 'pointer', padding: '14px 18px', listStylePosition: 'inside' }}>
                  {faq.question}
                </summary>
                <p style={{ margin: 0, padding: '0 18px 14px', fontSize: 14, lineHeight: 1.6, color: mutedColor }}>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <div style={{ textAlign: 'center', padding: '32px', background: ctaBg, border: `1px solid ${ctaBorder}`, borderRadius: 16 }}>
          <div style={{ fontWeight: 700, fontSize: 18, color: tagText, marginBottom: 8 }}>Ready to build your own circuit from scratch?</div>
          <div style={{ color: mutedColor, marginBottom: 20, fontSize: 14 }}>Open NodeSim free in your browser — ngspice WebAssembly engine, zero account needed.</div>
          <Link to="/simulator" style={{ background: '#16a34a', color: '#fff', padding: '12px 32px', borderRadius: 8, fontWeight: 700, fontSize: 14, textDecoration: 'none', display: 'inline-block' }}>
            Launch Simulator →
          </Link>
        </div>
      </div>
    </>
  );
}
